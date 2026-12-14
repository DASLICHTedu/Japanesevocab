/**
 * Duckling Account (Clerk OAuth 2.0 + PKCE) & Automatic Cross-Platform Sync
 * Discovery: https://clerk.ducklingos.me/.well-known/openid-configuration
 * Account Portal: https://accounts.ducklingos.me
 */
(function () {
    'use strict';

    // =========================================================================
    // KONFIGURATION
    // =========================================================================
    const DEFAULT_CONFIG = {
        issuer: 'https://clerk.ducklingos.me',
        discoveryUrl: 'https://clerk.ducklingos.me/.well-known/openid-configuration',
        authorizationEndpoint: 'https://clerk.ducklingos.me/oauth/authorize',
        tokenEndpoint: 'https://clerk.ducklingos.me/oauth/token',
        userinfoEndpoint: 'https://clerk.ducklingos.me/oauth/userinfo',
        revocationEndpoint: 'https://clerk.ducklingos.me/oauth/token/revoke',
        accountPortalUrl: 'https://accounts.ducklingos.me',
        clientId: '0QIogjXqwl6Aygp5',
        scopes: 'profile email offline_access',
        // Optional: Trage hier deine deployte Cloudflare Worker URL ein (z.B. 'https://jlpt-duckling-sync.dein-account.workers.dev')
        // Kann auch jederzeit direkt im Duckling-Account-Modal in der App gesetzt werden.
        syncApiUrl: ''
    };

    const STORAGE_KEYS = {
        SESSION: 'duckling_auth_session',
        PKCE: 'duckling_oauth_pkce',
        SYNC_API_URL: 'duckling_sync_api_url',
        CLIENT_ID_OVERRIDE: 'duckling_oauth_client_id',
        AUTO_SYNC: 'duckling_auto_sync_enabled',
        LAST_SYNC: 'duckling_last_sync_at',
        LOCAL_UPDATED_AT: 'duckling_local_updated_at',
        DEVICE_ID: 'duckling_device_id',
        BACKUP_PREFIX: 'duckling_user_backup_'
    };

    // Alle Lernfortschritts- & Einstellungs-Keys der App, die komplett synchronisiert werden
    const PROGRESS_KEYS = [
        'userStats',
        'adaptiveLearningData',
        'pathProgress',
        'userXP',
        'streakCount',
        'lastPracticeDate',
        'dailyGoalDate',
        'dailyGoalCount',
        'examsCompleted',
        'vocabBlockSize',
        'jlpt_app_theme',
        'jlpt_sakura_petals',
        'dailyChallengeWords',
        'dailyChallengeLastReset'
    ];
    const PROGRESS_KEY_SET = new Set(PROGRESS_KEYS);

    // =========================================================================
    // INTERNER ZUSTAND
    // =========================================================================
    let isApplyingRemote = false;
    let isSyncing = false;
    let syncDirty = false;
    let autoSyncTimer = null;
    let lastPullCheckAt = 0;
    let currentSyncState = 'idle'; // 'idle' | 'syncing' | 'synced' | 'offline' | 'local-only' | 'error'
    let lastErrorMessage = '';

    // =========================================================================
    // HELFER: CONFIG, DEVICE ID, PKCE, BASE64URL
    // =========================================================================
    function getConfig() {
        let savedClientId = (localStorage.getItem(STORAGE_KEYS.CLIENT_ID_OVERRIDE) || '').trim();
        if (savedClientId === '0QlogjXqwl6Aygp5') {
            localStorage.removeItem(STORAGE_KEYS.CLIENT_ID_OVERRIDE);
            savedClientId = '';
        }
        const savedSyncUrl = (localStorage.getItem(STORAGE_KEYS.SYNC_API_URL) || '').trim();
        return {
            ...DEFAULT_CONFIG,
            clientId: savedClientId || DEFAULT_CONFIG.clientId,
            syncApiUrl: (savedSyncUrl || DEFAULT_CONFIG.syncApiUrl || '').replace(/\/+$/, '')
        };
    }

    function getRedirectUri() {
        // Saubere Redirect-URL ohne Query-Parameter, Hash oder /index.html
        // -> funktioniert identisch im Browser und als installierte PWA (z.B. https://jlpt-studyde.vercel.app/)
        let path = window.location.pathname || '/';
        if (path.endsWith('/index.html')) {
            path = path.slice(0, -'index.html'.length);
        }
        return window.location.origin + path;
    }

    function isSameOriginApiAvailable() {
        return window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    }

    function getApiBaseUrl(cfg) {
        if (cfg.syncApiUrl) return cfg.syncApiUrl;
        return isSameOriginApiAvailable() ? window.location.origin : '';
    }

    function getDeviceId() {
        let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
        if (!id) {
            id = 'dev_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
            localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
        }
        return id;
    }

    function isAutoSyncEnabled() {
        return localStorage.getItem(STORAGE_KEYS.AUTO_SYNC) !== 'false';
    }

    function base64UrlEncode(bytes) {
        let bin = '';
        for (let i = 0; i < bytes.length; i++) {
            bin += String.fromCharCode(bytes[i]);
        }
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function randomBase64Url(byteLength) {
        const arr = new Uint8Array(byteLength);
        crypto.getRandomValues(arr);
        return base64UrlEncode(arr);
    }

    async function sha256Base64Url(input) {
        const data = new TextEncoder().encode(input);
        const hash = await crypto.subtle.digest('SHA-256', data);
        return base64UrlEncode(new Uint8Array(hash));
    }

    function decodeJwtPayload(jwt) {
        try {
            const parts = String(jwt || '').split('.');
            if (parts.length < 2) return null;
            const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
            const json = decodeURIComponent(
                atob(padded)
                    .split('')
                    .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join('')
            );
            return JSON.parse(json);
        } catch (e) {
            return null;
        }
    }

    // =========================================================================
    // SESSION VERWALTUNG
    // =========================================================================
    function getSession() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.accessToken) return null;
            return parsed;
        } catch (e) {
            return null;
        }
    }

    function saveSession(session) {
        localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    }

    function clearSession() {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
    }

    function isLoggedIn() {
        return !!getSession();
    }

    // =========================================================================
    // CLERK OAUTH 2.0 + PKCE LOGIN FLOW
    // =========================================================================
    async function startDucklingLogin() {
        const cfg = getConfig();
        if (!cfg.clientId) {
            showToast('Bitte zuerst eine Clerk OAuth Client ID eintragen.', 'error');
            return;
        }

        try {
            const codeVerifier = randomBase64Url(64);
            const codeChallenge = await sha256Base64Url(codeVerifier);
            const state = randomBase64Url(24);
            const redirectUri = getRedirectUri();

            const pkcePayload = JSON.stringify({
                codeVerifier,
                state,
                redirectUri,
                createdAt: Date.now()
            });
            try { sessionStorage.setItem(STORAGE_KEYS.PKCE, pkcePayload); } catch (e) {}
            try { localStorage.setItem(STORAGE_KEYS.PKCE, pkcePayload); } catch (e) {}

            const params = new URLSearchParams({
                response_type: 'code',
                client_id: cfg.clientId,
                redirect_uri: redirectUri,
                scope: cfg.scopes,
                state: state,
                code_challenge: codeChallenge,
                code_challenge_method: 'S256'
            });

            window.location.href = `${cfg.authorizationEndpoint}?${params.toString()}`;
        } catch (err) {
            console.error('[DucklingAuth] Login-Start fehlgeschlagen:', err);
            showToast('Login konnte nicht gestartet werden: ' + err.message, 'error');
        }
    }

    async function exchangeToken(bodyParams) {
        const cfg = getConfig();
        const apiBase = getApiBaseUrl(cfg);
        const tokenProxyUrl = cfg.syncApiUrl
            ? `${cfg.syncApiUrl}/oauth/token`
            : (apiBase ? `${apiBase}/api/oauth/token` : '');

        // Versuche zuerst den eigenen Token-Proxy (Vercel /api/oauth/token oder Cloudflare Worker /oauth/token),
        // damit CLERK_CLIENT_SECRET sicher serverseitig bleibt.
        if (tokenProxyUrl) {
            try {
                const proxyRes = await fetch(tokenProxyUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(Object.fromEntries(bodyParams.entries()))
                });
                if (proxyRes.status !== 404) {
                    const proxyData = await proxyRes.json().catch(() => ({}));
                    if (!proxyRes.ok) {
                        throw new Error(proxyData.error_description || proxyData.error || `Token-Proxy Fehler (${proxyRes.status})`);
                    }
                    return proxyData;
                }
            } catch (err) {
                if (err.message && !err.message.includes('Failed to fetch')) {
                    throw err;
                }
            }
        }

        // Direkter OAuth 2.0 PKCE Token-Tausch gegen Clerk
        const res = await fetch(cfg.tokenEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: bodyParams.toString()
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const errMsg = data.error_description || data.error || `HTTP ${res.status}`;
            if (String(errMsg).toLowerCase().includes('secret') || data.error === 'invalid_client') {
                throw new Error(
                    'Clerk OAuth Fehler (' + errMsg + '). Tipp: Aktiviere im Clerk Dashboard bei deiner OAuth-App "Public Client" (für direkten PKCE-Login) ODER trage deine Cloudflare Sync-Worker URL ein.'
                );
            }
            throw new Error(errMsg);
        }
        return data;
    }

    async function fetchUserInfo(accessToken, idToken) {
        const cfg = getConfig();
        try {
            const res = await fetch(cfg.userinfoEndpoint, {
                headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (res.ok) {
                return await res.json();
            }
        } catch (e) {
            console.warn('[DucklingAuth] userinfo Abruf fehlgeschlagen, nutze id_token Fallback:', e);
        }
        const claims = decodeJwtPayload(idToken) || decodeJwtPayload(accessToken) || {};
        return {
            sub: claims.sub || 'unknown',
            name: claims.name || claims.preferred_username || claims.email || 'Duckling User',
            email: claims.email || '',
            picture: claims.picture || '',
            preferred_username: claims.preferred_username || ''
        };
    }

    async function handleOAuthCallbackIfPresent() {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const state = params.get('state');
        const oauthError = params.get('error');
        const oauthErrorDesc = params.get('error_description');

        if (!code && !oauthError) return false;

        // URL sofort bereinigen, damit ein Reload den Code nicht erneut einlöst
        const cleanUrl = window.location.origin + window.location.pathname + window.location.hash;
        window.history.replaceState({}, document.title, cleanUrl);

        if (oauthError) {
            lastErrorMessage = oauthErrorDesc || oauthError;
            currentSyncState = 'error';
            updateAccountUI();
            showToast('Duckling Login abgebrochen: ' + lastErrorMessage, 'error');
            toggleDucklingAccountModal(true);
            return false;
        }

        let pkceRaw = null;
        try { pkceRaw = sessionStorage.getItem(STORAGE_KEYS.PKCE); } catch (e) {}
        if (!pkceRaw) {
            try { pkceRaw = localStorage.getItem(STORAGE_KEYS.PKCE); } catch (e) {}
        }
        try { sessionStorage.removeItem(STORAGE_KEYS.PKCE); } catch (e) {}
        try { localStorage.removeItem(STORAGE_KEYS.PKCE); } catch (e) {}

        if (!pkceRaw) {
            lastErrorMessage = 'OAuth-Sitzung abgelaufen (PKCE-Daten fehlen). Bitte erneut einloggen.';
            currentSyncState = 'error';
            updateAccountUI();
            showToast(lastErrorMessage, 'error');
            return false;
        }

        const pkce = JSON.parse(pkceRaw);
        if (!state || state !== pkce.state) {
            lastErrorMessage = 'Sicherheitsprüfung (OAuth State) fehlgeschlagen. Bitte erneut einloggen.';
            currentSyncState = 'error';
            updateAccountUI();
            showToast(lastErrorMessage, 'error');
            return false;
        }

        try {
            currentSyncState = 'syncing';
            updateAccountUI();

            const cfg = getConfig();
            const tokenParams = new URLSearchParams({
                grant_type: 'authorization_code',
                client_id: cfg.clientId,
                code: code,
                redirect_uri: pkce.redirectUri || getRedirectUri(),
                code_verifier: pkce.codeVerifier
            });

            const tokenData = await exchangeToken(tokenParams);
            const user = await fetchUserInfo(tokenData.access_token, tokenData.id_token);

            const session = {
                accessToken: tokenData.access_token,
                refreshToken: tokenData.refresh_token || null,
                idToken: tokenData.id_token || null,
                expiresAt: Date.now() + ((tokenData.expires_in || 3600) * 1000),
                user: {
                    sub: user.sub || 'unknown',
                    name: user.name || user.given_name || user.preferred_username || user.email || 'Duckling User',
                    email: user.email || '',
                    picture: user.picture || '',
                    username: user.preferred_username || ''
                },
                loggedInAt: Date.now()
            };

            saveSession(session);
            lastErrorMessage = '';
            showToast(`Willkommen, ${session.user.name}! Duckling Account verbunden.`, 'success');

            // Direkt nach Login lokalen Account-Backup prüfen & Cloud-Sync starten
            await syncNow({ reason: 'login', forcePull: true });
            updateAccountUI();
            return true;
        } catch (err) {
            console.error('[DucklingAuth] Token-Austausch fehlgeschlagen:', err);
            lastErrorMessage = err.message || 'Token-Austausch fehlgeschlagen.';
            currentSyncState = 'error';
            updateAccountUI();
            showToast(lastErrorMessage, 'error');
            toggleDucklingAccountModal(true);
            return false;
        }
    }

    async function ensureValidAccessToken() {
        const session = getSession();
        if (!session) return null;

        // Noch mehr als 60 Sekunden gültig
        if (session.expiresAt && Date.now() < session.expiresAt - 60000) {
            return session.accessToken;
        }

        if (!session.refreshToken) {
            return session.accessToken;
        }

        try {
            const cfg = getConfig();
            const params = new URLSearchParams({
                grant_type: 'refresh_token',
                client_id: cfg.clientId,
                refresh_token: session.refreshToken
            });
            const tokenData = await exchangeToken(params);
            session.accessToken = tokenData.access_token;
            if (tokenData.refresh_token) session.refreshToken = tokenData.refresh_token;
            if (tokenData.id_token) session.idToken = tokenData.id_token;
            session.expiresAt = Date.now() + ((tokenData.expires_in || 3600) * 1000);
            saveSession(session);
            return session.accessToken;
        } catch (err) {
            console.warn('[DucklingAuth] Token-Refresh fehlgeschlagen:', err);
            return session.accessToken;
        }
    }

    async function logoutDucklingAccount() {
        const session = getSession();
        if (session) {
            // Vor dem Ausloggen noch einmal versuchen zu syncen
            if (syncDirty && navigator.onLine && getConfig().syncApiUrl) {
                try { await syncNow({ reason: 'logout' }); } catch (e) {}
            }
            // Lokales Account-Backup sichern
            savePerUserLocalBackup(session.user.sub, collectLocalProgressSnapshot());

            // Token best-effort bei Clerk widerrufen
            try {
                const cfg = getConfig();
                await fetch(cfg.revocationEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        token: session.accessToken,
                        client_id: cfg.clientId
                    }).toString()
                });
            } catch (e) {}
        }

        clearSession();
        currentSyncState = 'idle';
        lastErrorMessage = '';
        updateAccountUI();
        showToast('Von Duckling Account abgemeldet. Dein lokaler Fortschritt bleibt erhalten.', 'info');
    }

    // =========================================================================
    // VOLLSTÄNDIGER LERNFORTSCHRITT: SNAPSHOT, SMART MERGE & APPLY
    // =========================================================================
    function collectLocalProgressSnapshot() {
        // In-Memory-Daten (Vokabeln/Kanji) zuerst sicher in localStorage flushen
        if (typeof window.saveUserStats === 'function' && window.vocabData && Object.keys(window.vocabData).length > 0) {
            const prevFlag = isApplyingRemote;
            isApplyingRemote = true;
            try { window.saveUserStats(); } catch (e) {}
            isApplyingRemote = prevFlag;
        }

        const data = {};
        PROGRESS_KEYS.forEach(key => {
            const val = localStorage.getItem(key);
            if (val !== null) {
                data[key] = val;
            }
        });

        const updatedAt = parseInt(localStorage.getItem(STORAGE_KEYS.LOCAL_UPDATED_AT) || '0', 10) || Date.now();
        return {
            version: 1,
            updatedAt,
            deviceId: getDeviceId(),
            data
        };
    }

    function safeJsonParse(str, fallback) {
        try {
            return str ? JSON.parse(str) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function mergeUserStats(localStr, remoteStr) {
        const a = safeJsonParse(localStr, {}) || {};
        const b = safeJsonParse(remoteStr, {}) || {};
        const merged = {
            learnedVocab: {},
            learnedKanji: {},
            learnedGrammar: {},
            vocabMeta: {}
        };

        // Union für learnedVocab, learnedKanji, learnedGrammar pro JLPT-Level
        ['learnedVocab', 'learnedKanji', 'learnedGrammar'].forEach(section => {
            const secA = a[section] || {};
            const secB = b[section] || {};
            const levels = new Set([...Object.keys(secA), ...Object.keys(secB)]);
            levels.forEach(lvl => {
                const arrA = Array.isArray(secA[lvl]) ? secA[lvl] : [];
                const arrB = Array.isArray(secB[lvl]) ? secB[lvl] : [];
                merged[section][lvl] = Array.from(new Set([...arrA, ...arrB]));
            });
        });

        // Intelligenter Merge für vocabMeta (SRS Box, Favoriten, Fehler, nextReview)
        const metaA = a.vocabMeta || {};
        const metaB = b.vocabMeta || {};
        const metaLevels = new Set([...Object.keys(metaA), ...Object.keys(metaB)]);
        metaLevels.forEach(lvl => {
            merged.vocabMeta[lvl] = {};
            const mapA = metaA[lvl] || {};
            const mapB = metaB[lvl] || {};
            const words = new Set([...Object.keys(mapA), ...Object.keys(mapB)]);
            words.forEach(kana => {
                const mA = mapA[kana];
                const mB = mapB[kana];
                if (mA && !mB) {
                    merged.vocabMeta[lvl][kana] = mA;
                } else if (!mA && mB) {
                    merged.vocabMeta[lvl][kana] = mB;
                } else if (mA && mB) {
                    const useB = (mB.r || 0) > (mA.r || 0);
                    merged.vocabMeta[lvl][kana] = {
                        b: Math.max(mA.b || 0, mB.b || 0),
                        f: (mA.f || mB.f) ? 1 : 0,
                        m: useB ? (mB.m || 0) : (mA.m || 0),
                        r: Math.max(mA.r || 0, mB.r || 0)
                    };
                }
            });
        });

        return JSON.stringify(merged);
    }

    function mergeProgressSnapshots(localSnap, remoteSnap) {
        if (!remoteSnap || !remoteSnap.data) return localSnap;
        if (!localSnap || !localSnap.data) return remoteSnap;

        const loc = localSnap.data || {};
        const rem = remoteSnap.data || {};
        const remNewer = (remoteSnap.updatedAt || 0) > (localSnap.updatedAt || 0);
        const mergedData = {};

        // 1. userStats (Vokabeln, SRS, Favoriten, Kanji, Grammatik)
        if (loc.userStats || rem.userStats) {
            mergedData.userStats = mergeUserStats(loc.userStats, rem.userStats);
        }

        // 1b. adaptiveLearningData (Schwächen, Fehler-Queue, Themen-Trefferquoten, JLPT-Reife)
        if (loc.adaptiveLearningData || rem.adaptiveLearningData) {
            if (window.AdaptiveLearning && typeof window.AdaptiveLearning.mergeAdaptiveDataStrings === 'function') {
                mergedData.adaptiveLearningData = window.AdaptiveLearning.mergeAdaptiveDataStrings(
                    loc.adaptiveLearningData,
                    rem.adaptiveLearningData
                );
            } else {
                mergedData.adaptiveLearningData = remNewer
                    ? (rem.adaptiveLearningData || loc.adaptiveLearningData)
                    : (loc.adaptiveLearningData || rem.adaptiveLearningData);
            }
        }

        // 2. pathProgress (Union aller abgeschlossenen Knoten)
        const pathA = safeJsonParse(loc.pathProgress, []);
        const pathB = safeJsonParse(rem.pathProgress, []);
        if (pathA.length || pathB.length) {
            mergedData.pathProgress = JSON.stringify(Array.from(new Set([...pathA, ...pathB])));
        }

        // 3. Monoton steigende Zähler: XP & bestandene Prüfungen
        const xpA = parseInt(loc.userXP || '0', 10) || 0;
        const xpB = parseInt(rem.userXP || '0', 10) || 0;
        if (xpA || xpB) mergedData.userXP = String(Math.max(xpA, xpB));

        const exA = parseInt(loc.examsCompleted || '0', 10) || 0;
        const exB = parseInt(rem.examsCompleted || '0', 10) || 0;
        if (exA || exB) mergedData.examsCompleted = String(Math.max(exA, exB));

        // 4. Streak & letztes Übungsdatum
        const dateA = loc.lastPracticeDate || '';
        const dateB = rem.lastPracticeDate || '';
        const streakA = parseInt(loc.streakCount || '0', 10) || 0;
        const streakB = parseInt(rem.streakCount || '0', 10) || 0;
        if (dateA || dateB || streakA || streakB) {
            if (dateB > dateA) {
                mergedData.lastPracticeDate = dateB;
                mergedData.streakCount = String(streakB);
            } else if (dateA > dateB) {
                mergedData.lastPracticeDate = dateA;
                mergedData.streakCount = String(streakA);
            } else {
                if (dateA) mergedData.lastPracticeDate = dateA;
                mergedData.streakCount = String(Math.max(streakA, streakB));
            }
        }

        // 5. Tagesziel
        const dgDateA = loc.dailyGoalDate || '';
        const dgDateB = rem.dailyGoalDate || '';
        const dgCntA = parseInt(loc.dailyGoalCount || '0', 10) || 0;
        const dgCntB = parseInt(rem.dailyGoalCount || '0', 10) || 0;
        if (dgDateA || dgDateB) {
            if (dgDateB > dgDateA) {
                mergedData.dailyGoalDate = dgDateB;
                mergedData.dailyGoalCount = String(dgCntB);
            } else if (dgDateA > dgDateB) {
                mergedData.dailyGoalDate = dgDateA;
                mergedData.dailyGoalCount = String(dgCntA);
            } else {
                mergedData.dailyGoalDate = dgDateA;
                mergedData.dailyGoalCount = String(Math.max(dgCntA, dgCntB));
            }
        }

        // 6. Einstellungen & Tages-Challenge (neuerer Zeitstempel gewinnt)
        [
            'vocabBlockSize',
            'jlpt_app_theme',
            'jlpt_sakura_petals',
            'dailyChallengeWords',
            'dailyChallengeLastReset'
        ].forEach(key => {
            if (remNewer && rem[key] !== undefined) mergedData[key] = rem[key];
            else if (loc[key] !== undefined) mergedData[key] = loc[key];
            else if (rem[key] !== undefined) mergedData[key] = rem[key];
        });

        return {
            version: 1,
            updatedAt: Math.max(localSnap.updatedAt || 0, remoteSnap.updatedAt || 0, Date.now()),
            deviceId: getDeviceId(),
            data: mergedData
        };
    }

    function applyProgressSnapshotToApp(snapshot) {
        if (!snapshot || !snapshot.data) return;

        isApplyingRemote = true;
        try {
            const data = snapshot.data;
            PROGRESS_KEYS.forEach(key => {
                if (data[key] !== undefined && data[key] !== null) {
                    localStorage.setItem(key, String(data[key]));
                }
            });
            localStorage.setItem(STORAGE_KEYS.LOCAL_UPDATED_AT, String(snapshot.updatedAt || Date.now()));

            // App-UI & In-Memory-Daten live aktualisieren
            if (typeof window.loadUserStats === 'function') {
                try { window.loadUserStats(); } catch (e) {}
            }
            if (window.AdaptiveLearning) {
                try {
                    window.AdaptiveLearning.loadData();
                    window.AdaptiveLearning.renderLernHub();
                } catch (e) {}
            }
            if (typeof window.syncPathProgressFromStorage === 'function') {
                try { window.syncPathProgressFromStorage(); } catch (e) {}
            }
            if (typeof window.updateDailyGoalUI === 'function') {
                try { window.updateDailyGoalUI(); } catch (e) {}
            }
            if (typeof window.renderStats === 'function') {
                try { window.renderStats(); } catch (e) {}
            }
            if (typeof window.renderTestCenter === 'function') {
                try { window.renderTestCenter(); } catch (e) {}
            }
            if (data.jlpt_app_theme && typeof window.setAppTheme === 'function') {
                try { window.setAppTheme(data.jlpt_app_theme, false); } catch (e) {}
            }
            if (data.jlpt_sakura_petals !== undefined && typeof window.setSakuraPetals === 'function') {
                try { window.setSakuraPetals(data.jlpt_sakura_petals !== 'false'); } catch (e) {}
            }
            if (data.vocabBlockSize && window.state) {
                const bs = parseInt(data.vocabBlockSize, 10);
                if (bs > 0) window.state.blockSize = bs;
            }
        } finally {
            isApplyingRemote = false;
        }
    }

    function savePerUserLocalBackup(sub, snapshot) {
        if (!sub || !snapshot) return;
        try {
            localStorage.setItem(STORAGE_KEYS.BACKUP_PREFIX + sub, JSON.stringify(snapshot));
        } catch (e) {}
    }

    function loadPerUserLocalBackup(sub) {
        if (!sub) return null;
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.BACKUP_PREFIX + sub);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    // =========================================================================
    // CLOUD SYNC ENGINE (PULL -> SMART MERGE -> PUSH)
    // =========================================================================
    async function syncNow(options = {}) {
        const session = getSession();
        if (!session) {
            currentSyncState = 'idle';
            updateAccountUI();
            return false;
        }

        if (isSyncing) return false;

        const cfg = getConfig();
        const localSnap = collectLocalProgressSnapshot();

        // Immer zuerst lokales Account-Backup mit lokalem Stand mergen & sichern
        const localUserBackup = loadPerUserLocalBackup(session.user.sub);
        let workingSnap = localSnap;
        if (options.reason === 'login' && localUserBackup) {
            workingSnap = mergeProgressSnapshots(localSnap, localUserBackup);
            applyProgressSnapshotToApp(workingSnap);
        }
        savePerUserLocalBackup(session.user.sub, workingSnap);

        // Kein Cloud-Sync-Endpoint erreichbar (z.B. file://) -> Account läuft lokal + JSON-Backup
        const apiBase = getApiBaseUrl(cfg);
        if (!apiBase) {
            currentSyncState = 'local-only';
            syncDirty = false;
            updateAccountUI();
            return true;
        }

        if (!navigator.onLine) {
            currentSyncState = 'offline';
            updateAccountUI();
            return false;
        }

        isSyncing = true;
        currentSyncState = 'syncing';
        lastErrorMessage = '';
        updateAccountUI();

        try {
            const token = await ensureValidAccessToken();
            if (!token) throw new Error('Kein gültiger Access-Token vorhanden.');

            // 1. Remote-Stand abrufen
            const getRes = await fetch(`${apiBase}/api/progress`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/json'
                }
            });

            if (getRes.status === 503) {
                const body503 = await getRes.json().catch(() => ({}));
                currentSyncState = 'local-only';
                lastErrorMessage = body503.error_description || 'Cloud-Speicher (Upstash Redis) in Vercel noch nicht verbunden.';
                updateAccountUI();
                return false;
            }
            if (getRes.status === 401) {
                throw new Error('Duckling-Sitzung abgelaufen. Bitte kurz erneut einloggen.');
            }
            if (!getRes.ok && getRes.status !== 404) {
                throw new Error(`Cloud-Abruf fehlgeschlagen (HTTP ${getRes.status})`);
            }

            let remoteSnap = null;
            if (getRes.ok) {
                const body = await getRes.json().catch(() => null);
                remoteSnap = body && body.snapshot ? body.snapshot : body;
            }

            // 2. Smart Merge
            const mergedSnap = mergeProgressSnapshots(workingSnap, remoteSnap);
            applyProgressSnapshotToApp(mergedSnap);
            savePerUserLocalBackup(session.user.sub, mergedSnap);

            // 3. Gemergten Stand in die Cloud pushen
            const putRes = await fetch(`${apiBase}/api/progress`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ snapshot: mergedSnap })
            });

            if (!putRes.ok) {
                throw new Error(`Cloud-Speicherung fehlgeschlagen (HTTP ${putRes.status})`);
            }

            syncDirty = false;
            lastPullCheckAt = Date.now();
            localStorage.setItem(STORAGE_KEYS.LAST_SYNC, String(Date.now()));
            currentSyncState = 'synced';
            lastErrorMessage = '';
            updateAccountUI();

            if (options.notifyUser) {
                showToast('Lernfortschritt erfolgreich über Duckling Cloud synchronisiert!', 'success');
            }
            return true;
        } catch (err) {
            console.error('[DucklingSync] Sync-Fehler:', err);
            currentSyncState = 'error';
            lastErrorMessage = err.message || 'Unbekannter Sync-Fehler';
            updateAccountUI();
            if (options.notifyUser) {
                showToast('Sync-Fehler: ' + lastErrorMessage, 'error');
            }
            return false;
        } finally {
            isSyncing = false;
        }
    }

    function scheduleAutoSync() {
        if (isApplyingRemote) return;
        localStorage.setItem(STORAGE_KEYS.LOCAL_UPDATED_AT, String(Date.now()));
        syncDirty = true;

        const session = getSession();
        if (!session) return;

        // Lokales Account-Backup sofort aktuell halten
        clearTimeout(autoSyncTimer);
        if (!isAutoSyncEnabled()) return;

        autoSyncTimer = setTimeout(() => {
            syncNow({ reason: 'auto' });
        }, 2500);
    }

    // Automatische Überwachung aller localStorage.setItem-Aufrufe für Fortschritts-Keys
    function installStorageAutoSyncHook() {
        const origSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            origSetItem.apply(this, arguments);
            if (this === window.localStorage && !isApplyingRemote && PROGRESS_KEY_SET.has(key)) {
                scheduleAutoSync();
            }
        };
    }

    // =========================================================================
    // MANUELLER JSON EXPORT / IMPORT (ZUSÄTZLICHE SICHERHEIT)
    // =========================================================================
    function exportProgressBackup() {
        const snap = collectLocalProgressSnapshot();
        const session = getSession();
        const payload = {
            app: 'JLPT StudyDE',
            exportedAt: new Date().toISOString(),
            account: session ? { name: session.user.name, email: session.user.email, sub: session.user.sub } : null,
            snapshot: snap
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `jlpt-duckling-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Fortschritts-Backup heruntergeladen!', 'success');
    }

    function triggerImportProgressBackup() {
        const input = document.getElementById('duckling-import-file');
        if (input) {
            input.value = '';
            input.click();
        }
    }

    async function handleImportProgressFile(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            const importedSnap = parsed.snapshot || parsed;
            if (!importedSnap || !importedSnap.data) {
                throw new Error('Ungültiges Backup-Format.');
            }
            const merged = mergeProgressSnapshots(collectLocalProgressSnapshot(), importedSnap);
            applyProgressSnapshotToApp(merged);
            syncDirty = true;
            if (isLoggedIn()) {
                await syncNow({ reason: 'import' });
            }
            updateAccountUI();
            showToast('Backup erfolgreich importiert & zusammengeführt!', 'success');
        } catch (err) {
            showToast('Import fehlgeschlagen: ' + err.message, 'error');
        }
    }

    // =========================================================================
    // EINSTELLUNGEN IM MODAL SPEICHERN
    // =========================================================================
    async function saveDucklingSyncSettings() {
        const urlEl = document.getElementById('duckling-sync-url-input');
        const cidEl = document.getElementById('duckling-client-id-input');
        const urlVal = urlEl ? urlEl.value.trim().replace(/\/+$/, '') : '';
        const cidVal = cidEl ? cidEl.value.trim() : '';

        if (urlVal) localStorage.setItem(STORAGE_KEYS.SYNC_API_URL, urlVal);
        else localStorage.removeItem(STORAGE_KEYS.SYNC_API_URL);

        if (cidVal && cidVal !== DEFAULT_CONFIG.clientId) {
            localStorage.setItem(STORAGE_KEYS.CLIENT_ID_OVERRIDE, cidVal);
        } else {
            localStorage.removeItem(STORAGE_KEYS.CLIENT_ID_OVERRIDE);
        }

        showToast('Duckling Sync-Einstellungen gespeichert!', 'success');
        updateAccountUI();
        if (isLoggedIn() && urlVal) {
            await syncNow({ reason: 'settings', notifyUser: true });
        }
    }

    function toggleDucklingAutoSync(enabled) {
        localStorage.setItem(STORAGE_KEYS.AUTO_SYNC, enabled ? 'true' : 'false');
        updateAccountUI();
        if (enabled && isLoggedIn()) {
            syncNow({ reason: 'toggle-on' });
        }
    }

    function copyDucklingRedirectUri() {
        const uri = getRedirectUri();
        if (navigator.clipboard) {
            navigator.clipboard.writeText(uri).then(() => {
                showToast('Redirect-URL kopiert!', 'success');
            }).catch(() => {});
        }
    }

    // =========================================================================
    // UI RENDERING & TOAST
    // =========================================================================
    function showToast(message, type) {
        let el = document.getElementById('duckling-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'duckling-toast';
            document.body.appendChild(el);
        }
        el.textContent = message;
        el.className = 'duckling-toast show ' + (type || 'info');
        clearTimeout(el._hideTimer);
        el._hideTimer = setTimeout(() => {
            el.classList.remove('show');
        }, 4200);
    }

    function formatLastSyncTime() {
        const ts = parseInt(localStorage.getItem(STORAGE_KEYS.LAST_SYNC) || '0', 10);
        if (!ts) return 'Noch nie';
        const d = new Date(ts);
        return d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) +
            ' (' + d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ')';
    }

    function getProgressSummary() {
        const stats = safeJsonParse(localStorage.getItem('userStats'), {}) || {};
        let vocabCount = 0;
        let kanjiCount = 0;
        if (stats.learnedVocab) {
            Object.values(stats.learnedVocab).forEach(arr => { if (Array.isArray(arr)) vocabCount += arr.length; });
        }
        if (stats.learnedKanji) {
            Object.values(stats.learnedKanji).forEach(arr => { if (Array.isArray(arr)) kanjiCount += arr.length; });
        }
        const xp = parseInt(localStorage.getItem('userXP') || '0', 10) || 0;
        const streak = typeof window.getEffectiveStreak === 'function'
            ? window.getEffectiveStreak()
            : (parseInt(localStorage.getItem('streakCount') || '0', 10) || 0);
        const path = safeJsonParse(localStorage.getItem('pathProgress'), []);
        return { vocabCount, kanjiCount, xp, streak, pathCount: Array.isArray(path) ? path.length : 0 };
    }

    function updateAccountUI() {
        const session = getSession();
        const cfg = getConfig();

        // 1. Header Pill Button
        const headerBtn = document.getElementById('duckling-account-btn');
        const headerAvatar = document.getElementById('duckling-header-avatar');
        const headerLabel = document.getElementById('duckling-header-label');
        const headerDot = document.getElementById('duckling-header-dot');

        if (headerBtn && headerLabel) {
            if (session) {
                const shortName = (session.user.name || 'Duckling').split(' ')[0];
                headerLabel.textContent = shortName;
                if (headerAvatar) {
                    if (session.user.picture) {
                        headerAvatar.innerHTML = `<img src="${session.user.picture}" alt="" style="width:18px;height:18px;border-radius:50%;object-fit:cover;display:block;" />`;
                    } else {
                        headerAvatar.textContent = '';
                    }
                }
                if (headerDot) {
                    headerDot.classList.remove('hidden');
                    headerDot.className = 'duckling-sync-dot state-' + currentSyncState;
                    headerDot.title = getSyncStatusText();
                }
            } else {
                headerLabel.textContent = 'Duckling Login';
                if (headerAvatar) headerAvatar.textContent = '';
                if (headerDot) headerDot.classList.add('hidden');
            }
        }

        // 2. Modal Inhalte
        const loggedOutView = document.getElementById('duckling-logged-out-view');
        const loggedInView = document.getElementById('duckling-logged-in-view');
        if (loggedOutView && loggedInView) {
            loggedOutView.classList.toggle('hidden', !!session);
            loggedInView.classList.toggle('hidden', !session);
        }

        if (session) {
            const avatarEl = document.getElementById('duckling-profile-avatar');
            const nameEl = document.getElementById('duckling-profile-name');
            const emailEl = document.getElementById('duckling-profile-email');
            if (avatarEl) {
                if (session.user.picture) {
                    avatarEl.innerHTML = `<img src="${session.user.picture}" alt="Avatar" style="width:46px;height:46px;border-radius:50%;object-fit:cover;" />`;
                } else {
                    avatarEl.textContent = 'D';
                }
            }
            if (nameEl) nameEl.textContent = session.user.name || 'Duckling Account';
            if (emailEl) emailEl.textContent = session.user.email || session.user.sub;

            const badgeEl = document.getElementById('duckling-sync-status-badge');
            if (badgeEl) {
                badgeEl.textContent = getSyncStatusText();
                badgeEl.className = 'duckling-status-badge state-' + currentSyncState;
            }

            const lastSyncEl = document.getElementById('duckling-last-sync-text');
            if (lastSyncEl) lastSyncEl.textContent = formatLastSyncTime();

            const autoChk = document.getElementById('duckling-auto-sync-chk');
            if (autoChk) autoChk.checked = isAutoSyncEnabled();

            const localHint = document.getElementById('duckling-cloud-setup-hint');
            if (localHint) localHint.classList.toggle('hidden', !!(cfg.syncApiUrl || isSameOriginApiAvailable()));
        }

        // Fortschritts-Zusammenfassung im Modal
        const summary = getProgressSummary();
        const sumEl = document.getElementById('duckling-progress-summary');
        if (sumEl) {
            sumEl.innerHTML = `
                <div class="duckling-stat-chip"><b>${summary.vocabCount}</b><span>Vokabeln</span></div>
                <div class="duckling-stat-chip"><b>${summary.kanjiCount}</b><span>Kanji</span></div>
                <div class="duckling-stat-chip"><b>${summary.xp}</b><span>XP</span></div>
                <div class="duckling-stat-chip"><b>${summary.streak}</b><span>Streak</span></div>
                <div class="duckling-stat-chip"><b>${summary.pathCount}</b><span>Pfad</span></div>
            `;
        }

        // Fehlerbox
        const errBox = document.getElementById('duckling-error-box');
        if (errBox) {
            if (lastErrorMessage) {
                errBox.textContent = lastErrorMessage;
                errBox.classList.remove('hidden');
            } else {
                errBox.classList.add('hidden');
            }
        }

        // Einstellungsfelder befüllen (nur wenn nicht aktiv fokussiert)
        const urlEl = document.getElementById('duckling-sync-url-input');
        if (urlEl && document.activeElement !== urlEl) urlEl.value = cfg.syncApiUrl;
        const cidEl = document.getElementById('duckling-client-id-input');
        if (cidEl && document.activeElement !== cidEl) cidEl.value = cfg.clientId;
        const redirEl = document.getElementById('duckling-redirect-uri-display');
        if (redirEl) redirEl.textContent = getRedirectUri();

        // Lern-Hub live aktualisieren, falls sichtbar
        const hubView = document.getElementById('view-lernhub');
        if (hubView && !hubView.classList.contains('hidden') && window.AdaptiveLearning && typeof window.AdaptiveLearning.renderLernHub === 'function') {
            try { window.AdaptiveLearning.renderLernHub(); } catch (e) {}
        }
    }

    function getSyncStatusText() {
        switch (currentSyncState) {
            case 'syncing': return 'Synchronisiere...';
            case 'synced': return 'Cloud-Sync aktiv';
            case 'offline': return 'Offline (wartet auf Netz)';
            case 'local-only': return 'Eingeloggt (Cloud-URL fehlt)';
            case 'error': return 'Sync-Fehler';
            default: return 'Bereit';
        }
    }

    function toggleDucklingAccountModal(forceOpen) {
        const modal = document.getElementById('duckling-account-modal');
        if (!modal) return;
        const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : modal.classList.contains('hidden');
        modal.classList.toggle('hidden', !shouldOpen);
        if (shouldOpen) {
            updateAccountUI();
        }
    }

    // =========================================================================
    // INITIALISIERUNG & EVENT LISTENER
    // =========================================================================
    async function initDucklingAuthSync() {
        installStorageAutoSyncHook();
        updateAccountUI();

        // 1. OAuth Callback verarbeiten, falls wir gerade von clerk.ducklingos.me zurückkommen
        const handledCallback = await handleOAuthCallbackIfPresent();

        // 2. Falls bereits eingeloggt, beim Start automatisch mit Cloud synchronisieren
        if (!handledCallback && isLoggedIn() && isAutoSyncEnabled()) {
            // Kurz warten bis App-Daten (Vocab.json etc.) geladen sind
            setTimeout(() => {
                syncNow({ reason: 'startup', forcePull: true });
            }, 1200);
        }

        // 3. Cross-Platform Auto-Sync bei Rückkehr in den Tab oder wenn wieder online
        window.addEventListener('online', () => {
            if (isLoggedIn() && isAutoSyncEnabled()) {
                syncNow({ reason: 'online' });
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && isLoggedIn() && isAutoSyncEnabled()) {
                if (Date.now() - lastPullCheckAt > 30000 || syncDirty) {
                    syncNow({ reason: 'visibility' });
                }
            }
        });

        // 4. Periodischer Hintergrund-Sync alle 5 Minuten
        setInterval(() => {
            if (document.visibilityState === 'visible' && isLoggedIn() && isAutoSyncEnabled() && navigator.onLine) {
                syncNow({ reason: 'periodic' });
            }
        }, 5 * 60 * 1000);
    }

    // Globale API für Buttons in index.html
    window.DucklingAuth = {
        login: startDucklingLogin,
        logout: logoutDucklingAccount,
        syncNow: () => syncNow({ reason: 'manual', notifyUser: true }),
        toggleModal: toggleDucklingAccountModal,
        toggleAutoSync: toggleDucklingAutoSync,
        saveSettings: saveDucklingSyncSettings,
        exportBackup: exportProgressBackup,
        triggerImport: triggerImportProgressBackup,
        handleImportFile: handleImportProgressFile,
        copyRedirectUri: copyDucklingRedirectUri,
        getSession,
        isLoggedIn
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDucklingAuthSync);
    } else {
        initDucklingAuthSync();
    }
})();

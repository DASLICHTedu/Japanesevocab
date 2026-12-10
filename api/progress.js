/**
 * Vercel Serverless Function: GET / PUT /api/progress
 * Verifiziert den Duckling/Clerk Access-Token gegen /oauth/userinfo
 * und speichert den Lernfortschritt pro Nutzer (sub) in Upstash Redis / Vercel KV.
 *
 * Unterstützte Vercel Storage Environment Variables (automatisch gesetzt bei Vercel -> Storage -> Upstash Redis):
 * - KV_REST_API_URL + KV_REST_API_TOKEN
 * - ODER UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 */

const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

function getRedisConfig() {
    const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
    if (!url || !token) return null;
    return { url, token };
}

async function verifyDucklingUser(req) {
    const authHeader = req.headers.authorization || req.headers.Authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;

    const issuer = (process.env.CLERK_ISSUER || 'https://clerk.ducklingos.me').replace(/\/+$/, '');
    const res = await fetch(`${issuer}/oauth/userinfo`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return null;

    const user = await res.json().catch(() => null);
    if (!user || !user.sub) return null;
    return user;
}

async function redisCommand(cfg, commandArray) {
    const res = await fetch(cfg.url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${cfg.token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(commandArray)
    });
    if (!res.ok) {
        throw new Error(`Storage error (${res.status})`);
    }
    return await res.json();
}

module.exports = async function handler(req, res) {
    if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
    }

    const redisCfg = getRedisConfig();
    if (!redisCfg) {
        res.status(503).json({
            error: 'storage_not_configured',
            error_description: 'Cloud-Speicher noch nicht verbunden. Verbinde in Vercel unter Storage -> Upstash Redis (kostenlos).'
        });
        return;
    }

    const user = await verifyDucklingUser(req);
    if (!user) {
        res.status(401).json({ error: 'unauthorized' });
        return;
    }

    const key = `jlpt_progress:${user.sub}`;

    try {
        if (req.method === 'GET') {
            const result = await redisCommand(redisCfg, ['GET', key]);
            if (!result || !result.result) {
                res.status(404).json({ snapshot: null });
                return;
            }
            const snapshot = typeof result.result === 'string' ? JSON.parse(result.result) : result.result;
            res.status(200).json({ snapshot, sub: user.sub });
            return;
        }

        if (req.method === 'PUT') {
            const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
            const snapshot = body && body.snapshot ? body.snapshot : body;
            if (!snapshot || typeof snapshot !== 'object' || !snapshot.data) {
                res.status(400).json({ error: 'invalid_snapshot' });
                return;
            }

            snapshot.serverSavedAt = Date.now();
            const serialized = JSON.stringify(snapshot);
            if (Buffer.byteLength(serialized, 'utf8') > MAX_PAYLOAD_BYTES) {
                res.status(413).json({ error: 'payload_too_large' });
                return;
            }

            await redisCommand(redisCfg, ['SET', key, serialized]);
            res.status(200).json({ ok: true, serverSavedAt: snapshot.serverSavedAt });
            return;
        }

        res.status(405).json({ error: 'method_not_allowed' });
    } catch (err) {
        res.status(500).json({ error: 'sync_error', error_description: err.message });
    }
};

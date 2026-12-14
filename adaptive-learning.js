/**
 * Adaptive Learning System & Lern-Hub for JLPT StudyDE
 * - Repeats faulty tasks more frequently (Mistake Queue + Error Weighting)
 * - Queries high-accuracy topics less frequently (Adaptive Topic Weighting)
 * - Automatically detects weaknesses (e.g. Particles, Kanji, Vocab, Grammar, Reading, Listening)
 * - Dynamically adapts the learning path
 * - Estimates progress toward JLPT N5-N1 exam readiness
 * - Fully synced with Duckling Account via localStorage key 'adaptiveLearningData'
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'adaptiveLearningData';
    const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
    const PASS_SCORES = { N5: 80, N4: 90, N3: 95, N2: 90, N1: 100 };

    const TOPICS = {
        vocab:     { id: 'vocab',     label: 'Vokabeln',  icon: 'V', color: '#3b82f6', targetTab: 'lernen' },
        kanji:     { id: 'kanji',     label: 'Kanji',     icon: '漢', color: '#8b5cf6', targetTab: 'kanji' },
        particles: { id: 'particles', label: 'Partikel',  icon: 'P', color: '#ec4899', targetTab: 'grammatik' },
        grammar:   { id: 'grammar',   label: 'Grammatik', icon: 'G', color: '#f59e0b', targetTab: 'grammatik' },
        reading:   { id: 'reading',   label: 'Lesen',     icon: 'L', color: '#10b981', targetTab: 'lesen' },
        listening: { id: 'listening', label: 'Hören',     icon: 'H', color: '#06b6d4', targetTab: 'hoeren' },
        kana:      { id: 'kana',      label: 'Kana',      icon: 'あア', color: '#f43f5e', targetTab: 'kana' },
        alltag:    { id: 'alltag',    label: 'Alltag',    icon: 'A', color: '#14b8a6', targetTab: 'alltag' }
    };
    const TOPIC_IDS = Object.keys(TOPICS);

    const KANA_ADAPTIVE_BANK = [
        { c: 'あ', r: 'a', t: 'Hiragana' }, { c: 'い', r: 'i', t: 'Hiragana' }, { c: 'う', r: 'u', t: 'Hiragana' }, { c: 'え', r: 'e', t: 'Hiragana' }, { c: 'お', r: 'o', t: 'Hiragana' },
        { c: 'か', r: 'ka', t: 'Hiragana' }, { c: 'き', r: 'ki', t: 'Hiragana' }, { c: 'く', r: 'ku', t: 'Hiragana' }, { c: 'け', r: 'ke', t: 'Hiragana' }, { c: 'こ', r: 'ko', t: 'Hiragana' },
        { c: 'さ', r: 'sa', t: 'Hiragana' }, { c: 'し', r: 'shi', t: 'Hiragana' }, { c: 'す', r: 'su', t: 'Hiragana' }, { c: 'せ', r: 'se', t: 'Hiragana' }, { c: 'そ', r: 'so', t: 'Hiragana' },
        { c: 'た', r: 'ta', t: 'Hiragana' }, { c: 'ち', r: 'chi', t: 'Hiragana' }, { c: 'つ', r: 'tsu', t: 'Hiragana' }, { c: 'て', r: 'te', t: 'Hiragana' }, { c: 'と', r: 'to', t: 'Hiragana' },
        { c: 'な', r: 'na', t: 'Hiragana' }, { c: 'に', r: 'ni', t: 'Hiragana' }, { c: 'ぬ', r: 'nu', t: 'Hiragana' }, { c: 'ね', r: 'ne', t: 'Hiragana' }, { c: 'の', r: 'no', t: 'Hiragana' },
        { c: 'は', r: 'ha', t: 'Hiragana' }, { c: 'ひ', r: 'hi', t: 'Hiragana' }, { c: 'ふ', r: 'fu', t: 'Hiragana' }, { c: 'へ', r: 'he', t: 'Hiragana' }, { c: 'ほ', r: 'ho', t: 'Hiragana' },
        { c: 'ま', r: 'ma', t: 'Hiragana' }, { c: 'み', r: 'mi', t: 'Hiragana' }, { c: 'む', r: 'mu', t: 'Hiragana' }, { c: 'め', r: 'me', t: 'Hiragana' }, { c: 'も', r: 'mo', t: 'Hiragana' },
        { c: 'ら', r: 'ra', t: 'Hiragana' }, { c: 'り', r: 'ri', t: 'Hiragana' }, { c: 'る', r: 'ru', t: 'Hiragana' }, { c: 'れ', r: 're', t: 'Hiragana' }, { c: 'ろ', r: 'ro', t: 'Hiragana' },
        { c: 'わ', r: 'wa', t: 'Hiragana' }, { c: 'を', r: 'wo', t: 'Hiragana' }, { c: 'ん', r: 'n', t: 'Hiragana' },
        { c: 'ア', r: 'a', t: 'Katakana' }, { c: 'イ', r: 'i', t: 'Katakana' }, { c: 'ウ', r: 'u', t: 'Katakana' }, { c: 'エ', r: 'e', t: 'Katakana' }, { c: 'オ', r: 'o', t: 'Katakana' },
        { c: 'カ', r: 'ka', t: 'Katakana' }, { c: 'キ', r: 'ki', t: 'Katakana' }, { c: 'ク', r: 'ku', t: 'Katakana' }, { c: 'ケ', r: 'ke', t: 'Katakana' }, { c: 'コ', r: 'ko', t: 'Katakana' },
        { c: 'サ', r: 'sa', t: 'Katakana' }, { c: 'シ', r: 'shi', t: 'Katakana' }, { c: 'ス', r: 'su', t: 'Katakana' }, { c: 'セ', r: 'se', t: 'Katakana' }, { c: 'ソ', r: 'so', t: 'Katakana' },
        { c: 'タ', r: 'ta', t: 'Katakana' }, { c: 'チ', r: 'chi', t: 'Katakana' }, { c: 'ツ', r: 'tsu', t: 'Katakana' }, { c: 'テ', r: 'te', t: 'Katakana' }, { c: 'ト', r: 'to', t: 'Katakana' },
        { c: 'ナ', r: 'na', t: 'Katakana' }, { c: 'ニ', r: 'ni', t: 'Katakana' }, { c: 'ヌ', r: 'nu', t: 'Katakana' }, { c: 'ネ', r: 'ne', t: 'Katakana' }, { c: 'ノ', r: 'no', t: 'Katakana' },
        { c: 'マ', r: 'ma', t: 'Katakana' }, { c: 'ミ', r: 'mi', t: 'Katakana' }, { c: 'ム', r: 'mu', t: 'Katakana' }, { c: 'メ', r: 'me', t: 'Katakana' }, { c: 'モ', r: 'mo', t: 'Katakana' },
        { c: 'ラ', r: 'ra', t: 'Katakana' }, { c: 'リ', r: 'ri', t: 'Katakana' }, { c: 'ル', r: 'ru', t: 'Katakana' }, { c: 'レ', r: 're', t: 'Katakana' }, { c: 'ロ', r: 'ro', t: 'Katakana' },
        { c: 'ワ', r: 'wa', t: 'Katakana' }, { c: 'ン', r: 'n', t: 'Katakana' }
    ];

    const PARTICLE_REGEX = /(は|が|を|に|で|へ|と|も|の|から|まで|より|や|か|よ|ね|Partikel|particle|助詞)/i;

    // Curated particle & grammar drill bank per JLPT level so adaptive drills always work offline & online
    const PARTICLE_BANK = {
        N5: [
            { id: 'p-n5-1', sentence: '私（　）学生です。', reading: 'わたし（　）がくせいです。', translation: 'Ich bin Student.', options: ['は', 'を', 'に', 'で'], correct: 'は', explanation: 'は markiert das Thema des Satzes ("Was mich betrifft...").' },
            { id: 'p-n5-2', sentence: '毎日 コーヒー（　）飲みます。', reading: 'まいにち コーヒー（　）のみます。', translation: 'Ich trinke jeden Tag Kaffee.', options: ['を', 'は', 'に', 'へ'], correct: 'を', explanation: 'を markiert das direkte Objekt einer Handlung (etwas trinken).' },
            { id: 'p-n5-3', sentence: '図書館（　）勉強します。', reading: 'としょかん（　）べんきょうします。', translation: 'Ich lerne in der Bibliothek.', options: ['で', 'に', 'へ', 'を'], correct: 'で', explanation: 'で bezeichnet den Ort, an dem eine aktive Handlung stattfindet.' },
            { id: 'p-n5-4', sentence: '明日 東京（　）行きます。', reading: 'あした とうきょう（　）いきます。', translation: 'Morgen fahre ich nach Tokio.', options: ['に', 'で', 'を', 'が'], correct: 'に', explanation: 'に (oder へ) gibt das Ziel einer Bewegung an.' },
            { id: 'p-n5-5', sentence: '机の上（　）本があります。', reading: 'つくえのうえ（　）ほんがあります。', translation: 'Auf dem Schreibtisch liegt ein Buch.', options: ['に', 'で', 'を', 'は'], correct: 'に', explanation: 'Bei あります/います (Existenz) steht für den Ort immer に.' },
            { id: 'p-n5-6', sentence: 'これは 私（　）かばんです。', reading: 'これは わたし（　）かばんです。', translation: 'Das ist meine Tasche.', options: ['の', 'を', 'に', 'と'], correct: 'の', explanation: 'の drückt Besitz oder Zugehörigkeit aus.' },
            { id: 'p-n5-7', sentence: '友達（　）映画を見ました。', reading: 'ともだち（　）えいがをみました。', translation: 'Ich habe mit einem Freund einen Film geschaut.', options: ['と', 'で', 'を', 'が'], correct: 'と', explanation: 'と bedeutet hier "zusammen mit" einer Person.' },
            { id: 'p-n5-8', sentence: 'バス（　）学校へ行きます。', reading: 'バス（　）がっこうへいきます。', translation: 'Ich fahre mit dem Bus zur Schule.', options: ['で', 'に', 'を', 'と'], correct: 'で', explanation: 'で markiert das Transportmittel oder Werkzeug.' },
            { id: 'p-n5-9', sentence: '七時（　）起きます。', reading: 'しちじ（　）おきます。', translation: 'Ich stehe um 7 Uhr auf.', options: ['に', 'で', 'を', 'は'], correct: 'に', explanation: 'Für konkrete Uhrzeiten/Zeitpunkte verwendet man に.' },
            { id: 'p-n5-10', sentence: '猫（　）好きです。', reading: 'ねこ（　）すきです。', translation: 'Ich mag Katzen.', options: ['が', 'を', 'で', 'へ'], correct: 'が', explanation: 'Bei 好きです (mögen) steht das Objekt mit が, nicht を!' }
        ],
        N4: [
            { id: 'p-n4-1', sentence: '日本語は 英語（　）難しいと思います。', reading: 'にほんごは えいご（　）むずかしいとおもいます。', translation: 'Ich denke, Japanisch ist schwieriger als Englisch.', options: ['より', 'まで', 'から', 'ほど'], correct: 'より', explanation: 'A は B より ... bedeutet "A ist ...er als B".' },
            { id: 'p-n4-2', sentence: '雨が 降っている（　）、出かけません。', reading: 'あめが ふっている（　）、でかけません。', translation: 'Da es regnet, gehe ich nicht hinaus.', options: ['ので', 'のに', 'より', 'まで'], correct: 'ので', explanation: 'ので drückt einen höflichen, objektiven Grund ("weil/da") aus.' },
            { id: 'p-n4-3', sentence: '約束した（　）、彼は来ませんでした。', reading: 'やくそくした（　）、かれはきませんでした。', translation: 'Obwohl wir es versprochen hatten, kam er nicht.', options: ['のに', 'ので', 'から', 'と'], correct: 'のに', explanation: 'のに drückt "obwohl / trotzdem" (oft mit Enttäuschung) aus.' },
            { id: 'p-n4-4', sentence: 'この道（　）まっすぐ 行ってください。', reading: 'このみち（　）まっすぐ いってください。', translation: 'Gehen Sie diese Straße geradeaus entlang.', options: ['を', 'に', 'で', 'が'], correct: 'を', explanation: 'Bei Bewegungsverben entlang eines Weges (歩く, 行く, 渡る) steht を.' },
            { id: 'p-n4-5', sentence: '電車（　）乗って 会社へ行きます。', reading: 'でんしゃ（　）のって かいしゃへいきます。', translation: 'Ich steige in den Zug und fahre zur Firma.', options: ['に', 'を', 'で', 'と'], correct: 'に', explanation: '乗る (einsteigen) verlangt den Partikel に.' },
            { id: 'p-n4-6', sentence: '日本の料理（　）中で 寿司が一番好きです。', reading: 'にほんのりょうり（　）なかで すしがいちばんすきです。', translation: 'Unter den japanischen Gerichten mag ich Sushi am liebsten.', options: ['の', 'で', 'に', 'を'], correct: 'の', explanation: '～の中で bedeutet "innerhalb von / unter (einer Gruppe)".' }
        ],
        N3: [
            { id: 'p-n3-1', sentence: '天気（　）よって、予定が変わります。', reading: 'てんき（　）よって、よていがかわります。', translation: 'Je nach Wetter ändert sich der Plan.', options: ['に', 'で', 'を', 'と'], correct: 'に', explanation: '～によって bedeutet "je nach / durch".' },
            { id: 'p-n3-2', sentence: '健康（　）ために、毎日走っています。', reading: 'けんこう（　）ために、まいにちはしっています。', translation: 'Für meine Gesundheit jogge ich jeden Tag.', options: ['の', 'に', 'を', 'で'], correct: 'の', explanation: 'Nach einem Nomen steht のために ("für / wegen").' },
            { id: 'p-n3-3', sentence: 'この問題（　）ついて 話し合いましょう。', reading: 'このもんだい（　）ついて はなしあいましょう。', translation: 'Lasst uns über dieses Problem sprechen.', options: ['に', 'を', 'で', 'が'], correct: 'に', explanation: '～について bedeutet "über / bezüglich".' },
            { id: 'p-n3-4', sentence: '努力した（　）かかわらず、不合格だった。', reading: 'どりょくした（　）かかわらず、ふごうかくだった。', translation: 'Trotz der Anstrengung habe ich nicht bestanden.', options: ['にも', 'のに', 'では', 'から'], correct: 'にも', explanation: '～にもかかわらず bedeutet "trotz / ungeachtet".' },
            { id: 'p-n3-5', sentence: '彼は 親切な（　）だけでなく、頭もいい。', reading: 'かれは しんせつな（　）だけでなく、あたまもいい。', translation: 'Er ist nicht nur freundlich, sondern auch klug.', options: ['こと', 'もの', 'の', 'だけ'], correct: 'だけ', explanation: 'Hier passt 親切なだけでなく — als reine Partikel-Struktur merkt man sich だけでなく (nicht nur ... sondern auch).' }
        ],
        N2: [
            { id: 'p-n2-1', sentence: '年齢（　）問わず、誰でも参加できます。', reading: 'ねんれい（　）とわず、だれでもさんかできます。', translation: 'Unabhängig vom Alter kann jeder teilnehmen.', options: ['を', 'に', 'で', 'が'], correct: 'を', explanation: '～を問わず ist eine feste N2-Wendung ("ungeachtet / unabhängig von").' },
            { id: 'p-n2-2', sentence: '今回の計画（　）際して、注意点があります。', reading: 'こんかいのけいかく（　）さいして、ちゅういてんがあります。', translation: 'Anlässlich dieses Plans gibt es wichtige Punkte.', options: ['に', 'を', 'で', 'と'], correct: 'に', explanation: '～に際して bedeutet "anlässlich / bei Gelegenheit von".' },
            { id: 'p-n2-3', sentence: '期待（　）反して、結果はいまいちだった。', reading: 'きたい（　）はんして、けっかはいまいちだった。', translation: 'Entgegen den Erwartungen war das Ergebnis mittelmäßig.', options: ['に', 'を', 'で', 'へ'], correct: 'に', explanation: '～に反して bedeutet "entgegen / im Widerspruch zu".' },
            { id: 'p-n2-4', sentence: '雨（　）伴い、風も強くなってきた。', reading: 'あめ（　）ともない、かぜもつよくなってきた。', translation: 'Begleitet vom Regen wurde auch der Wind stärker.', options: ['に', 'を', 'で', 'が'], correct: 'に', explanation: '～に伴い bedeutet "einhergehend mit / begleitet von".' }
        ],
        N1: [
            { id: 'p-n1-1', sentence: '彼の行動は 批判（　）値する。', reading: 'かれのこうどうは ひはん（　）あたいする。', translation: 'Sein Verhalten verdient Kritik.', options: ['に', 'を', 'で', 'と'], correct: 'に', explanation: '～に値する (N1) bedeutet "etwas verdienen / wert sein".' },
            { id: 'p-n1-2', sentence: '規則（　）則って 手続きを進めます。', reading: 'きそく（　）のっとって てつづきをすすめます。', translation: 'Wir führen das Verfahren gemäß den Regeln durch.', options: ['に', 'を', 'で', 'へ'], correct: 'に', explanation: '～に則って (に のっとって) bedeutet "gemäß / in Übereinstimmung mit".' },
            { id: 'p-n1-3', sentence: '長年の努力（　）経て、ついに完成した。', reading: 'ながねんのどりょく（　）へて、ついにかんせいした。', translation: 'Nach jahrelanger Mühe wurde es endlich fertiggestellt.', options: ['を', 'に', 'で', 'が'], correct: 'を', explanation: '～を経て bedeutet "nach Durchlaufen von / über (Zeit/Prozess)".' },
            { id: 'p-n1-4', sentence: '事態は 解決（　）至っていない。', reading: 'じたいは かいけつ（　）いたっていない。', translation: 'Die Situation hat noch zu keiner Lösung geführt.', options: ['に', 'を', 'で', 'と'], correct: 'に', explanation: '～に至る bedeutet "zu etwas führen / erreichen".' }
        ]
    };

    // Fix p-n3-5 to be a clean particle choice
    PARTICLE_BANK.N3[4] = {
        id: 'p-n3-5',
        sentence: '会議は 予定（　）通り 進んでいます。',
        reading: 'かいぎは よてい（　）どおり すすんでいます。',
        translation: 'Die Besprechung verläuft nach Plan.',
        options: ['の', 'に', 'で', 'を'],
        correct: 'の',
        explanation: 'Nomen + の通り (oder direkt Nomen + 通り) drückt "gemäß / wie" aus.'
    };

    // =========================================================================
    // DATA MODEL & PERSISTENCE
    // =========================================================================
    function createEmptyLevelBucket() {
        const topics = {};
        TOPIC_IDS.forEach(t => {
            topics[t] = { attempts: 0, correct: 0, wrong: 0, recent: [], lastPracticed: 0 };
        });
        return {
            topics,
            items: {}, // itemKey -> { id, topic, level, attempts, correct, wrong, streak, errorWeight, lastSeen, nextDue, task }
            examScores: [], // [{ scorePct, date }]
            sessionsCompleted: 0
        };
    }

    function createDefaultData() {
        const levels = {};
        LEVELS.forEach(lvl => { levels[lvl] = createEmptyLevelBucket(); });
        return {
            version: 1,
            updatedAt: Date.now(),
            levels
        };
    }

    let adaptiveData = null;

    function loadData() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.levels) {
                    LEVELS.forEach(lvl => {
                        if (!parsed.levels[lvl]) parsed.levels[lvl] = createEmptyLevelBucket();
                        if (!parsed.levels[lvl].topics) parsed.levels[lvl].topics = createEmptyLevelBucket().topics;
                        TOPIC_IDS.forEach(t => {
                            if (!parsed.levels[lvl].topics[t]) {
                                parsed.levels[lvl].topics[t] = { attempts: 0, correct: 0, wrong: 0, recent: [], lastPracticed: 0 };
                            }
                        });
                        if (!parsed.levels[lvl].items) parsed.levels[lvl].items = {};
                        if (!Array.isArray(parsed.levels[lvl].examScores)) parsed.levels[lvl].examScores = [];
                    });
                    adaptiveData = parsed;
                    return adaptiveData;
                }
            }
        } catch (e) {
            console.warn('[AdaptiveLearning] Failed to parse stored data:', e);
        }
        adaptiveData = createDefaultData();
        return adaptiveData;
    }

    function saveData() {
        if (!adaptiveData) loadData();
        adaptiveData.updatedAt = Date.now();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(adaptiveData));
        } catch (e) {
            console.warn('[AdaptiveLearning] Failed to save:', e);
        }
    }

    function getLevelBucket(level) {
        if (!adaptiveData) loadData();
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        if (!adaptiveData.levels[lvl]) adaptiveData.levels[lvl] = createEmptyLevelBucket();
        return adaptiveData.levels[lvl];
    }

    function getActiveLevel() {
        return (window.state && window.state.level && LEVELS.includes(window.state.level)) ? window.state.level : 'N5';
    }

    // =========================================================================
    // RECORDING ATTEMPTS & ADAPTIVE WEIGHTING
    // =========================================================================
    function recordAttempt(topic, level, itemInfo, isCorrect) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const safeTopic = TOPICS[topic] ? topic : 'vocab';
        const bucket = getLevelBucket(lvl);
        const now = Date.now();

        // 1. Update Topic Stats
        updateTopicStats(bucket.topics[safeTopic], isCorrect, now);

        // Auto-detect particle involvement in grammar/exam/reading/listening items
        const textBlob = [
            itemInfo && itemInfo.prompt,
            itemInfo && itemInfo.question,
            itemInfo && itemInfo.answer,
            itemInfo && itemInfo.explanation,
            itemInfo && itemInfo.tag
        ].filter(Boolean).join(' ');

        if (safeTopic !== 'particles' && (itemInfo && itemInfo.isParticle || (safeTopic === 'grammar' && PARTICLE_REGEX.test(textBlob)))) {
            updateTopicStats(bucket.topics.particles, isCorrect, now);
        }

        // 2. Update Item-Level Adaptive Memory (Mistake Repeat & Interval Scheduling)
        if (itemInfo && itemInfo.id) {
            const key = `${safeTopic}:${String(itemInfo.id).slice(0, 80)}`;
            const existing = bucket.items[key] || {
                id: String(itemInfo.id),
                topic: safeTopic,
                level: lvl,
                attempts: 0,
                correct: 0,
                wrong: 0,
                streak: 0,
                errorWeight: 0,
                lastSeen: 0,
                nextDue: 0,
                task: null
            };

            existing.attempts += 1;
            existing.lastSeen = now;

            if (isCorrect) {
                existing.correct += 1;
                existing.streak += 1;
                // Gradually reduce errorWeight on consecutive correct answers
                existing.errorWeight = Math.max(0, existing.errorWeight - (existing.streak >= 2 ? 1.5 : 0.8));
                // Adaptive interval: high-streak / high-accuracy items get much longer intervals
                const topicAcc = getTopicAccuracy(bucket.topics[safeTopic]);
                const accMultiplier = topicAcc !== null && topicAcc >= 85 ? 1.8 : (topicAcc !== null && topicAcc < 65 ? 0.6 : 1.0);
                const baseHours = Math.pow(2.4, Math.min(6, existing.streak));
                existing.nextDue = now + Math.round(baseHours * 3600 * 1000 * accMultiplier);
            } else {
                existing.wrong += 1;
                existing.streak = 0;
                // Faulty tasks get boosted errorWeight and become immediately due for repetition!
                existing.errorWeight = Math.min(10, (existing.errorWeight || 0) + 2.5);
                existing.nextDue = now + 2 * 60 * 1000; // Due again in 2 minutes (or immediately in Mistake Repeat)
            }

            if (itemInfo.task) {
                existing.task = itemInfo.task;
            } else if (!existing.task && itemInfo.prompt && itemInfo.answer) {
                existing.task = {
                    prompt: itemInfo.prompt,
                    subPrompt: itemInfo.subPrompt || '',
                    audio: itemInfo.audio || '',
                    options: itemInfo.options || null,
                    correct: itemInfo.answer,
                    explanation: itemInfo.explanation || ''
                };
            }

            bucket.items[key] = existing;

            // Keep item store compact (max 250 items per level, prioritizing errors & recent items)
            const keys = Object.keys(bucket.items);
            if (keys.length > 250) {
                keys.sort((a, b) => {
                    const ia = bucket.items[a];
                    const ib = bucket.items[b];
                    const scoreA = (ia.errorWeight * 100) - (ia.streak * 10) + (ia.lastSeen / 1e12);
                    const scoreB = (ib.errorWeight * 100) - (ib.streak * 10) + (ib.lastSeen / 1e12);
                    return scoreB - scoreA;
                });
                keys.slice(250).forEach(k => delete bucket.items[k]);
            }
        }

        saveData();
    }

    function updateTopicStats(tStat, isCorrect, now) {
        if (!tStat) return;
        tStat.attempts += 1;
        if (isCorrect) tStat.correct += 1;
        else tStat.wrong += 1;
        tStat.lastPracticed = now;
        if (!Array.isArray(tStat.recent)) tStat.recent = [];
        tStat.recent.push(isCorrect ? 1 : 0);
        if (tStat.recent.length > 20) tStat.recent.shift();
    }

    function recordExamScore(level, scorePct) {
        const bucket = getLevelBucket(level);
        bucket.examScores.push({ scorePct: Math.round(scorePct), date: Date.now() });
        if (bucket.examScores.length > 15) bucket.examScores.shift();
        saveData();
    }

    // =========================================================================
    // ANALYTICS: ACCURACY, WEAKNESS DETECTION, JLPT READINESS, DYNAMIC PATH
    // =========================================================================
    function getTopicAccuracy(tStat) {
        if (!tStat || !tStat.attempts) return null;
        // Blend overall accuracy (40%) with recent 20 attempts (60%) for responsive adaptation
        const overall = (tStat.correct / tStat.attempts) * 100;
        const rec = Array.isArray(tStat.recent) && tStat.recent.length > 0
            ? (tStat.recent.reduce((a, b) => a + b, 0) / tStat.recent.length) * 100
            : overall;
        return Math.round(overall * 0.4 + rec * 0.6);
    }

    function getMistakeItems(level) {
        const bucket = getLevelBucket(level);
        const list = [];
        Object.values(bucket.items || {}).forEach(item => {
            if (item.errorWeight > 0.4 || (item.wrong > 0 && item.streak < 2)) {
                list.push(item);
            }
        });
        // Also pull problem words from vocabData with mistakeCount > 0
        const vocab = (window.vocabData && window.vocabData[level]) || [];
        const existingIds = new Set(list.map(i => i.id));
        vocab.forEach(v => {
            if ((v.mistakeCount || 0) > 0 && !existingIds.has(v.kana)) {
                list.push({
                    id: v.kana,
                    topic: 'vocab',
                    level,
                    attempts: v.mistakeCount + (v.learned ? 1 : 0),
                    correct: v.learned ? 1 : 0,
                    wrong: v.mistakeCount,
                    streak: 0,
                    errorWeight: Math.min(10, v.mistakeCount * 2),
                    lastSeen: v.nextReview || Date.now(),
                    nextDue: v.nextReview || Date.now(),
                    task: buildVocabTask(v, vocab)
                });
            }
        });

        list.sort((a, b) => (b.errorWeight || 0) - (a.errorWeight || 0) || (b.wrong || 0) - (a.wrong || 0));
        return list;
    }

    function getTopicAnalysis(level) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const bucket = getLevelBucket(lvl);
        const mistakes = getMistakeItems(lvl);

        return TOPIC_IDS.map(id => {
            const meta = TOPICS[id];
            const tStat = bucket.topics[id] || { attempts: 0, correct: 0, wrong: 0, recent: [], lastPracticed: 0 };
            const accuracy = getTopicAccuracy(tStat);
            const openMistakes = mistakes.filter(m => m.topic === id).length;

            // Sampling weight: weak topics get 2.5x–3.0x, strong topics (>=85%) get 0.35x (seltener abfragen!)
            let status = 'untested';
            let statusLabel = 'Neu / Offen';
            let weight = 1.25;

            if (accuracy !== null && tStat.attempts >= 3) {
                if (accuracy < 65 || openMistakes >= 4) {
                    status = 'weak';
                    statusLabel = 'Schwäche';
                    weight = 2.8;
                } else if (accuracy < 83 || openMistakes >= 2) {
                    status = 'medium';
                    statusLabel = 'Ausbaufähig';
                    weight = 1.3;
                } else {
                    status = 'strong';
                    statusLabel = 'Stark (seltener)';
                    weight = 0.35;
                }
            } else if (openMistakes > 0) {
                status = 'weak';
                statusLabel = 'Fehler offen';
                weight = 2.4;
            }

            return {
                ...meta,
                attempts: tStat.attempts,
                correct: tStat.correct,
                wrong: tStat.wrong,
                accuracy,
                openMistakes,
                status,
                statusLabel,
                weight,
                lastPracticed: tStat.lastPracticed || 0
            };
        });
    }

    function detectWeaknesses(level) {
        const analysis = getTopicAnalysis(level);
        return analysis
            .filter(a => a.status === 'weak' || (a.accuracy !== null && a.accuracy < 75))
            .sort((a, b) => (a.accuracy ?? 50) - (b.accuracy ?? 50) || b.openMistakes - a.openMistakes);
    }

    function estimateJLPTReadiness(level) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const bucket = getLevelBucket(lvl);
        const analysis = getTopicAnalysis(lvl);
        const byTopic = {};
        analysis.forEach(a => { byTopic[a.id] = a; });

        // 1. Vocab coverage & SRS depth
        const vocabList = (window.vocabData && window.vocabData[lvl]) || [];
        const totalVocab = vocabList.length || 1;
        const learnedVocab = vocabList.filter(v => v.learned).length;
        const srsDeepVocab = vocabList.filter(v => (v.srsBox || 0) >= 3).length;
        const vocabCoverage = Math.min(100, Math.round(((learnedVocab * 0.65 + srsDeepVocab * 0.35) / Math.min(totalVocab, 350)) * 100));
        const vocabScore = byTopic.vocab.accuracy !== null
            ? Math.round(vocabCoverage * 0.6 + byTopic.vocab.accuracy * 0.4)
            : vocabCoverage;

        // 2. Kanji coverage & accuracy
        const kanjiList = (window.kanjiData && window.kanjiData[lvl]) || [];
        const totalKanji = kanjiList.length || 1;
        const learnedKanji = kanjiList.filter(k => k.learned).length;
        const kanjiCoverage = Math.min(100, Math.round((learnedKanji / totalKanji) * 100));
        const kanjiScore = byTopic.kanji.accuracy !== null
            ? Math.round(kanjiCoverage * 0.55 + byTopic.kanji.accuracy * 0.45)
            : kanjiCoverage;

        // 3. Grammar & Particles
        const grammarList = (window.grammarData && window.grammarData[lvl]) || [];
        const userStats = safeParse(localStorage.getItem('userStats'), {}) || {};
        const learnedGrammarArr = (userStats.learnedGrammar && userStats.learnedGrammar[lvl]) || [];
        const grammarCoverage = grammarList.length > 0
            ? Math.min(100, Math.round((learnedGrammarArr.length / grammarList.length) * 100))
            : 0;
        const pAcc = byTopic.particles.accuracy;
        const gAcc = byTopic.grammar.accuracy;
        const gpAcc = (pAcc !== null && gAcc !== null) ? Math.round((pAcc + gAcc) / 2) : (pAcc ?? gAcc);
        const grammarScore = gpAcc !== null
            ? Math.round(grammarCoverage * 0.45 + gpAcc * 0.55)
            : grammarCoverage;

        // 4. Reading
        const readAttempts = byTopic.reading.attempts;
        const readProgress = Math.min(100, readAttempts * 12);
        const readingScore = byTopic.reading.accuracy !== null
            ? Math.round(readProgress * 0.45 + byTopic.reading.accuracy * 0.55)
            : readProgress;

        // 5. Listening
        const listAttempts = byTopic.listening.attempts;
        const listProgress = Math.min(100, listAttempts * 10);
        const listeningScore = byTopic.listening.accuracy !== null
            ? Math.round(listProgress * 0.45 + byTopic.listening.accuracy * 0.55)
            : listProgress;

        // Weighted JLPT Readiness (official JLPT balances Language Knowledge, Reading, Listening)
        let overallPct = Math.round(
            vocabScore * 0.25 +
            kanjiScore * 0.20 +
            grammarScore * 0.20 +
            readingScore * 0.15 +
            listeningScore * 0.20
        );

        // Factor in mock exam performance if available
        if (bucket.examScores && bucket.examScores.length > 0) {
            const latestExam = bucket.examScores[bucket.examScores.length - 1].scorePct;
            overallPct = Math.round(overallPct * 0.75 + latestExam * 0.25);
        }

        overallPct = Math.max(0, Math.min(100, overallPct));
        const estimatedPoints = Math.round((overallPct / 100) * 180);
        const passThreshold = PASS_SCORES[lvl] || 90;
        const isReady = estimatedPoints >= passThreshold && overallPct >= 65;

        // Estimate remaining study days (assuming ~20 min/day)
        const remainingPct = Math.max(0, 75 - overallPct);
        const levelDifficultyFactor = { N5: 0.6, N4: 0.9, N3: 1.4, N2: 2.0, N1: 2.8 }[lvl] || 1;
        const estimatedDays = remainingPct === 0 ? 0 : Math.max(3, Math.round(remainingPct * levelDifficultyFactor));

        let verdict = 'Aufbauphase';
        if (overallPct >= 80) verdict = 'Prüfungsreif! ';
        else if (isReady) verdict = 'Bestehen wahrscheinlich ✓';
        else if (overallPct >= 45) verdict = 'Guter Fortschritt ';
        else if (overallPct >= 15) verdict = 'Grundlagen aktiv ';

        return {
            level: lvl,
            overallPct,
            estimatedPoints,
            passThreshold,
            isReady,
            estimatedDays,
            verdict,
            pillars: {
                vocab: vocabScore,
                kanji: kanjiScore,
                grammar: grammarScore,
                reading: readingScore,
                listening: listeningScore
            }
        };
    }

    function buildDynamicLearningPath(level) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const analysis = getTopicAnalysis(lvl);
        const weaknesses = detectWeaknesses(lvl);
        const mistakes = getMistakeItems(lvl);
        const readiness = estimateJLPTReadiness(lvl);
        const steps = [];

        // Step 1: Immediate Mistake Repeat if mistakes exist
        if (mistakes.length > 0) {
            const topTopics = Array.from(new Set(mistakes.slice(0, 5).map(m => TOPICS[m.topic]?.label || m.topic))).join(', ');
            steps.push({
                priority: 'URGENT',
                badge: 'Priorität 1 · Fehler-Fokus',
                title: `${mistakes.length} fehlerhafte Aufgaben wiederholen`,
                desc: `Fokus auf: ${topTopics}. Fehler werden automatisch häufiger eingestreut, bis sie sicher sitzen.`,
                actionLabel: 'Fehler-Repeat starten',
                actionFn: `window.AdaptiveLearning.startSession('mistakes')`,
                color: '#ef4444'
            });
        }

        // Step 2: Top Detected Weakness
        if (weaknesses.length > 0) {
            const w = weaknesses[0];
            steps.push({
                priority: 'HIGH',
                badge: `Schwäche erkannt · ${w.accuracy !== null ? w.accuracy + '% Treffer' : 'Übung nötig'}`,
                title: `Gezieltes ${w.label}-Training (${lvl})`,
                desc: `Dein adaptives Profil zeigt Verbesserungsbedarf bei ${w.label}. Ein kurzes 6-Aufgaben-Training stärkt diese Lücke gezielt.`,
                actionLabel: `${w.icon} ${w.label} trainieren`,
                actionFn: w.id === 'listening'
                    ? `switchTab('hoeren')`
                    : `window.AdaptiveLearning.startSession('topic', '${w.id}')`,
                color: w.color
            });
        }

        // Step 3: Listening check if low listening attempts
        const listenStat = analysis.find(a => a.id === 'listening');
        if (!listenStat || listenStat.attempts < 5) {
            steps.push({
                priority: 'MEDIUM',
                badge: 'Hörverständnis · JLPT Pflichtteil',
                title: `JLPT ${lvl} Listening-Übung absolvieren`,
                desc: 'Hörverständnis macht ein Drittel der JLPT-Prüfung aus. Trainiere Dialoge & Durchsagen mit Audio.',
                actionLabel: 'Hören öffnen',
                actionFn: `switchTab('hoeren')`,
                color: '#06b6d4'
            });
        }

        // Step 4: Adaptive Mix (auto-balances weak vs strong topics)
        const strongTopics = analysis.filter(a => a.status === 'strong').map(a => a.label);
        steps.push({
            priority: 'NORMAL',
            badge: 'Adaptiver Mix',
            title: `Intelligente ${lvl}-Lernrunde`,
            desc: strongTopics.length > 0
                ? `Starke Themen (${strongTopics.join(', ')}) werden seltener abgefragt, schwächere dafür öfter.`
                : 'Kombiniert Vokabeln, Kanji, Partikel, Lesen & Hören passend zu deinem Niveau.',
            actionLabel: 'Adaptiven Mix starten',
            actionFn: `window.AdaptiveLearning.startSession('adaptive')`,
            color: '#8b5cf6'
        });

        // Step 5: Exam Readiness Checkpoint
        if (readiness.overallPct >= 55) {
            steps.push({
                priority: 'MILESTONE',
                badge: `JLPT ${lvl} Check · ~${readiness.estimatedPoints}/180 Pkt`,
                title: `Probetest im JLPT Center starten`,
                desc: `Du bist bei ${readiness.overallPct}% Prüfungsreife. Ein Probetest kalibriert deine Schätzung noch genauer.`,
                actionLabel: 'Zum JLPT Center',
                actionFn: `switchTab('test-center')`,
                color: '#10b981'
            });
        } else {
            // Suggest lowest untested pillar
            const lowestPillar = [...analysis].sort((a, b) => a.attempts - b.attempts)[0];
            if (lowestPillar) {
                steps.push({
                    priority: 'GROWTH',
                    badge: 'Lernpfad-Erweiterung',
                    title: `${lowestPillar.label} weiter ausbauen`,
                    desc: `Erhöhe deine JLPT ${lvl} Prüfungsreife (aktuell ${readiness.overallPct}%) durch regelmäßige ${lowestPillar.label}-Übungen.`,
                    actionLabel: `${lowestPillar.icon} Zu ${lowestPillar.label}`,
                    actionFn: `switchTab('${lowestPillar.targetTab}')`,
                    color: lowestPillar.color
                });
            }
        }

        return steps.slice(0, 4);
    }

    // =========================================================================
    // TASK GENERATORS FOR ADAPTIVE SESSION RUNNER
    // =========================================================================
    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function stripRuby(html) {
        return String(html || '').replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '').trim();
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function buildVocabTask(word, pool) {
        const distractors = shuffle((pool || []).filter(w => w.de !== word.de))
            .slice(0, 3)
            .map(w => w.de);
        const options = shuffle([word.de, ...distractors]);
        return {
            id: word.kana,
            topic: 'vocab',
            prompt: word.kanji && word.kanji !== word.kana ? `${word.kanji} (${word.kana})` : word.kana,
            subPrompt: 'Was bedeutet diese Vokabel?',
            audio: word.kana,
            options: options.length >= 2 ? options : [word.de, 'Haus', 'Zeit', 'Lernen'],
            correct: word.de,
            explanation: `${word.kanji || word.kana} (${word.kana}) = ${word.de}`
        };
    }

    function generateTaskForTopic(topic, level, usedIds) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();

        if (topic === 'particles') {
            const bank = PARTICLE_BANK[lvl] || PARTICLE_BANK.N5;
            const candidates = bank.filter(q => !usedIds.has(q.id));
            const pick = (candidates.length ? candidates : bank)[Math.floor(Math.random() * (candidates.length || bank.length))];
            return {
                id: pick.id,
                topic: 'particles',
                isParticle: true,
                prompt: pick.sentence,
                subPrompt: `Wähle den passenden Partikel · "${pick.translation}"`,
                audio: pick.sentence.replace('（　）', pick.correct),
                options: shuffle(pick.options),
                correct: pick.correct,
                explanation: pick.explanation
            };
        }

        if (topic === 'kanji') {
            const pool = (window.kanjiData && window.kanjiData[lvl]) || [];
            if (pool.length >= 4) {
                const candidates = pool.filter(k => !usedIds.has(k.kanji));
                const pick = (candidates.length ? candidates : pool)[Math.floor(Math.random() * (candidates.length || pool.length))];
                const meaning = pick.meaning || pick.de || '';
                const distractors = shuffle(pool.filter(k => (k.meaning || k.de) !== meaning)).slice(0, 3).map(k => k.meaning || k.de);
                return {
                    id: pick.kanji,
                    topic: 'kanji',
                    prompt: pick.kanji,
                    subPrompt: `Welche Bedeutung hat dieses ${lvl}-Kanji?`,
                    audio: (pick.kun && pick.kun[0]) || (pick.on && pick.on[0]) || pick.kanji,
                    options: shuffle([meaning, ...distractors]),
                    correct: meaning,
                    explanation: `${pick.kanji}: ${meaning}${pick.on ? ' · Onyomi: ' + pick.on : ''}${pick.kun ? ' · Kunyomi: ' + pick.kun : ''}`
                };
            }
        }

        if (topic === 'grammar') {
            const gList = (window.grammarData && window.grammarData[lvl]) || [];
            const mcPool = [];
            gList.forEach((g, idx) => {
                if (g.summary && g.title) {
                    mcPool.push({
                        id: `gram-${lvl}-${idx}`,
                        title: g.title,
                        summary: g.summary,
                        example: g.explanation && g.explanation.sections && g.explanation.sections[0] && g.explanation.sections[0].examples && g.explanation.sections[0].examples[0]
                    });
                }
            });
            if (mcPool.length >= 4) {
                const candidates = mcPool.filter(g => !usedIds.has(g.id));
                const pick = (candidates.length ? candidates : mcPool)[Math.floor(Math.random() * (candidates.length || mcPool.length))];
                const distractors = shuffle(mcPool.filter(g => g.title !== pick.title)).slice(0, 3).map(g => g.title);
                const promptText = pick.example ? `${pick.example.jp}` : pick.summary;
                const subText = pick.example
                    ? `Welcher Grammatikpunkt gehört zu diesem Beispiel? ("${pick.example.de}")`
                    : 'Welcher Grammatikpunkt passt zu dieser Beschreibung?';
                return {
                    id: pick.id,
                    topic: 'grammar',
                    prompt: promptText,
                    subPrompt: subText,
                    audio: pick.example ? pick.example.jp : '',
                    options: shuffle([pick.title, ...distractors]),
                    correct: pick.title,
                    explanation: `${pick.title}: ${pick.summary}`
                };
            }
            return generateTaskForTopic('particles', lvl, usedIds);
        }

        if (topic === 'reading') {
            const rList = (window.readingData && window.readingData[lvl]) || (window.readingData && window.readingData.N5) || [];
            const sentences = [];
            rList.forEach((story, sIdx) => {
                (story.content || []).forEach((line, lIdx) => {
                    if (line.jp && line.de) {
                        sentences.push({ id: `read-${lvl}-${sIdx}-${lIdx}`, jp: line.jp, plain: stripRuby(line.jp), de: line.de, story: story.title });
                    }
                });
            });
            if (sentences.length >= 4) {
                const candidates = sentences.filter(s => !usedIds.has(s.id));
                const pick = (candidates.length ? candidates : sentences)[Math.floor(Math.random() * (candidates.length || sentences.length))];
                const distractors = shuffle(sentences.filter(s => s.de !== pick.de)).slice(0, 3).map(s => s.de);
                return {
                    id: pick.id,
                    topic: 'reading',
                    promptHtml: pick.jp,
                    prompt: pick.plain,
                    subPrompt: `Leseverständnis (${pick.story}) – Welche Übersetzung stimmt?`,
                    audio: pick.plain,
                    options: shuffle([pick.de, ...distractors]),
                    correct: pick.de,
                    explanation: `Richtige Übersetzung: "${pick.de}"`
                };
            }
        }

        if (topic === 'listening' && window.ListeningModule && typeof window.ListeningModule.getRandomListeningTask === 'function') {
            const lTask = window.ListeningModule.getRandomListeningTask(lvl, usedIds);
            if (lTask) return lTask;
        }

        if (topic === 'kana') {
            const candidates = KANA_ADAPTIVE_BANK.filter(k => !usedIds.has(`kana-${k.c}`));
            const pick = (candidates.length ? candidates : KANA_ADAPTIVE_BANK)[Math.floor(Math.random() * (candidates.length || KANA_ADAPTIVE_BANK.length))];
            const distractors = shuffle(KANA_ADAPTIVE_BANK.filter(k => k.r !== pick.r)).slice(0, 3).map(k => k.r);
            return {
                id: `kana-${pick.c}`,
                topic: 'kana',
                prompt: pick.c,
                subPrompt: `${pick.t} – Wie wird dieses Zeichen gelesen (Romaji)?`,
                audio: pick.c,
                options: shuffle([pick.r, ...distractors]),
                correct: pick.r,
                explanation: `${pick.c} (${pick.t}) wird als „${pick.r}“ gelesen.`
            };
        }

        if (topic === 'alltag') {
            const ev = window.everydayVocabData || {};
            const allEv = [];
            Object.entries(ev).forEach(([cat, arr]) => {
                (arr || []).forEach(item => {
                    if (item && item.kana && item.de) allEv.push({ ...item, cat });
                });
            });
            if (allEv.length >= 4) {
                const candidates = allEv.filter(v => !usedIds.has(`alltag-${v.kana}`));
                const pick = (candidates.length ? candidates : allEv)[Math.floor(Math.random() * (candidates.length || allEv.length))];
                const distractors = shuffle(allEv.filter(v => v.de !== pick.de)).slice(0, 3).map(v => v.de);
                return {
                    id: `alltag-${pick.kana}`,
                    topic: 'alltag',
                    prompt: pick.kanji && pick.kanji !== pick.kana ? `${pick.kanji} (${pick.kana})` : pick.kana,
                    subPrompt: `Alltag (${pick.cat}) – Was bedeutet dieser Ausdruck?`,
                    audio: pick.kana,
                    options: shuffle([pick.de, ...distractors]),
                    correct: pick.de,
                    explanation: `${pick.kanji || pick.kana} (${pick.kana}) = ${pick.de} (${pick.cat})`
                };
            }
        }

        // Default fallback: vocab
        const vPool = (window.vocabData && window.vocabData[lvl]) || [];
        if (vPool.length >= 4) {
            const candidates = vPool.filter(v => !usedIds.has(v.kana));
            const pick = (candidates.length ? candidates : vPool)[Math.floor(Math.random() * (candidates.length || vPool.length))];
            return buildVocabTask(pick, vPool);
        }

        // Ultimate fallback: particle bank
        return generateTaskForTopic('particles', lvl, usedIds);
    }

    function pickWeightedTopic(analysis) {
        const totalWeight = analysis.reduce((sum, a) => sum + a.weight, 0);
        let r = Math.random() * totalWeight;
        for (const a of analysis) {
            r -= a.weight;
            if (r <= 0) return a.id;
        }
        return analysis[0].id;
    }

    // =========================================================================
    // INTERACTIVE ADAPTIVE SESSION RUNNER
    // =========================================================================
    let activeSession = null;

    function startSession(mode, topicFilter) {
        const level = getActiveLevel();
        const analysis = getTopicAnalysis(level);
        const mistakes = getMistakeItems(level);
        const usedIds = new Set();
        const queue = [];
        const targetCount = mode === 'mistakes' ? Math.min(10, Math.max(4, mistakes.length)) : 8;

        if (mode === 'mistakes') {
            // Pull directly from mistake queue first
            mistakes.slice(0, targetCount).forEach(m => {
                if (m.task && m.task.options && m.task.correct) {
                    queue.push({
                        id: m.id,
                        topic: m.topic,
                        isMistakeRepeat: true,
                        ...m.task
                    });
                    usedIds.add(m.id);
                }
            });
            // If fewer mistakes than 4, top up from weakest topics
            while (queue.length < Math.min(6, targetCount)) {
                const t = pickWeightedTopic(analysis);
                const task = generateTaskForTopic(t, level, usedIds);
                if (task) {
                    usedIds.add(task.id);
                    queue.push(task);
                } else break;
            }
        } else if (mode === 'topic' && topicFilter && TOPICS[topicFilter]) {
            // First include any open mistakes from that topic!
            mistakes.filter(m => m.topic === topicFilter).slice(0, 3).forEach(m => {
                if (m.task && m.task.options && m.task.correct) {
                    queue.push({ id: m.id, topic: m.topic, isMistakeRepeat: true, ...m.task });
                    usedIds.add(m.id);
                }
            });
            while (queue.length < 6) {
                const task = generateTaskForTopic(topicFilter, level, usedIds);
                if (task) {
                    usedIds.add(task.id);
                    queue.push(task);
                } else break;
            }
        } else {
            // Adaptive Mix: up to 50% overdue mistakes, rest weighted heavily toward weak topics & rarely from strong topics
            const mistakeSlots = Math.min(4, mistakes.length);
            mistakes.slice(0, mistakeSlots).forEach(m => {
                if (m.task && m.task.options && m.task.correct) {
                    queue.push({ id: m.id, topic: m.topic, isMistakeRepeat: true, ...m.task });
                    usedIds.add(m.id);
                }
            });
            while (queue.length < targetCount) {
                const t = pickWeightedTopic(analysis);
                const task = generateTaskForTopic(t, level, usedIds);
                if (task) {
                    usedIds.add(task.id);
                    queue.push(task);
                } else break;
            }
        }

        if (queue.length === 0) {
            alert('Keine Aufgaben für dieses Level gefunden.');
            return;
        }

        activeSession = {
            mode,
            topicFilter: topicFilter || null,
            level,
            queue,
            index: 0,
            correct: 0,
            wrong: 0,
            answered: false,
            title: mode === 'mistakes'
                ? `Fehler-Repeat (${level})`
                : (mode === 'topic' && TOPICS[topicFilter]
                    ? `${TOPICS[topicFilter].icon} ${TOPICS[topicFilter].label}-Training (${level})`
                    : `Adaptiver Mix (${level})`)
        };

        openSessionModal();
        renderSessionQuestion();
    }

    function openSessionModal() {
        let modal = document.getElementById('adaptive-session-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'adaptive-session-modal';
            modal.className = 'theme-modal-backdrop';
            modal.innerHTML = `<div class="adaptive-modal-box" id="adaptive-session-body"></div>`;
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');
    }

    function closeSessionModal() {
        const modal = document.getElementById('adaptive-session-modal');
        if (modal) modal.classList.add('hidden');
        if (window.ListeningAudio) window.ListeningAudio.stop();
        activeSession = null;
        renderLernHub();
        const activeTabId = document.querySelector('.tab.active')?.id.replace('tab-', '');
        if (activeTabId) renderCategoryBanner(activeTabId);
    }

    function renderSessionQuestion() {
        const box = document.getElementById('adaptive-session-body');
        if (!box || !activeSession) return;

        if (activeSession.index >= activeSession.queue.length) {
            renderSessionSummary(box);
            return;
        }

        const q = activeSession.queue[activeSession.index];
        const topicMeta = TOPICS[q.topic] || TOPICS.vocab;
        const pct = Math.round((activeSession.index / activeSession.queue.length) * 100);
        const isListeningTask = q.topic === 'listening';

        box.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:14px;">
                <div style="font-weight:800; font-size:15px; color:var(--primary-dark);">${escapeHtml(activeSession.title)}</div>
                <button onclick="window.AdaptiveLearning.closeSession()" style="background:none; border:none; font-size:22px; cursor:pointer; color:var(--text-light);">&times;</button>
            </div>
            <div class="duo-progress-track" style="height:10px; margin-bottom:14px;">
                <div class="duo-progress-bar" style="width:${pct}%;"></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:6px;">
                <span class="adaptive-pill" style="background:${topicMeta.color}18; color:${topicMeta.color}; border:1px solid ${topicMeta.color}40;">
                    ${topicMeta.icon} ${topicMeta.label}
                </span>
                ${q.isMistakeRepeat ? `<span class="adaptive-pill" style="background:#ef444418; color:#ef4444; border:1px solid #ef444440;">Fehler-Wiederholung</span>` : ''}
                <span style="font-size:12px; color:var(--text-light); font-weight:700;">Aufgabe ${activeSession.index + 1} / ${activeSession.queue.length}</span>
            </div>

            <div class="adaptive-q-card">
                <div style="font-size:13px; color:var(--text-light); font-weight:600; margin-bottom:10px;">${escapeHtml(q.subPrompt || '')}</div>
                ${isListeningTask ? `
                    <div style="margin:10px 0;">
                        <div style="font-size:15.5px; font-weight:800; color:var(--primary-dark); margin-bottom:10px;">${escapeHtml(q.prompt || '')}</div>
                        ${q.audioUrl ? `
                            <div style="margin-bottom:10px;">
                                <audio id="adaptive-jt4y-audio" class="jt4y-audio-el" controls preload="none" referrerpolicy="no-referrer"
                                       src="${escapeHtml(q.audioUrl)}"
                                       style="width:100%; max-width:420px; height:40px; border-radius:10px;">
                                </audio>
                                <div style="display:flex; justify-content:center; gap:6px; margin-top:8px; flex-wrap:wrap;">
                                    <button class="btn-stroke-ctl" onclick="window.AdaptiveLearning.playCurrentAudio(0.75)">0.75x</button>
                                    <button class="btn-stroke-ctl" onclick="window.AdaptiveLearning.playCurrentAudio(1.0)">1.0x</button>
                                    <button class="btn-stroke-ctl" onclick="window.AdaptiveLearning.playCurrentAudio(1.15)">1.15x</button>
                                    ${q.transcriptPdf ? `<a href="${escapeHtml(q.transcriptPdf)}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none;">PDF</a>` : ''}
                                </div>
                            </div>
                        ` : `
                            <button class="duo-audio-btn" style="width:68px; height:68px; font-size:15px; font-weight:800; margin-bottom:10px;" onclick="window.AdaptiveLearning.playCurrentAudio(1.0)">Play</button>
                        `}
                        ${q.imageUrl ? `
                            <div style="background:#ffffff; border:1px solid var(--border-color); border-radius:12px; padding:8px; margin:10px auto; text-align:center;">
                                <img src="${escapeHtml(q.imageUrl)}" alt="Listening Aufgabe" referrerpolicy="no-referrer"
                                     style="max-width:100%; max-height:240px; height:auto; border-radius:6px;" />
                            </div>
                        ` : ''}
                        <div id="adaptive-audio-status" style="font-size:11.5px; color:var(--text-light);">Audio: JapaneseTest4You</div>
                    </div>
                ` : `
                    <div style="font-size:${(q.prompt || '').length <= 3 ? '46px' : '22px'}; font-weight:800; color:var(--primary-dark); line-height:1.45; margin:8px 0;">
                        ${q.promptHtml || escapeHtml(q.prompt || '')}
                    </div>
                    ${q.audio ? `<button class="btn-stroke-ctl" style="margin-top:6px;" onclick="window.AdaptiveLearning.playCurrentAudio(1.0)">Anhören</button>` : ''}
                `}
            </div>

            <div class="adaptive-options-grid" id="adaptive-options">
                ${(q.options || []).map((opt, i) => `
                    <button class="adaptive-opt-btn" onclick="window.AdaptiveLearning.answer(${i})">${opt.length <= 2 && isListeningTask ? `Antwort ${escapeHtml(opt)}` : escapeHtml(opt)}</button>
                `).join('')}
            </div>

            <div id="adaptive-feedback" class="hidden" style="margin-top:14px; padding:12px 14px; border-radius:12px; font-size:13.5px; line-height:1.5;"></div>
            <div id="adaptive-next-wrap" class="hidden" style="margin-top:12px; text-align:right;">
                <button class="btn-main" style="margin:0; padding:12px 24px;" onclick="window.AdaptiveLearning.nextQuestion()">Weiter →</button>
            </div>
        `;

        if (isListeningTask && q.audio && !q.audioUrl) {
            setTimeout(() => playCurrentAudio(1.0), 250);
        }
    }

    function playCurrentAudio(rate) {
        if (!activeSession) return;
        const q = activeSession.queue[activeSession.index];
        if (!q) return;
        const statusEl = document.getElementById('adaptive-audio-status');
        if (q.audioUrl && window.ListeningAudio && typeof window.ListeningAudio.playAudioElement === 'function') {
            window.ListeningAudio.playAudioElement('adaptive-jt4y-audio', rate || 1.0, statusEl);
            return;
        }
        if (!q.audio) return;
        if (window.ListeningAudio) {
            window.ListeningAudio.speak(q.audio, { rate: rate || 1.0, statusEl });
        } else if (typeof window.speak === 'function') {
            window.speak(q.audio);
        }
    }

    function answerSessionQuestion(optIdx) {
        if (!activeSession || activeSession.answered) return;
        activeSession.answered = true;

        const q = activeSession.queue[activeSession.index];
        const chosen = (q.options || [])[optIdx];
        const isCorrect = chosen === q.correct;

        const buttons = document.querySelectorAll('#adaptive-options .adaptive-opt-btn');
        buttons.forEach((btn, idx) => {
            btn.disabled = true;
            if ((q.options || [])[idx] === q.correct) btn.classList.add('correct');
            else if (idx === optIdx && !isCorrect) btn.classList.add('wrong');
        });

        if (isCorrect) {
            activeSession.correct++;
            if (typeof window.playSound === 'function') window.playSound('correct');
            if (typeof window.addXP === 'function') window.addXP(12);
            if (typeof window.incrementDailyProgress === 'function') window.incrementDailyProgress();
        } else {
            activeSession.wrong++;
            if (typeof window.playSound === 'function') window.playSound('wrong');
            if (typeof window.addXP === 'function') window.addXP(3);
            // Re-insert faulty task later in the same session for immediate reinforcement!
            if (!q._retriedInSession) {
                activeSession.queue.push({ ...q, _retriedInSession: true, isMistakeRepeat: true });
            }
        }

        // Record into Adaptive Learning Engine
        recordAttempt(q.topic, activeSession.level, {
            id: q.id,
            prompt: q.prompt,
            subPrompt: q.subPrompt,
            audio: q.audio,
            audioUrl: q.audioUrl,
            imageUrl: q.imageUrl,
            options: q.options,
            answer: q.correct,
            explanation: q.explanation,
            isParticle: q.isParticle,
            task: {
                prompt: q.prompt,
                promptHtml: q.promptHtml || '',
                subPrompt: q.subPrompt || '',
                audio: q.audio || '',
                audioUrl: q.audioUrl || '',
                imageUrl: q.imageUrl || '',
                transcriptPdf: q.transcriptPdf || '',
                sourceUrl: q.sourceUrl || '',
                options: q.options,
                correct: q.correct,
                explanation: q.explanation || ''
            }
        }, isCorrect);

        const fb = document.getElementById('adaptive-feedback');
        if (fb) {
            fb.classList.remove('hidden');
            fb.style.background = isCorrect ? '#dcfce7' : '#fee2e2';
            fb.style.color = isCorrect ? '#166534' : '#991b1b';
            fb.style.border = `1px solid ${isCorrect ? '#86efac' : '#fca5a5'}`;
            fb.innerHTML = `
                <div style="font-weight:800; margin-bottom:4px;">${isCorrect ? '✓ Richtig!' : '✕ Nicht ganz – wird später erneut abgefragt!'}</div>
                ${!isCorrect ? `<div>Richtige Antwort: <b>${escapeHtml(q.correct)}</b></div>` : ''}
                ${q.explanation ? `<div style="margin-top:4px; opacity:0.92;">${escapeHtml(q.explanation)}</div>` : ''}
                ${q.transcript ? `<div style="margin-top:6px; padding-top:6px; border-top:1px solid rgba(0,0,0,0.1); font-size:12.5px;"><b>Transkript:</b> ${escapeHtml(q.transcript)}</div>` : ''}
            `;
        }
        const nextWrap = document.getElementById('adaptive-next-wrap');
        if (nextWrap) nextWrap.classList.remove('hidden');
    }

    function nextSessionQuestion() {
        if (!activeSession) return;
        activeSession.index++;
        activeSession.answered = false;
        renderSessionQuestion();
    }

    function renderSessionSummary(box) {
        const bucket = getLevelBucket(activeSession.level);
        bucket.sessionsCompleted = (bucket.sessionsCompleted || 0) + 1;
        saveData();

        const total = activeSession.correct + activeSession.wrong;
        const pct = total > 0 ? Math.round((activeSession.correct / total) * 100) : 100;
        const readiness = estimateJLPTReadiness(activeSession.level);

        box.innerHTML = `
            <div style="text-align:center; padding:10px 6px;">
                
                <h2 style="color:var(--primary-dark); margin-bottom:6px;">Adaptive Runde abgeschlossen!</h2>
                <p style="color:var(--text-light); font-size:13.5px; margin-bottom:18px;">
                    Dein Lernprofil für <b>JLPT ${activeSession.level}</b> wurde aktualisiert und synchronisiert.
                </p>
                <div class="duo-stat-grid" style="margin:14px 0;">
                    <div class="duo-stat-card">
                        <div class="duo-stat-num" style="color:#10b981;">${pct}%</div>
                        <div class="duo-stat-lbl">Trefferquote (${activeSession.correct}/${total})</div>
                    </div>
                    <div class="duo-stat-card">
                        <div class="duo-stat-num" style="color:var(--accent-pink);">${readiness.overallPct}%</div>
                        <div class="duo-stat-lbl">JLPT ${activeSession.level} Reife (~${readiness.estimatedPoints}/180)</div>
                    </div>
                </div>
                <div style="display:flex; gap:10px; justify-content:center; margin-top:18px; flex-wrap:wrap;">
                    <button class="btn-main" style="margin:0; flex:1; min-width:160px;" onclick="window.AdaptiveLearning.closeSession()">Zurück zum Lern-Hub</button>
                    <button class="btn-stroke-ctl" style="padding:12px 18px; border-radius:14px;" onclick="window.AdaptiveLearning.startSession('${activeSession.mode}', ${activeSession.topicFilter ? `'${activeSession.topicFilter}'` : 'null'})">Noch eine Runde </button>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // LERN-HUB STARTPAGE RENDERER (#view-lernhub)
    // =========================================================================
    function renderLernHub() {
        const container = document.getElementById('lernhub-content');
        if (!container) return;

        const level = getActiveLevel();
        const analysis = getTopicAnalysis(level);
        const weaknesses = detectWeaknesses(level);
        const mistakes = getMistakeItems(level);
        const readiness = estimateJLPTReadiness(level);
        const dynamicPath = buildDynamicLearningPath(level);

        const session = window.DucklingAuth && window.DucklingAuth.getSession ? window.DucklingAuth.getSession() : null;
        const userName = session && session.user && session.user.name ? session.user.name.split(' ')[0] : '';
        const xp = parseInt(localStorage.getItem('userXP') || '0', 10);
        const playerLvl = Math.floor(xp / 100) + 1;
        const streak = typeof window.getEffectiveStreak === 'function'
            ? window.getEffectiveStreak()
            : parseInt(localStorage.getItem('streakCount') || '0', 10);
        const today = typeof window.getLocalDateStr === 'function'
            ? window.getLocalDateStr()
            : new Date().toISOString().slice(0, 10);
        const dailyCount = localStorage.getItem('dailyGoalDate') === today ? parseInt(localStorage.getItem('dailyGoalCount') || '0', 10) : 0;

        // Level overview readiness strip for N5-N1
        const allLevelReadiness = LEVELS.map(l => estimateJLPTReadiness(l));

        const vocabList = (window.vocabData && window.vocabData[level]) || [];
        const learnedVocab = vocabList.filter(v => v.learned).length;
        const kanjiList = (window.kanjiData && window.kanjiData[level]) || [];
        const learnedKanji = kanjiList.filter(k => k.learned).length;
        const grammarList = (window.grammarData && window.grammarData[level]) || [];
        const readingList = (window.readingData && window.readingData[level]) || [];
        const listeningCount = window.ListeningModule && window.ListeningModule.getLevelExerciseCount
            ? window.ListeningModule.getLevelExerciseCount(level) : 0;

        const topWeakness = weaknesses[0] || null;

        container.innerHTML = `
            <!-- 1. PERSONALIZED ACCOUNT & DAILY GOAL HERO -->
            <div class="daily-goal-banner" style="margin-bottom:22px;">
                <div class="daily-goal-top" style="flex-wrap:wrap; gap:10px;">
                    <div>
                        <div style="font-size:20px; font-weight:800;">
                            ${userName ? `Willkommen zurück, ${escapeHtml(userName)}! ` : 'Dein Adaptiver Lern-Hub '}
                        </div>
                        <div style="font-size:12.5px; opacity:0.9; margin-top:3px;">
                            Level ${playerLvl} · ${xp} XP · Tagesziel: <b>${dailyCount} / 20</b> Aufgaben
                            ${session ? ' · Duckling Sync aktiv' : ''}
                        </div>
                    </div>
                    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                        <span class="xp-badge">Streak: ${streak} ${streak === 1 ? 'Tag' : 'Tage'}</span>
                        ${!session ? `<button class="xp-badge" style="border:1px solid rgba(255,255,255,0.5); cursor:pointer; color:#fff;" onclick="window.DucklingAuth && DucklingAuth.toggleModal(true)">Account verbinden</button>` : ''}
                    </div>
                </div>
                <div class="daily-goal-bar" style="margin-top:12px;">
                    <div class="daily-goal-fill" style="width:${Math.min(100, (dailyCount / 20) * 100)}%;"></div>
                </div>
            </div>

            <!-- 2. JLPT Nx EXAM READINESS ESTIMATOR -->
            <div class="hub-card" style="margin-bottom:22px;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                    <div>
                        <div class="hub-eyebrow">JLPT ${level} PRÜFUNGSNIVEAU-SCHÄTZUNG</div>
                        <h2 style="font-size:22px; color:var(--primary-dark); margin:4px 0;">
                            ${readiness.overallPct}% Prüfungsreife · <span style="color:var(--accent-pink);">${readiness.verdict}</span>
                        </h2>
                        <div style="font-size:13px; color:var(--text-light);">
                            Geschätzte Punktzahl: <b>~${readiness.estimatedPoints} / 180 Punkte</b> (Bestehensgrenze ${level}: ${readiness.passThreshold} Pkt.)
                            ${readiness.estimatedDays > 0 ? ` · ca. <b>${readiness.estimatedDays} Lerntage</b> bis prüfungsreif` : ' · Du bist bereit für den Probetest!'}
                        </div>
                    </div>
                    <button class="btn-stroke-ctl active" onclick="switchTab('test-center')" style="padding:10px 16px;">Probetest</button>
                </div>

                <div class="progress-bar" style="height:12px; margin:14px 0 12px 0; border-radius:999px;">
                    <div class="progress-fill" style="width:${readiness.overallPct}%; background:linear-gradient(90deg, var(--accent-pink), #8b5cf6); border-radius:999px;"></div>
                </div>

                <!-- 5 Pillars Breakdown -->
                <div class="hub-pillars-grid">
                    ${[
                        { label: 'Vokabeln', val: readiness.pillars.vocab },
                        { label: '漢 Kanji', val: readiness.pillars.kanji },
                        { label: 'Grammatik/Partikel', val: readiness.pillars.grammar },
                        { label: 'Lesen', val: readiness.pillars.reading },
                        { label: 'Hören', val: readiness.pillars.listening }
                    ].map(p => `
                        <div class="hub-pillar-chip">
                            <div style="display:flex; justify-content:space-between; font-size:11.5px; font-weight:700; margin-bottom:4px;">
                                <span>${p.label}</span>
                                <span>${p.val}%</span>
                            </div>
                            <div style="height:6px; background:var(--border-color); border-radius:4px; overflow:hidden;">
                                <div style="height:100%; width:${p.val}%; background:var(--primary-dark); border-radius:4px;"></div>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <!-- N5-N1 Level Switcher Strip -->
                <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;">
                    ${allLevelReadiness.map(r => `
                        <button class="hub-lvl-pill ${r.level === level ? 'active' : ''}" onclick="selectLevel('${r.level}', true)">
                            <b>${r.level}</b> <span>${r.overallPct}%</span>
                        </button>
                    `).join('')}
                </div>
            </div>

            <!-- 3. ADAPTIVE QUICK ACTIONS (FEHLER-REPEAT, MIX, SCHWÄCHE, HÖREN) -->
            <div class="section-label" style="margin-top:8px;">Adaptives Schnell-Training (${level})</div>
            <div class="hub-action-grid">
                <div class="hub-action-card accent-red" onclick="window.AdaptiveLearning.startSession('mistakes')">
                    <div class="hub-action-top">
                        <span>Fehler wiederholen</span>
                        <span class="smart-count-pill" style="background:#ef4444;">${mistakes.length}</span>
                    </div>
                    <p>Fehlerhafte Aufgaben aus allen Themen gezielt öfter wiederholen, bis sie sitzen.</p>
                </div>

                <div class="hub-action-card accent-purple" onclick="window.AdaptiveLearning.startSession('adaptive')">
                    <div class="hub-action-top">
                        <span>Adaptiver Mix</span>
                        <span class="smart-count-pill" style="background:#8b5cf6;">Auto</span>
                    </div>
                    <p>Schwache Themen häufiger, starke Themen mit hoher Trefferquote seltener abfragen.</p>
                </div>

                <div class="hub-action-card accent-cyan" onclick="switchTab('hoeren')">
                    <div class="hub-action-top">
                        <span>Listening (${level})</span>
                        <span class="smart-count-pill" style="background:#06b6d4;">${listeningCount}+</span>
                    </div>
                    <p>Hörverständnis-Dialoge, Durchsagen & Audio-Drills für jedes JLPT-Level.</p>
                </div>

                <div class="hub-action-card accent-amber" onclick="${topWeakness ? `window.AdaptiveLearning.startSession('topic', '${topWeakness.id}')` : `window.AdaptiveLearning.startSession('topic', 'particles')`}">
                    <div class="hub-action-top">
                        <span>${topWeakness ? `Schwäche: ${topWeakness.label}` : 'Partikel-Drill'}</span>
                        <span class="smart-count-pill" style="background:#f59e0b;">${topWeakness && topWeakness.accuracy !== null ? topWeakness.accuracy + '%' : 'Fokus'}</span>
                    </div>
                    <p>${topWeakness ? `Automatisch erkannte Schwäche in ${topWeakness.label} direkt gezielt trainieren.` : 'Trainiere japanische Partikel (は, が, を, に, で...) im Satzkontext.'}</p>
                </div>
            </div>

            <!-- 4. SCHWÄCHEN-RADAR & TREFFERQUOTEN -->
            <div class="section-label">Automatische Schwächen-Erkennung & Themen-Gewichtung</div>
            <div class="hub-card">
                <div style="font-size:12.5px; color:var(--text-light); margin-bottom:14px;">
                    Themen mit niedriger Trefferquote werden automatisch als <b>Schwäche</b> markiert und häufiger trainiert. Themen ab <b>83%</b> werden seltener abgefragt.
                </div>
                <div class="hub-weakness-grid">
                    ${analysis.map(a => {
                        const accText = a.accuracy !== null ? `${a.accuracy}%` : '–';
                        const barWidth = a.accuracy !== null ? a.accuracy : 0;
                        const statusBg = a.status === 'weak' ? '#fee2e2' : (a.status === 'strong' ? '#dcfce7' : (a.status === 'medium' ? '#fef3c7' : 'var(--subtle-bg)'));
                        const statusCol = a.status === 'weak' ? '#b91c1c' : (a.status === 'strong' ? '#166534' : (a.status === 'medium' ? '#92400e' : 'var(--text-light)'));
                        return `
                            <div class="hub-weakness-row">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                                    <div style="font-weight:700; font-size:14px; color:var(--primary-dark);">
                                        ${a.icon} ${a.label}
                                        <span style="font-size:11.5px; font-weight:600; color:var(--text-light); margin-left:4px;">(${a.attempts}×)</span>
                                    </div>
                                    <div style="display:flex; align-items:center; gap:6px;">
                                        <span class="adaptive-pill" style="background:${statusBg}; color:${statusCol};">${a.statusLabel} · ${accText}</span>
                                        <button class="btn-stroke-ctl" style="padding:4px 10px; font-size:11.5px;" onclick="${a.id === 'listening' ? `switchTab('hoeren')` : `window.AdaptiveLearning.startSession('topic', '${a.id}')`}">Üben</button>
                                    </div>
                                </div>
                                <div style="height:7px; background:var(--subtle-bg); border-radius:4px; overflow:hidden; border:1px solid var(--border-color);">
                                    <div style="height:100%; width:${barWidth}%; background:${a.status === 'weak' ? '#ef4444' : (a.status === 'strong' ? '#10b981' : a.color)}; transition:width 0.4s;"></div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- 5. DYNAMISCHER LERNPFAD -->
            <div class="section-label">Dynamisch angepasster Lernpfad (${level})</div>
            <div class="hub-path-list">
                ${dynamicPath.map((step, idx) => `
                    <div class="hub-path-card" style="border-left:4px solid ${step.color};">
                        <div style="flex:1;">
                            <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.6px; color:${step.color}; margin-bottom:3px;">
                                Schritt ${idx + 1} · ${escapeHtml(step.badge)}
                            </div>
                            <div style="font-size:15px; font-weight:800; color:var(--primary-dark); margin-bottom:3px;">${escapeHtml(step.title)}</div>
                            <div style="font-size:12.5px; color:var(--text-light); line-height:1.45;">${escapeHtml(step.desc)}</div>
                        </div>
                        <button class="btn-stroke-ctl active" style="background:${step.color}; border-color:${step.color}; white-space:nowrap;" onclick="${step.actionFn}">${step.actionLabel}</button>
                    </div>
                `).join('')}
            </div>

            <!-- 6. LISTENING QUICK-WIDGET DIREKT IM LERN-HUB -->
            <div class="section-label">Hörverständnis-Schnellübung (${level})</div>
            <div class="hub-card" id="lernhub-listening-widget"></div>

            <!-- 7. ALLE THEMEN IM ÜBERBLICK -->
            <div class="section-label">Alle Themen im Überblick (${level})</div>
            <div class="hub-topics-grid">
                <div class="hub-topic-tile" onclick="switchTab('lernen')">
                    <div class="hub-topic-icon">V</div>
                    <div class="hub-topic-title">Vokabeln</div>
                    <div class="hub-topic-meta">${learnedVocab} / ${vocabList.length} gelernt</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('kanji')">
                    <div class="hub-topic-icon">漢</div>
                    <div class="hub-topic-title">Kanji</div>
                    <div class="hub-topic-meta">${learnedKanji} / ${kanjiList.length} gelernt</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('grammatik')">
                    <div class="hub-topic-icon">G</div>
                    <div class="hub-topic-title">Grammatik</div>
                    <div class="hub-topic-meta">${grammarList.length} Lektionen</div>
                </div>
                <div class="hub-topic-tile" onclick="window.AdaptiveLearning.startSession('topic', 'particles')">
                    <div class="hub-topic-icon">P</div>
                    <div class="hub-topic-title">Partikel</div>
                    <div class="hub-topic-meta">Adaptiver Drill</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('lesen')">
                    <div class="hub-topic-icon">L</div>
                    <div class="hub-topic-title">Lesen</div>
                    <div class="hub-topic-meta">${readingList.length} Lesetexte</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('hoeren')">
                    <div class="hub-topic-icon">H</div>
                    <div class="hub-topic-title">Hören</div>
                    <div class="hub-topic-meta">${listeningCount}+ Audio-Übungen</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('kana')">
                    <div class="hub-topic-icon">あア</div>
                    <div class="hub-topic-title">Kana</div>
                    <div class="hub-topic-meta">Hiragana & Katakana</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('alltag')">
                    <div class="hub-topic-icon">A</div>
                    <div class="hub-topic-title">Alltag</div>
                    <div class="hub-topic-meta">Reale Situationen</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('pfad')">
                    <div class="hub-topic-icon">PF</div>
                    <div class="hub-topic-title">Lernpfad</div>
                    <div class="hub-topic-meta">Strukturierte Units</div>
                </div>
                <div class="hub-topic-tile" onclick="switchTab('test-center')">
                    <div class="hub-topic-icon">JLPT</div>
                    <div class="hub-topic-title">JLPT Center</div>
                    <div class="hub-topic-meta">Probetests (${level})</div>
                </div>
            </div>

            <!-- 8. CREDITS FOOTER -->
            <div class="hub-card" style="margin-top:22px; padding:14px 18px; background:var(--subtle-bg); font-size:12px; color:var(--text-light); line-height:1.55;">
                <b style="color:var(--primary-dark);">Credits:</b>
                JLPT-Hörverständnis-Audios (N5–N1), Illustrationen &amp; Transkript-PDFs stammen von
                <a href="https://japanesetest4you.com/" target="_blank" rel="noopener noreferrer" style="color:var(--accent-pink); font-weight:700; text-decoration:underline;">JapaneseTest4You (japanesetest4you.com)</a>.
            </div>
        `;

        // Render embedded listening widget inside Lern-Hub
        if (window.ListeningModule && typeof window.ListeningModule.renderMiniWidget === 'function') {
            window.ListeningModule.renderMiniWidget('lernhub-listening-widget', level);
        }

        // Also update adaptive banner in view-pfad if present
        renderPathAdaptiveBanner(level, dynamicPath);
    }

    // =========================================================================
    // UNIVERSAL ADAPTIVE BANNER FOR EVERY CATEGORY VIEW
    // =========================================================================
    const TAB_TO_TOPIC_CONFIG = {
        'lernen':      { topic: 'vocab',     title: 'Adaptives Vokabel-Training',  desc: 'Fehlerhafte Vokabeln werden automatisch häufiger abgefragt, sichere seltener.' },
        'hoeren':      { topic: 'listening', title: 'Adaptives Hörverständnis',    desc: 'Wiederholt verpasste JapaneseTest4You Audio-Fragen gezielt mit Original-MP3.' },
        'lesen':       { topic: 'reading',   title: 'Adaptives Lesetraining',      desc: 'Satzverständnis-Übungen angepasst an deine Lese-Trefferquote.' },
        'kanji':       { topic: 'kanji',     title: 'Adaptives Kanji-Training',    desc: 'Erkennt unsichere Kanji automatisch und streut sie öfter ein.' },
        'grammatik':   { topic: 'grammar',   title: 'Adaptives Grammatik- & Partikel-Training', desc: 'Kombiniert Grammatik-Regeln und gezielte Partikel-Drills nach Schwäche.', extraTopic: 'particles' },
        'kana':        { topic: 'kana',      title: 'Adaptives Kana-Training',     desc: 'Hiragana & Katakana gezielt nach Fehlerquote und Sicherheit üben.' },
        'alltag':      { topic: 'alltag',    title: 'Adaptives Alltag-Training',   desc: 'Alltagsausdrücke & Situationen adaptiv festigen.' },
        'liste':       { topic: 'vocab',     title: 'Adaptiver Wortschatz-Fokus',  desc: 'Trainiere direkt die Problem-Vokabeln aus deiner Liste.' },
        'reach':       { topic: null,        title: 'Adaptiver JLPT-Reach Fokus',  desc: 'Stärke automatisch deine schwächste JLPT-Säule für maximale Prüfungsreife.' },
        'sensei':      { topic: null,        title: 'Adaptiver Sensei-Fokus',      desc: 'Starte ein adaptives Training für deine aktuell erkannte Schwäche.' },
        'test':        { topic: null,        title: 'Adaptiver Test- & Fehler-Mix', desc: 'Dynamische Fragenauswahl: Schwächen öfter, starke Themen seltener.' },
        'stats':       { topic: null,        title: 'Adaptives Stärken- & Schwächen-Profil', desc: 'Live-Auswertung aller 8 Lernkategorien für dein aktuelles JLPT-Level.', isStatsSummary: true },
        'test-center': { topic: null,        title: 'Adaptive Prüfungsreife-Vorbereitung', desc: 'Schließe deine größten Lücken vor dem nächsten JLPT-Probetest.' }
    };

    function renderCategoryBanner(tabId) {
        if (!tabId || tabId === 'lernhub') return;
        const level = getActiveLevel();

        if (tabId === 'pfad') {
            renderPathAdaptiveBanner(level, buildDynamicLearningPath(level));
            return;
        }

        const cfg = TAB_TO_TOPIC_CONFIG[tabId];
        if (!cfg) return;

        const viewEl = document.getElementById(`view-${tabId}`);
        if (!viewEl) return;

        let banner = document.getElementById(`adaptive-banner-${tabId}`);
        if (!banner) {
            banner = document.createElement('div');
            banner.id = `adaptive-banner-${tabId}`;
            const anchor = viewEl.querySelector('.subtitle') || viewEl.querySelector('h1') || viewEl.firstElementChild;
            if (anchor && anchor.parentNode === viewEl && anchor.nextSibling) {
                viewEl.insertBefore(banner, anchor.nextSibling);
            } else {
                viewEl.prepend(banner);
            }
        }

        const analysis = getTopicAnalysis(level);
        const mistakes = getMistakeItems(level);
        const weaknesses = detectWeaknesses(level);
        const readiness = estimateJLPTReadiness(level);

        if (cfg.isStatsSummary) {
            banner.innerHTML = `
                <div class="hub-card" style="margin:14px 0 20px 0; padding:18px; border-left:4px solid #8b5cf6;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
                        <div>
                            <div style="font-size:11px; font-weight:800; color:#8b5cf6; text-transform:uppercase;">ADAPTIVES PROFIL · JLPT ${level} (${readiness.overallPct}% REIFE)</div>
                            <div style="font-size:16px; font-weight:800; color:var(--primary-dark);">${escapeHtml(cfg.title)}</div>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button class="btn-stroke-ctl active" style="background:#8b5cf6; border-color:#8b5cf6;" onclick="window.AdaptiveLearning.startSession('adaptive')">Adaptiver Mix</button>
                            ${mistakes.length > 0 ? `<button class="btn-stroke-ctl active" style="background:#ef4444; border-color:#ef4444;" onclick="window.AdaptiveLearning.startSession('mistakes')">${mistakes.length} Fehler</button>` : ''}
                        </div>
                    </div>
                    <div class="hub-weakness-grid">
                        ${analysis.map(a => {
                            const accText = a.accuracy !== null ? `${a.accuracy}%` : 'Neu';
                            return `
                                <div class="hub-weakness-row" style="padding:8px 10px;">
                                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:12.5px;">
                                        <b>${a.icon} ${a.label}</b>
                                        <span style="color:var(--text-light);">${accText} · ${a.statusLabel}</span>
                                    </div>
                                    <div style="height:5px; background:var(--subtle-bg); border-radius:4px; overflow:hidden; margin-top:5px;">
                                        <div style="height:100%; width:${a.accuracy ?? 0}%; background:${a.status === 'weak' ? '#ef4444' : (a.status === 'strong' ? '#10b981' : a.color)};"></div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
            return;
        }

        const topicStat = cfg.topic ? analysis.find(a => a.id === cfg.topic) : (weaknesses[0] || analysis[0]);
        const topicMistakes = cfg.topic ? mistakes.filter(m => m.topic === cfg.topic) : mistakes;
        const accentColor = (topicStat && topicStat.color) || '#8b5cf6';
        const accLabel = topicStat && topicStat.accuracy !== null ? `${topicStat.accuracy}% Trefferquote` : 'Noch keine Daten';
        const statusBadge = topicStat ? `${topicStat.statusLabel} · ${accLabel}` : `${readiness.overallPct}% Prüfungsreife`;

        const primaryAction = cfg.topic
            ? `window.AdaptiveLearning.startSession('topic', '${cfg.topic}')`
            : (weaknesses[0] ? `window.AdaptiveLearning.startSession('topic', '${weaknesses[0].id}')` : `window.AdaptiveLearning.startSession('adaptive')`);
        const primaryLabel = cfg.topic
            ? `Adaptiv üben`
            : (weaknesses[0] ? `Schwäche: ${weaknesses[0].label}` : `Adaptiver Mix`);

        banner.innerHTML = `
            <div class="hub-path-card" style="margin:12px 0 18px 0; border-left:4px solid ${accentColor}; background:var(--white);">
                <div style="flex:1; min-width:200px;">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                        <span style="font-size:11px; font-weight:800; color:${accentColor}; text-transform:uppercase;">ADAPTIVE LEARNING · JLPT ${level}</span>
                        <span class="adaptive-pill" style="background:var(--subtle-bg); color:var(--primary-dark); font-size:11px;">${escapeHtml(statusBadge)}</span>
                        ${topicMistakes.length > 0 ? `<span class="adaptive-pill" style="background:#fee2e2; color:#b91c1c; font-size:11px;">${topicMistakes.length} offen</span>` : ''}
                    </div>
                    <div style="font-size:14.5px; font-weight:800; color:var(--primary-dark); margin-bottom:2px;">${escapeHtml(cfg.title)}</div>
                    <div style="font-size:12.5px; color:var(--text-light);">${escapeHtml(cfg.desc)}</div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <button class="btn-stroke-ctl active" style="background:${accentColor}; border-color:${accentColor}; white-space:nowrap;" onclick="${primaryAction}">${primaryLabel}</button>
                    ${cfg.extraTopic ? `<button class="btn-stroke-ctl" style="white-space:nowrap;" onclick="window.AdaptiveLearning.startSession('topic', '${cfg.extraTopic}')">Partikel-Drill</button>` : ''}
                    ${topicMistakes.length > 0 ? `<button class="btn-stroke-ctl" style="border-color:#ef4444; color:#ef4444; white-space:nowrap;" onclick="window.AdaptiveLearning.startSession('mistakes')">Fehler (${topicMistakes.length})</button>` : ''}
                </div>
            </div>
        `;
    }

    function renderAllCategoryBanners() {
        Object.keys(TAB_TO_TOPIC_CONFIG).forEach(renderCategoryBanner);
        renderCategoryBanner('pfad');
    }

    function renderPathAdaptiveBanner(level, dynamicPath) {
        const pathView = document.getElementById('view-pfad');
        if (!pathView) return;
        let banner = document.getElementById('pfad-adaptive-banner');
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'pfad-adaptive-banner';
            const firstChild = pathView.querySelector('.subtitle') || pathView.firstElementChild;
            if (firstChild && firstChild.nextSibling) {
                pathView.insertBefore(banner, firstChild.nextSibling);
            } else {
                pathView.prepend(banner);
            }
        }
        const topStep = dynamicPath && dynamicPath[0];
        if (!topStep) return;
        banner.innerHTML = `
            <div class="hub-path-card" style="margin-bottom:20px; border-left:4px solid ${topStep.color}; background:var(--white);">
                <div style="flex:1;">
                    <div style="font-size:11px; font-weight:800; color:${topStep.color}; text-transform:uppercase;">Dynamische Pfad-Empfehlung (${level})</div>
                    <div style="font-size:15px; font-weight:800; color:var(--primary-dark); margin:2px 0;">${escapeHtml(topStep.title)}</div>
                    <div style="font-size:12.5px; color:var(--text-light);">${escapeHtml(topStep.desc)}</div>
                </div>
                <button class="btn-stroke-ctl active" style="background:${topStep.color}; border-color:${topStep.color};" onclick="${topStep.actionFn}">${topStep.actionLabel}</button>
            </div>
        `;
    }

    function safeParse(str, fallback) {
        try { return str ? JSON.parse(str) : fallback; } catch (e) { return fallback; }
    }

    // =========================================================================
    // SMART MERGE HELPER FOR DUCKLING CLOUD SYNC
    // =========================================================================
    function mergeAdaptiveDataStrings(localStr, remoteStr) {
        const a = safeParse(localStr, null);
        const b = safeParse(remoteStr, null);
        if (!a) return remoteStr || JSON.stringify(createDefaultData());
        if (!b) return localStr;

        const merged = createDefaultData();
        merged.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0, Date.now());

        LEVELS.forEach(lvl => {
            const la = (a.levels && a.levels[lvl]) || createEmptyLevelBucket();
            const lb = (b.levels && b.levels[lvl]) || createEmptyLevelBucket();
            const out = merged.levels[lvl];

            out.sessionsCompleted = Math.max(la.sessionsCompleted || 0, lb.sessionsCompleted || 0);

            TOPIC_IDS.forEach(t => {
                const ta = (la.topics && la.topics[t]) || { attempts: 0, correct: 0, wrong: 0, recent: [], lastPracticed: 0 };
                const tb = (lb.topics && lb.topics[t]) || { attempts: 0, correct: 0, wrong: 0, recent: [], lastPracticed: 0 };
                const useB = (tb.lastPracticed || 0) > (ta.lastPracticed || 0);
                out.topics[t] = {
                    attempts: Math.max(ta.attempts || 0, tb.attempts || 0),
                    correct: Math.max(ta.correct || 0, tb.correct || 0),
                    wrong: Math.max(ta.wrong || 0, tb.wrong || 0),
                    recent: useB ? (tb.recent || []) : (ta.recent || []),
                    lastPracticed: Math.max(ta.lastPracticed || 0, tb.lastPracticed || 0)
                };
            });

            const itemKeys = new Set([...Object.keys(la.items || {}), ...Object.keys(lb.items || {})]);
            itemKeys.forEach(k => {
                const ia = la.items && la.items[k];
                const ib = lb.items && lb.items[k];
                if (ia && !ib) out.items[k] = ia;
                else if (!ia && ib) out.items[k] = ib;
                else if (ia && ib) {
                    out.items[k] = (ib.lastSeen || 0) >= (ia.lastSeen || 0) ? ib : ia;
                }
            });

            const scoresMap = new Map();
            [...(la.examScores || []), ...(lb.examScores || [])].forEach(s => {
                if (s && s.date) scoresMap.set(s.date, s);
            });
            out.examScores = Array.from(scoresMap.values()).sort((x, y) => x.date - y.date).slice(-15);
        });

        return JSON.stringify(merged);
    }

    // Initialize on load
    loadData();

    window.AdaptiveLearning = {
        loadData,
        saveData,
        recordAttempt,
        recordExamScore,
        getTopicAnalysis,
        detectWeaknesses,
        getMistakeItems,
        estimateJLPTReadiness,
        buildDynamicLearningPath,
        startSession,
        closeSession: closeSessionModal,
        answer: answerSessionQuestion,
        nextQuestion: nextSessionQuestion,
        playCurrentAudio,
        renderLernHub,
        renderCategoryBanner,
        renderAllCategoryBanners,
        mergeAdaptiveDataStrings,
        STORAGE_KEY
    };
})();

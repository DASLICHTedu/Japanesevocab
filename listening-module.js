/**
 * Always-Working JLPT Listening Module (N5, N4, N3, N2, N1)
 * - Reliable Japanese TTS engine with voice discovery, multi-speaker pitch, speed control & graceful fallback
 * - Curated JLPT-style listening dialogues & monologues for EVERY level (N5-N1)
 * - Dynamic Vocab Listening & Sentence Listening drills
 * - Full tab renderer (#view-hoeren) + embedded Lern-Hub mini widget
 * - Reports all attempts directly to window.AdaptiveLearning
 */
(function () {
    'use strict';

    const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

    // =========================================================================
    // 1. RELIABLE JAPANESE AUDIO ENGINE (ALWAYS WORKS)
    // =========================================================================
    let cachedJaVoices = [];
    let activeFallbackTimer = null;
    let currentPlaybackToken = 0;

    function refreshVoices() {
        if (!('speechSynthesis' in window)) return [];
        const all = window.speechSynthesis.getVoices() || [];
        cachedJaVoices = all.filter(v => (v.lang || '').toLowerCase().startsWith('ja'));
        return cachedJaVoices;
    }

    if ('speechSynthesis' in window) {
        refreshVoices();
        if (typeof window.speechSynthesis.addEventListener === 'function') {
            window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
        } else {
            window.speechSynthesis.onvoiceschanged = refreshVoices;
        }
    }

    function playChimeCue(freq) {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq || 587.33, ctx.currentTime);
            gain.gain.setValueAtTime(0.06, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.18);
        } catch (e) {}
    }

    function stopAudio() {
        currentPlaybackToken++;
        if (activeFallbackTimer) {
            clearTimeout(activeFallbackTimer);
            activeFallbackTimer = null;
        }
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (e) {}
        }
    }

    /**
     * Speaks a single text or an array of dialogue lines [{ speaker: 'A'|'B', text: '...' }]
     * Always provides visual status feedback and never fails silently.
     */
    function speakListening(input, options) {
        const opts = options || {};
        const rate = opts.rate || 1.0;
        const statusEl = opts.statusEl || null;
        const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;

        stopAudio();
        const myToken = currentPlaybackToken;

        const lines = Array.isArray(input)
            ? input.filter(l => l && l.text)
            : [{ speaker: 'A', text: String(input || '') }].filter(l => l.text);

        if (lines.length === 0) return;

        const hasTTS = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
        const jaVoices = hasTTS ? refreshVoices() : [];

        if (!hasTTS) {
            runVisualFallback(lines, statusEl, myToken, onEnd);
            return;
        }

        if (statusEl) {
            statusEl.innerHTML = jaVoices.length > 0
                ? `🔊 Spielt japanisches Audio ab (${rate}x)...`
                : `🔊 Spielt Audio ab (${rate}x · System-Stimme)...`;
        }

        let idx = 0;
        let startedAny = false;

        // Safety watchdog: if browser blocks TTS completely without firing onstart/onerror, activate visual fallback
        const watchdog = setTimeout(() => {
            if (myToken === currentPlaybackToken && !startedAny) {
                runVisualFallback(lines, statusEl, myToken, onEnd);
            }
        }, 1800);

        function speakNext() {
            if (myToken !== currentPlaybackToken) {
                clearTimeout(watchdog);
                return;
            }
            if (idx >= lines.length) {
                clearTimeout(watchdog);
                if (statusEl) statusEl.innerHTML = '✅ Wiedergabe beendet – klicke 🔊 zum erneuten Anhören.';
                if (onEnd) onEnd();
                return;
            }

            const line = lines[idx++];
            const utter = new SpeechSynthesisUtterance(line.text);
            utter.lang = 'ja-JP';
            utter.rate = Math.max(0.5, Math.min(1.5, rate));
            // Subtle pitch differentiation between Speaker A and Speaker B for dialogues
            utter.pitch = line.speaker === 'B' ? 0.88 : 1.05;

            if (jaVoices.length > 0) {
                const voiceIdx = line.speaker === 'B' && jaVoices.length > 1 ? 1 : 0;
                utter.voice = jaVoices[voiceIdx];
            }

            utter.onstart = () => {
                startedAny = true;
                clearTimeout(watchdog);
                if (statusEl && lines.length > 1) {
                    const spLabel = line.speaker === 'B' ? 'Sprecher B' : 'Sprecher A';
                    statusEl.innerHTML = `🔊 ${spLabel} spricht (${idx}/${lines.length})...`;
                }
            };

            utter.onend = () => {
                if (myToken !== currentPlaybackToken) return;
                activeFallbackTimer = setTimeout(speakNext, 260);
            };

            utter.onerror = () => {
                clearTimeout(watchdog);
                if (myToken !== currentPlaybackToken) return;
                if (!startedAny) {
                    runVisualFallback(lines, statusEl, myToken, onEnd);
                } else {
                    speakNext();
                }
            };

            try {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                window.speechSynthesis.speak(utter);
            } catch (e) {
                clearTimeout(watchdog);
                runVisualFallback(lines, statusEl, myToken, onEnd);
            }
        }

        speakNext();
    }

    function runVisualFallback(lines, statusEl, myToken, onEnd) {
        if (myToken !== currentPlaybackToken) return;
        playChimeCue(620);
        if (statusEl) {
            const joined = lines.map(l => (lines.length > 1 ? `${l.speaker}: ${l.text}` : l.text)).join(' / ');
            statusEl.innerHTML = `
                <div style="background:var(--subtle-bg); border:1px solid var(--border-color); border-radius:10px; padding:8px 10px; margin-top:6px; text-align:left; font-size:12.5px;">
                    <div style="font-weight:700; color:var(--accent-pink); margin-bottom:3px;">🔇 Browser-Sprachausgabe nicht verfügbar – Live-Transkript aktiv:</div>
                    <div style="color:var(--primary-dark); font-weight:700; line-height:1.5;">${escapeHtml(joined)}</div>
                </div>
            `;
        }
        if (onEnd) onEnd();
    }

    window.ListeningAudio = {
        speak: speakListening,
        stop: stopAudio,
        getJapaneseVoices: refreshVoices
    };

    // =========================================================================
    // 2. CURATED JLPT LISTENING BANK (N5, N4, N3, N2, N1)
    // =========================================================================
    const LISTENING_BANK = {
        N5: [
            {
                id: 'l-n5-1',
                category: 'Alltagsdialog',
                situation: 'Im Café – Zwei Freunde bestellen Getränke.',
                lines: [
                    { speaker: 'A', text: 'すみません、コーヒーを一つください。' },
                    { speaker: 'B', text: 'ホットですか、アイスですか。' },
                    { speaker: 'A', text: '今日は暑いですね。アイスコーヒーをお願いします。' }
                ],
                question: 'Was bestellt Person A?',
                options: ['Einen Eiskaffee', 'Einen heißen Kaffee', 'Zwei Eiskaffees', 'Einen grünen Tee'],
                correct: 'Einen Eiskaffee',
                translation: 'A: Entschuldigung, bitte einen Kaffee. B: Heiß oder kalt? A: Heute ist es heiß. Bitte einen Eiskaffee.',
                explanation: 'Person A sagt „アイスコーヒーをお願いします“ (Bitte einen Eiskaffee) und „一つ“ (einen).'
            },
            {
                id: 'l-n5-2',
                category: 'Zeit & Treffpunkt',
                situation: 'Zwei Studenten verabreden sich für morgen.',
                lines: [
                    { speaker: 'A', text: '明日、何時に駅で会いましょうか。' },
                    { speaker: 'B', text: '映画は十時からですから、九時半はどうですか。' },
                    { speaker: 'A', text: 'いいですね。じゃあ、九時半に駅の前で会いましょう。' }
                ],
                question: 'Um wie viel Uhr treffen sich die beiden am Bahnhof?',
                options: ['Um 9:30 Uhr', 'Um 10:00 Uhr', 'Um 9:00 Uhr', 'Um 10:30 Uhr'],
                correct: 'Um 9:30 Uhr',
                translation: 'A: Wann treffen wir uns morgen am Bahnhof? B: Da der Film um 10 Uhr beginnt, wie wäre es mit 9:30 Uhr? A: Gut, dann um 9:30 Uhr vor dem Bahnhof.',
                explanation: '九時半 (kujihan) bedeutet 9:30 Uhr. Der Film beginnt erst um 10 Uhr (十時).'
            },
            {
                id: 'l-n5-3',
                category: 'Einkaufen',
                situation: 'In einem Obstladen.',
                lines: [
                    { speaker: 'A', text: 'このりんごはいくらですか。' },
                    { speaker: 'B', text: '一つ百五十円です。三つで四百円ですよ。' },
                    { speaker: 'A', text: 'じゃあ、三つください。' }
                ],
                question: 'Wie viel bezahlt Person A insgesamt?',
                options: ['400 Yen', '150 Yen', '450 Yen', '300 Yen'],
                correct: '400 Yen',
                translation: 'A: Wie viel kostet dieser Apfel? B: Einer kostet 150 Yen. Drei für 400 Yen. A: Dann bitte drei.',
                explanation: '„三つで四百円“ bedeutet 3 Stück für 400 Yen (Sonderpreis).'
            },
            {
                id: 'l-n5-4',
                category: 'Wochenende',
                situation: 'Zwei Kollegen sprechen über das Wochenende.',
                lines: [
                    { speaker: 'A', text: '週末はどこかへ行きましたか。' },
                    { speaker: 'B', text: 'いいえ、雨が降っていましたから、家で本を読みました。' }
                ],
                question: 'Was hat Person B am Wochenende gemacht?',
                options: ['Zu Hause ein Buch gelesen', 'Im Park spazieren gegangen', 'Einen Film im Kino gesehen', 'Freunde besucht'],
                correct: 'Zu Hause ein Buch gelesen',
                translation: 'A: Bist du am Wochenende irgendwohin gegangen? B: Nein, weil es geregnet hat, habe ich zu Hause ein Buch gelesen.',
                explanation: '„家で本を読みました“ = Ich habe zu Hause ein Buch gelesen.'
            },
            {
                id: 'l-n5-5',
                category: 'Wegbeschreibung',
                situation: 'Jemand fragt nach der Bibliothek.',
                lines: [
                    { speaker: 'A', text: 'すみません、図書館はどこですか。' },
                    { speaker: 'B', text: 'この道をまっすぐ行って、二つ目の角を右に曲がってください。郵便局の隣です。' }
                ],
                question: 'Wo befindet sich die Bibliothek?',
                options: ['Neben der Post', 'Gegenüber dem Bahnhof', 'Links an der ersten Ecke', 'Hinter der Schule'],
                correct: 'Neben der Post',
                translation: 'A: Entschuldigung, wo ist die Bibliothek? B: Gehen Sie diese Straße geradeaus und biegen Sie an der zweiten Ecke rechts ab. Sie ist neben der Post.',
                explanation: '„郵便局の隣“ bedeutet „neben der Post“.'
            }
        ],
        N4: [
            {
                id: 'l-n4-1',
                category: 'Terminänderung',
                situation: 'Ein Anruf im Büro wegen eines Treffens.',
                lines: [
                    { speaker: 'A', text: 'もしもし、田中です。今日の三時の会議ですが、電車が遅れていて、少し遅れそうなんです。' },
                    { speaker: 'B', text: '分かりました。では、会議は三時半からにしましょうか。' },
                    { speaker: 'A', text: 'すみません、助かります。三時半までには必ず着きます。' }
                ],
                question: 'Wann beginnt die Besprechung nun?',
                options: ['Um 15:30 Uhr', 'Um 15:00 Uhr', 'Um 16:00 Uhr', 'Sie fällt aus'],
                correct: 'Um 15:30 Uhr',
                translation: 'A: Hallo, hier ist Tanaka. Wegen der Besprechung um 3 Uhr: mein Zug hat Verspätung. B: Verstanden, beginnen wir um 3:30 Uhr. A: Danke, bis 3:30 Uhr bin ich sicher da.',
                explanation: 'Wegen der Zugverspätung (電車が遅れていて) wird die Konferenz auf 三時半 (15:30) verschoben.'
            },
            {
                id: 'l-n4-2',
                category: 'Reiseplanung',
                situation: 'Zwei Freunde planen einen Ausflug nach Kyoto.',
                lines: [
                    { speaker: 'A', text: '来週の京都旅行、新幹線で行くことにしたの？' },
                    { speaker: 'B', text: '最初は新幹線のつもりだったんだけど、夜行バスの方がずっと安いから、バスにしたよ。' },
                    { speaker: 'A', text: 'へえ、そうなんだ。でも、疲れないように気をつけてね。' }
                ],
                question: 'Wie fährt Person B nach Kyoto?',
                options: ['Mit dem Nachtbus', 'Mit dem Shinkansen', 'Mit dem Flugzeug', 'Mit dem eigenen Auto'],
                correct: 'Mit dem Nachtbus',
                translation: 'A: Hast du entschieden, mit dem Shinkansen nach Kyoto zu fahren? B: Zuerst wollte ich, aber der Nachtbus ist viel billiger, also nehme ich den Bus.',
                explanation: '„夜行バスの方がずっと安いから、バスにした“ = Weil der Nachtbus viel billiger ist, habe ich den Bus gewählt.'
            },
            {
                id: 'l-n4-3',
                category: 'Gesundheit',
                situation: 'Ein Student spricht mit seiner Lehrerin.',
                lines: [
                    { speaker: 'A', text: '先生、すみません。昨日から熱があって、今日のテストを受けられそうにありません。' },
                    { speaker: 'B', text: 'それは大変ですね。今日は無理をしないで、病院へ行ってゆっくり休んでください。テストは来週の月曜日に受けられますよ。' }
                ],
                question: 'Wann kann der Student den Test nachholen?',
                options: ['Nächsten Montag', 'Morgen Nachmittag', 'Nächsten Freitag', 'Gar nicht'],
                correct: 'Nächsten Montag',
                translation: 'A: Lehrerin, ich habe seit gestern Fieber und kann den Test heute nicht schreiben. B: Ruhen Sie sich aus und gehen Sie zum Arzt. Sie können den Test nächsten Montag schreiben.',
                explanation: '„来週の月曜日“ bedeutet „nächsten Montag“.'
            },
            {
                id: 'l-n4-4',
                category: 'Durchsage',
                situation: 'Eine Durchsage im Kaufhaus.',
                lines: [
                    { speaker: 'A', text: 'お客様にお知らせいたします。本日、五階のレストラン街は改装工事のためお休みとなっております。お食事は地下一階のフードコートをご利用ください。' }
                ],
                question: 'Wo können Kunden heute essen?',
                options: ['Im Foodcourt im 1. Untergeschoss', 'Im 5. Stock', 'Auf dem Dach', 'Alle Restaurants sind geschlossen'],
                correct: 'Im Foodcourt im 1. Untergeschoss',
                translation: 'Hinweis an unsere Kunden: Heute ist die Restaurant-Etage im 5. Stock wegen Umbau geschlossen. Bitte nutzen Sie den Foodcourt im 1. Untergeschoss (B1).',
                explanation: '„地下一階のフードコート“ = Foodcourt im 1. Untergeschoss (B1).'
            }
        ],
        N3: [
            {
                id: 'l-n3-1',
                category: 'Arbeitsplatz',
                situation: 'Zwei Kollegen sprechen über eine Präsentation.',
                lines: [
                    { speaker: 'A', text: '明日のプレゼンの資料、もう印刷しておいた方がいいかな。' },
                    { speaker: 'B', text: 'あ、さっき部長から連絡があって、グラフの数字を少し修正してほしいって言われたんだ。修正が終わってから印刷しよう。' },
                    { speaker: 'A', text: '教えてくれてありがとう。危なく無駄にするところだったよ。' }
                ],
                question: 'Was sollen die beiden als Nächstes tun?',
                options: ['Zuerst die Zahlen im Diagramm korrigieren', 'Die Unterlagen sofort ausdrucken', 'Den Abteilungsleiter anrufen', 'Die Präsentation absagen'],
                correct: 'Zuerst die Zahlen im Diagramm korrigieren',
                translation: 'A: Soll ich die Präsentationsunterlagen schon ausdrucken? B: Der Abteilungsleiter bat gerade darum, die Zahlen im Diagramm etwas zu korrigieren. Drucken wir erst danach.',
                explanation: '„修正が終わってから印刷しよう“ = Lass uns drucken, nachdem die Korrektur fertig ist.'
            },
            {
                id: 'l-n3-2',
                category: 'Wetter & Event',
                situation: 'Eine Ansage zu einem Sommerfest.',
                lines: [
                    { speaker: 'A', text: '本日の花火大会についてお知らせします。夕方に雨が降る予報ですが、小雨の場合は予定通り七時から開催いたします。ただし、風が強くなった場合は中止となります。' }
                ],
                question: 'Unter welcher Bedingung wird das Feuerwerk abgesagt?',
                options: ['Wenn der Wind stark wird', 'Bei jedem leichten Regen', 'Wenn es zu kalt wird', 'Es wurde bereits abgesagt'],
                correct: 'Wenn der Wind stark wird',
                translation: 'Zum heutigen Feuerwerk: Für den Abend ist Regen gemeldet, bei leichtem Regen findet es wie geplant um 19 Uhr statt. Sollte jedoch starker Wind aufkommen, wird es abgesagt.',
                explanation: '„風が強くなった場合は中止となります“ = Falls der Wind stark wird, wird es abgesagt (中止).'
            },
            {
                id: 'l-n3-3',
                category: 'Alltagsproblem',
                situation: 'Ein Gespräch über ein neues Smartphone.',
                lines: [
                    { speaker: 'A', text: '新しいスマホ、使い心地はどう？' },
                    { speaker: 'B', text: 'カメラの画質はすごくきれいなんだけど、前のより少し重くて、片手で操作しにくいんだよね。' },
                    { speaker: 'A', text: 'なるほど、画面が大きいとどうしても重くなるもんね。' }
                ],
                question: 'Was stört Person B an dem neuen Smartphone?',
                options: ['Es ist schwer und schwer mit einer Hand zu bedienen', 'Die Kameraqualität ist schlecht', 'Der Akku hält nicht lange', 'Es war viel zu teuer'],
                correct: 'Es ist schwer und schwer mit einer Hand zu bedienen',
                translation: 'A: Wie bedient sich das neue Smartphone? B: Die Kamera ist super, aber es ist etwas schwerer als das alte und schwer mit einer Hand zu bedienen.',
                explanation: '„少し重くて、片手で操作しにくい“ = etwas schwer und schwer mit einer Hand (片手) zu bedienen.'
            },
            {
                id: 'l-n3-4',
                category: 'Bibliothek',
                situation: 'Eine Studentin am Schalter der Universitätsbibliothek.',
                lines: [
                    { speaker: 'A', text: 'すみません、この本を借りたいのですが、貸出期間を延長することはできますか。' },
                    { speaker: 'B', text: '次に予約している人がいなければ、インターネットから一度だけ二週間延長できますよ。' }
                ],
                question: 'Wann darf man das Buch verlängern?',
                options: ['Wenn es keine weitere Reservierung gibt', 'Nur persönlich am Schalter', 'Beliebig oft um eine Woche', 'Nur für Professoren'],
                correct: 'Wenn es keine weitere Reservierung gibt',
                translation: 'A: Kann man die Ausleihfrist verlängern? B: Wenn niemand anderes es reserviert hat, können Sie es einmalig online um zwei Wochen verlängern.',
                explanation: '„次に予約している人がいなければ“ = Wenn niemand als Nächstes reserviert hat.'
            }
        ],
        N2: [
            {
                id: 'l-n2-1',
                category: 'Geschäftsgespräch',
                situation: 'Diskussion über Remote Work in einem Unternehmen.',
                lines: [
                    { speaker: 'A', text: 'リモートワークを導入してから、社員の通勤時間が減って満足度は上がっているようです。' },
                    { speaker: 'B', text: 'ええ、生産性も維持できていますね。ただ、新入社員からは、ちょっとした疑問を気軽に相談しづらいという声も上がっています。' },
                    { speaker: 'A', text: 'なるほど。週に二回ほど出社日を設けるなど、ハイブリッド型を検討すべきかもしれませんね。' }
                ],
                question: 'Welches Problem wird bei Remote Work genannt?',
                options: ['Neue Mitarbeiter tun sich schwer, spontan Fragen zu stellen', 'Die Produktivität ist stark gesunken', 'Die Pendelzeiten sind gestiegen', 'Die technischen Kosten sind zu hoch'],
                correct: 'Neue Mitarbeiter tun sich schwer, spontan Fragen zu stellen',
                translation: 'A: Seit Remote Work steigt die Zufriedenheit. B: Ja, aber neue Mitarbeiter sagen, es sei schwer, kleine Fragen locker zu besprechen. A: Vielleicht sollten wir ein Hybrid-Modell prüfen.',
                explanation: '„ちょっとした疑問を気軽に相談しづらい“ = Es ist schwer, kleine Fragen locker zu besprechen.'
            },
            {
                id: 'l-n2-2',
                category: 'Nachrichten',
                situation: 'Ein kurzer Radiobeitrag über lokale Landwirtschaft.',
                lines: [
                    { speaker: 'A', text: '近年、都市部から地方へ移住し、農業を始める若者が増えています。背景には、働き方の多様化に加え、自治体が提供する研修制度や資金面の支援が充実してきたことが挙げられます。' }
                ],
                question: 'Was wird als Grund für die Zunahme junger Landwirte genannt?',
                options: ['Vielfältigere Arbeitsmodelle sowie Trainings- und Finanzhilfen der Gemeinden', 'Steigende Lebensmittelpreise in den Städten', 'Pflichtprogramme an Universitäten', 'Günstige Landmaschinen aus dem Ausland'],
                correct: 'Vielfältigere Arbeitsmodelle sowie Trainings- und Finanzhilfen der Gemeinden',
                translation: 'In letzter Zeit ziehen mehr junge Menschen aufs Land, um Landwirtschaft zu betreiben. Gründe sind vielfältigere Arbeitsweisen sowie bessere Schulungs- und Förderprogramme der Gemeinden.',
                explanation: '„働き方の多様化“ (Vielfalt der Arbeitsformen) und „研修制度や資金面の支援“ (Trainings- und Finanzhilfen).'
            },
            {
                id: 'l-n2-3',
                category: 'Kundenservice',
                situation: 'Ein Anruf wegen einer fehlerhaften Lieferung.',
                lines: [
                    { speaker: 'A', text: '先日注文した家具が届いたのですが、部品が一つ足りないようなんです。' },
                    { speaker: 'B', text: '申し訳ございません。確認の上、本日中に不足している部品を速達でお送りいたします。商品のご返送は不要ですので、そのままお待ちください。' }
                ],
                question: 'Was muss der Kunde tun?',
                options: ['Nichts zurücksenden und auf das fehlende Teil warten', 'Das gesamte Möbelstück zurückschicken', 'Das Teil selbst im Laden abholen', 'Eine neue Bestellung aufgeben'],
                correct: 'Nichts zurücksenden und auf das fehlende Teil warten',
                translation: 'A: Ein Teil der gelieferten Möbel fehlt. B: Entschuldigung! Wir schicken das fehlende Teil heute per Express. Eine Rücksendung der Ware ist nicht nötig.',
                explanation: '„商品のご返送は不要ですので“ = Eine Rücksendung der Ware ist nicht erforderlich.'
            }
        ],
        N1: [
            {
                id: 'l-n1-1',
                category: 'Vortrag / Essay',
                situation: 'Ausschnitt aus einem Vortrag über Stadtentwicklung.',
                lines: [
                    { speaker: 'A', text: '都市の再開発にあたっては、単に老朽化した建物を最新の高層ビルに建て替えるだけでは不十分です。その土地が長年培ってきた歴史的文脈や地域住民の交流の場をいかに継承するかが、持続可能な街づくりの鍵を握っています。' }
                ],
                question: 'Was ist laut dem Sprecher entscheidend für nachhaltige Stadtentwicklung?',
                options: ['Historischen Kontext und Begegnungsorte der Bewohner zu bewahren', 'Alle alten Gebäude durch moderne Hochhäuser zu ersetzen', 'Den Tourismus stärker zu regulieren', 'Möglichst schnell kostengünstig zu bauen'],
                correct: 'Historischen Kontext und Begegnungsorte der Bewohner zu bewahren',
                translation: 'Bei der Stadterneuerung reicht es nicht, alte Gebäude durch Hochhäuser zu ersetzen. Wie man den historischen Kontext und Begegnungsorte der Bewohner bewahrt, ist der Schlüssel.',
                explanation: '„歴史的文脈や地域住民の交流の場をいかに継承するかが鍵を握っています“.'
            },
            {
                id: 'l-n1-2',
                category: 'Diskussion',
                situation: 'Zwei Forscher sprechen über KI-Übersetzungen.',
                lines: [
                    { speaker: 'A', text: '翻訳技術の飛躍的な進歩により、外国語を学ぶ意義が薄れたという意見もありますが、どう思われますか。' },
                    { speaker: 'B', text: '確かに情報の伝達だけなら機械で事足りる場面も増えました。しかし、言語の裏にある文化的背景や微妙なニュアンスを汲み取り、信頼関係を築く上では、依然として直接言葉を交わす価値は揺るがないと思います。' }
                ],
                question: 'Welche Haltung vertritt Person B zum Fremdsprachenlernen?',
                options: ['Direkte Kommunikation bleibt für Nuancen und Vertrauen unverzichtbar', 'Fremdsprachenlernen ist durch KI völlig überflüssig geworden', 'Maschinelle Übersetzung ist noch zu ungenau für Fakten', 'Nur Literaturübersetzer brauchen noch Fremdsprachen'],
                correct: 'Direkte Kommunikation bleibt für Nuancen und Vertrauen unverzichtbar',
                translation: 'A: Verliert Fremdsprachenlernen durch Übersetzungstechnik an Bedeutung? B: Für reine Infoübermittlung reicht Technik oft, aber für kulturelle Nuancen und Vertrauen bleibt direktes Sprechen unverzichtbar.',
                explanation: '„微妙なニュアンスを汲み取り、信頼関係を築く上では…価値は揺るがない“.'
            },
            {
                id: 'l-n1-3',
                category: 'Unternehmensstrategie',
                situation: 'Kommentar einer Beraterin in einem Meeting.',
                lines: [
                    { speaker: 'A', text: '短期的な利益の確保に目を奪われるあまり、品質管理への投資を怠れば、長年にわたり築き上げてきた顧客からの信頼を一瞬にして失いかねません。目先のコスト削減よりも、中長期的なブランド価値の維持を優先すべきです。' }
                ],
                question: 'Wovor warnt die Beraterin?',
                options: ['Dass Sparen bei der Qualitätskontrolle das Kundenvertrauen zerstören könnte', 'Dass langfristige Investitionen zu wenig Rendite bringen', 'Dass die Marketingkosten zu niedrig sind', 'Dass neue Produkte zu langsam entwickelt werden'],
                correct: 'Dass Sparen bei der Qualitätskontrolle das Kundenvertrauen zerstören könnte',
                translation: 'Wenn man aus Fokus auf kurzfristigen Gewinn Investitionen in Qualitätskontrolle vernachlässigt, riskiert man, jahrelang aufgebautes Kundenvertrauen sofort zu verlieren.',
                explanation: '„品質管理への投資を怠れば…信頼を一瞬にして失いかねません“ (失いかねない = könnte leicht verlieren).'
            }
        ]
    };

    // =========================================================================
    // 3. STATE & HELPERS
    // =========================================================================
    const listenState = {
        mode: 'dialogue', // 'dialogue' | 'vocab' | 'sentence'
        rate: 1.0,
        currentIndex: 0,
        answered: false,
        showTranscript: false,
        dynamicPool: [],
        sessionCorrect: 0,
        sessionTotal: 0
    };

    function getActiveLevel() {
        return (window.state && window.state.level && LEVELS.includes(window.state.level)) ? window.state.level : 'N5';
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function getLevelExerciseCount(level) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const dialogues = (LISTENING_BANK[lvl] || []).length;
        const vocabCount = ((window.vocabData && window.vocabData[lvl]) || []).length;
        return dialogues + Math.min(20, Math.floor(vocabCount / 10));
    }

    function buildDynamicPool(mode, level) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();

        if (mode === 'dialogue') {
            return (LISTENING_BANK[lvl] || LISTENING_BANK.N5).map(item => ({
                ...item,
                options: shuffle(item.options)
            }));
        }

        if (mode === 'vocab') {
            const vocab = (window.vocabData && window.vocabData[lvl]) || [];
            if (vocab.length < 4) return buildDynamicPool('dialogue', lvl);

            // Prioritize words with mistakes first!
            const sorted = [...vocab].sort((a, b) => (b.mistakeCount || 0) - (a.mistakeCount || 0));
            const topMistakes = sorted.filter(v => (v.mistakeCount || 0) > 0).slice(0, 4);
            const randomOthers = shuffle(vocab.filter(v => !topMistakes.includes(v))).slice(0, 8 - topMistakes.length);
            const picks = shuffle([...topMistakes, ...randomOthers]);

            return picks.map(v => {
                const distractors = shuffle(vocab.filter(x => x.de !== v.de)).slice(0, 3).map(x => x.de);
                return {
                    id: `lv-${lvl}-${v.kana}`,
                    category: 'Vokabel-Hören',
                    situation: `Höre genau hin und wähle die passende Bedeutung (${lvl}).`,
                    lines: [{ speaker: 'A', text: v.kana }],
                    question: 'Was hast du gehört?',
                    options: shuffle([v.de, ...distractors]),
                    correct: v.de,
                    translation: `${v.kanji || v.kana} (${v.kana}) = ${v.de}`,
                    explanation: `Gesprochen wurde: ${v.kanji ? v.kanji + ' (' + v.kana + ')' : v.kana} → ${v.de}`
                };
            });
        }

        // 'sentence' mode: uses readingData sentences or dialogue lines
        const rList = (window.readingData && window.readingData[lvl]) || [];
        const lines = [];
        rList.forEach((story, sIdx) => {
            (story.content || []).forEach((line, lIdx) => {
                if (line.jp && line.de) {
                    const plain = String(line.jp).replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '').trim();
                    if (plain.length >= 6) {
                        lines.push({ id: `ls-${lvl}-${sIdx}-${lIdx}`, plain, de: line.de, story: story.title });
                    }
                }
            });
        });

        if (lines.length >= 4) {
            const picks = shuffle(lines).slice(0, 8);
            return picks.map(item => {
                const distractors = shuffle(lines.filter(x => x.de !== item.de)).slice(0, 3).map(x => x.de);
                return {
                    id: item.id,
                    category: 'Satz-Hörverständnis',
                    situation: `Aus "${item.story}" – Höre den japanischen Satz an.`,
                    lines: [{ speaker: 'A', text: item.plain }],
                    question: 'Welche Aussage entspricht dem gehörten Satz?',
                    options: shuffle([item.de, ...distractors]),
                    correct: item.de,
                    translation: item.de,
                    explanation: `Gehörter Satz: ${item.plain}`
                };
            });
        }

        return buildDynamicPool('dialogue', lvl);
    }

    function getRandomListeningTask(level, usedIds) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const bank = LISTENING_BANK[lvl] || LISTENING_BANK.N5;
        const candidates = bank.filter(item => !usedIds || !usedIds.has(item.id));
        const pick = (candidates.length ? candidates : bank)[Math.floor(Math.random() * (candidates.length || bank.length))];
        if (!pick) return null;
        return {
            id: pick.id,
            topic: 'listening',
            prompt: pick.question,
            subPrompt: `🎧 ${pick.category} (${lvl}) · ${pick.situation}`,
            audio: pick.lines,
            options: shuffle(pick.options),
            correct: pick.correct,
            explanation: pick.explanation,
            transcript: pick.lines.map(l => `${l.speaker}: ${l.text}`).join(' / ')
        };
    }

    // =========================================================================
    // 4. FULL LISTENING TAB RENDERER (#view-hoeren)
    // =========================================================================
    function renderListeningTab(resetPool) {
        const container = document.getElementById('hoeren-content');
        if (!container) return;

        const level = getActiveLevel();
        if (resetPool || !listenState.dynamicPool.length || listenState._lastLevel !== level) {
            listenState._lastLevel = level;
            listenState.dynamicPool = buildDynamicPool(listenState.mode, level);
            listenState.currentIndex = 0;
            listenState.answered = false;
            listenState.showTranscript = false;
        }

        const item = listenState.dynamicPool[listenState.currentIndex];
        const voices = refreshVoices();
        const voiceBadge = voices.length > 0
            ? `<span class="adaptive-pill" style="background:#dcfce7; color:#166534;">🔊 Japanische Stimme aktiv (${voices.length})</span>`
            : `<span class="adaptive-pill" style="background:#fef3c7; color:#92400e;">🔊 Audio + Live-Transkript Fallback bereit</span>`;

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
                <div>
                    <h1 style="margin-bottom:4px;">🎧 JLPT ${level} Hörverständnis</h1>
                    <p class="subtitle" style="margin-bottom:0;">Funktionierende Listening-Übungen für jedes JLPT-Level (N5–N1) mit Audio, Tempo-Steuerung & Transkript.</p>
                </div>
                ${voiceBadge}
            </div>

            <!-- Level Quick-Selector -->
            <div style="display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap;">
                ${LEVELS.map(l => `
                    <button class="hub-lvl-pill ${l === level ? 'active' : ''}" onclick="selectLevel('${l}', true)">
                        <b>JLPT ${l}</b>
                    </button>
                `).join('')}
            </div>

            <!-- Mode Tabs -->
            <div class="kana-hub-tabs" style="margin-bottom:18px;">
                <button class="kana-hub-tab ${listenState.mode === 'dialogue' ? 'active' : ''}" onclick="window.ListeningModule.setMode('dialogue')">💬 JLPT Dialoge</button>
                <button class="kana-hub-tab ${listenState.mode === 'vocab' ? 'active' : ''}" onclick="window.ListeningModule.setMode('vocab')">📚 Vokabel-Hören</button>
                <button class="kana-hub-tab ${listenState.mode === 'sentence' ? 'active' : ''}" onclick="window.ListeningModule.setMode('sentence')">📝 Satz-Hören</button>
            </div>

            ${item ? renderExerciseCardHtml(item, level) : '<div class="hub-card">Keine Übungen verfügbar.</div>'}
        `;
    }

    function renderExerciseCardHtml(item, level) {
        const total = listenState.dynamicPool.length;
        const transcriptHtml = item.lines.map(l => `
            <div style="margin-bottom:4px;">
                ${item.lines.length > 1 ? `<b style="color:var(--accent-pink);">${l.speaker}:</b> ` : ''}
                <span>${escapeHtml(l.text)}</span>
            </div>
        `).join('');

        return `
            <div class="hub-card" style="padding:24px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
                    <span class="adaptive-pill" style="background:var(--badge-blue-bg); color:var(--badge-blue-text);">
                        ${escapeHtml(item.category)} · JLPT ${level}
                    </span>
                    <span style="font-size:12.5px; font-weight:700; color:var(--text-light);">
                        Übung ${listenState.currentIndex + 1} / ${total} · Treffer: ${listenState.sessionCorrect}/${listenState.sessionTotal}
                    </span>
                </div>

                <div style="font-size:13.5px; color:var(--text-light); margin-bottom:16px;">
                    ${escapeHtml(item.situation)}
                </div>

                <!-- Audio Player Box -->
                <div style="background:var(--subtle-bg); border:1px solid var(--border-color); border-radius:16px; padding:20px; text-align:center; margin-bottom:18px;">
                    <button class="duo-audio-btn" style="margin-bottom:14px;" onclick="window.ListeningModule.playCurrent()" title="Audio abspielen">🔊</button>
                    <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
                        <button class="btn-stroke-ctl ${listenState.rate === 0.75 ? 'active' : ''}" onclick="window.ListeningModule.setRate(0.75)">🐢 0.75x Langsam</button>
                        <button class="btn-stroke-ctl ${listenState.rate === 1.0 ? 'active' : ''}" onclick="window.ListeningModule.setRate(1.0)">▶️ 1.0x Normal</button>
                        <button class="btn-stroke-ctl ${listenState.rate === 1.15 ? 'active' : ''}" onclick="window.ListeningModule.setRate(1.15)">⚡ 1.15x Prüfung</button>
                        <button class="btn-stroke-ctl" onclick="window.ListeningModule.toggleTranscript()">
                            ${listenState.showTranscript ? '🙈 Transkript ausblenden' : '📄 Transkript anzeigen'}
                        </button>
                    </div>
                    <div id="hoeren-audio-status" style="font-size:12.5px; color:var(--text-light); min-height:18px;">
                        Klicke auf 🔊, um die Aufnahme zu starten.
                    </div>
                    <div id="hoeren-transcript-box" class="${listenState.showTranscript ? '' : 'hidden'}" style="margin-top:12px; padding:12px; background:var(--white); border-radius:12px; border:1px solid var(--border-color); text-align:left; font-size:14.5px; line-height:1.6;">
                        ${transcriptHtml}
                        ${listenState.answered && item.translation ? `<div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-color); font-size:12.5px; color:var(--text-light);"><b>Übersetzung:</b> ${escapeHtml(item.translation)}</div>` : ''}
                    </div>
                </div>

                <!-- Question & Options -->
                <div style="font-size:17px; font-weight:800; color:var(--primary-dark); margin-bottom:14px;">
                    ❓ ${escapeHtml(item.question)}
                </div>

                <div class="adaptive-options-grid" id="hoeren-options">
                    ${item.options.map((opt, idx) => `
                        <button class="adaptive-opt-btn" onclick="window.ListeningModule.answer(${idx})">${escapeHtml(opt)}</button>
                    `).join('')}
                </div>

                <div id="hoeren-feedback" class="hidden" style="margin-top:16px; padding:14px; border-radius:12px; font-size:13.5px; line-height:1.5;"></div>

                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:18px; gap:10px; flex-wrap:wrap;">
                    <button class="btn-stroke-ctl" onclick="window.ListeningModule.prev()">← Vorherige</button>
                    <button class="btn-stroke-ctl" onclick="window.ListeningModule.reshuffle()">🔀 Neue Auswahl</button>
                    <button class="btn-stroke-ctl active" onclick="window.ListeningModule.next()">Nächste Übung →</button>
                </div>
            </div>
        `;
    }

    function setMode(mode) {
        stopAudio();
        listenState.mode = mode;
        renderListeningTab(true);
    }

    function setRate(rate) {
        listenState.rate = rate;
        renderListeningTab(false);
        playCurrent();
    }

    function toggleTranscript() {
        listenState.showTranscript = !listenState.showTranscript;
        const box = document.getElementById('hoeren-transcript-box');
        if (box) box.classList.toggle('hidden', !listenState.showTranscript);
        renderListeningTab(false);
    }

    function playCurrent() {
        const item = listenState.dynamicPool[listenState.currentIndex];
        if (!item) return;
        const statusEl = document.getElementById('hoeren-audio-status');
        speakListening(item.lines, { rate: listenState.rate, statusEl });
    }

    function answerCurrent(optIdx) {
        if (listenState.answered) return;
        const item = listenState.dynamicPool[listenState.currentIndex];
        if (!item) return;

        listenState.answered = true;
        listenState.sessionTotal++;
        const chosen = item.options[optIdx];
        const isCorrect = chosen === item.correct;
        if (isCorrect) listenState.sessionCorrect++;

        const buttons = document.querySelectorAll('#hoeren-options .adaptive-opt-btn');
        buttons.forEach((btn, idx) => {
            btn.disabled = true;
            if (item.options[idx] === item.correct) btn.classList.add('correct');
            else if (idx === optIdx && !isCorrect) btn.classList.add('wrong');
        });

        if (isCorrect) {
            if (typeof window.playSound === 'function') window.playSound('correct');
            if (typeof window.addXP === 'function') window.addXP(15);
            if (typeof window.incrementDailyProgress === 'function') window.incrementDailyProgress();
        } else {
            if (typeof window.playSound === 'function') window.playSound('wrong');
            if (typeof window.addXP === 'function') window.addXP(3);
        }

        // Report directly to Adaptive Learning System
        if (window.AdaptiveLearning && typeof window.AdaptiveLearning.recordAttempt === 'function') {
            window.AdaptiveLearning.recordAttempt('listening', getActiveLevel(), {
                id: item.id,
                prompt: item.question,
                subPrompt: `🎧 ${item.category} (${getActiveLevel()}) · ${item.situation}`,
                audio: item.lines,
                options: item.options,
                answer: item.correct,
                explanation: item.explanation,
                task: {
                    prompt: item.question,
                    subPrompt: `🎧 ${item.category} (${getActiveLevel()}) · ${item.situation}`,
                    audio: item.lines,
                    options: item.options,
                    correct: item.correct,
                    explanation: item.explanation,
                    transcript: item.lines.map(l => `${l.speaker}: ${l.text}`).join(' / ')
                }
            }, isCorrect);
        }

        // Reveal transcript & explanation automatically after answering
        listenState.showTranscript = true;
        const tBox = document.getElementById('hoeren-transcript-box');
        if (tBox) {
            tBox.classList.remove('hidden');
            if (item.translation && !tBox.innerHTML.includes('Übersetzung:')) {
                tBox.innerHTML += `<div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-color); font-size:12.5px; color:var(--text-light);"><b>Übersetzung:</b> ${escapeHtml(item.translation)}</div>`;
            }
        }

        const fb = document.getElementById('hoeren-feedback');
        if (fb) {
            fb.classList.remove('hidden');
            fb.style.background = isCorrect ? '#dcfce7' : '#fee2e2';
            fb.style.color = isCorrect ? '#166534' : '#991b1b';
            fb.style.border = `1px solid ${isCorrect ? '#86efac' : '#fca5a5'}`;
            fb.innerHTML = `
                <div style="font-weight:800; margin-bottom:4px;">${isCorrect ? '✓ Richtig verstanden!' : '✕ Nicht ganz – wird im adaptiven Fehler-Repeat gespeichert.'}</div>
                ${!isCorrect ? `<div>Richtige Antwort: <b>${escapeHtml(item.correct)}</b></div>` : ''}
                ${item.explanation ? `<div style="margin-top:4px;">${escapeHtml(item.explanation)}</div>` : ''}
            `;
        }
    }

    function nextExercise() {
        stopAudio();
        if (!listenState.dynamicPool.length) return;
        listenState.currentIndex = (listenState.currentIndex + 1) % listenState.dynamicPool.length;
        listenState.answered = false;
        listenState.showTranscript = false;
        renderListeningTab(false);
    }

    function prevExercise() {
        stopAudio();
        if (!listenState.dynamicPool.length) return;
        listenState.currentIndex = (listenState.currentIndex - 1 + listenState.dynamicPool.length) % listenState.dynamicPool.length;
        listenState.answered = false;
        listenState.showTranscript = false;
        renderListeningTab(false);
    }

    function reshuffleExercises() {
        stopAudio();
        renderListeningTab(true);
    }

    // =========================================================================
    // 5. EMBEDDED MINI LISTENING WIDGET FOR THE LERN-HUB STARTPAGE
    // =========================================================================
    let miniCurrentItem = null;
    let miniAnswered = false;

    function renderMiniWidget(containerId, level) {
        const el = document.getElementById(containerId);
        if (!el) return;
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const bank = LISTENING_BANK[lvl] || LISTENING_BANK.N5;
        if (!miniCurrentItem || miniCurrentItem._lvl !== lvl) {
            const pick = bank[Math.floor(Math.random() * bank.length)];
            miniCurrentItem = { ...pick, _lvl: lvl, options: shuffle(pick.options) };
            miniAnswered = false;
        }

        const item = miniCurrentItem;
        el.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <div>
                    <div style="font-weight:800; font-size:15px; color:var(--primary-dark);">🎧 ${escapeHtml(item.category)} (${lvl})</div>
                    <div style="font-size:12.5px; color:var(--text-light);">${escapeHtml(item.situation)}</div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="btn-stroke-ctl active" onclick="window.ListeningModule.playMini(1.0)">🔊 Anhören</button>
                    <button class="btn-stroke-ctl" onclick="window.ListeningModule.playMini(0.75)">🐢 Langsam</button>
                    <button class="btn-stroke-ctl" onclick="switchTab('hoeren')">Alle Übungen →</button>
                </div>
            </div>
            <div id="mini-listen-status" style="font-size:12px; color:var(--text-light); margin-bottom:10px;"></div>
            <div style="font-weight:700; font-size:14.5px; color:var(--primary-dark); margin-bottom:10px;">❓ ${escapeHtml(item.question)}</div>
            <div class="adaptive-options-grid" id="mini-listen-options">
                ${item.options.map((opt, idx) => `
                    <button class="adaptive-opt-btn" style="padding:10px 12px; font-size:13.5px;" onclick="window.ListeningModule.answerMini(${idx})">${escapeHtml(opt)}</button>
                `).join('')}
            </div>
            <div id="mini-listen-feedback" class="hidden" style="margin-top:10px; padding:10px 12px; border-radius:10px; font-size:12.5px;"></div>
        `;
    }

    function playMini(rate) {
        if (!miniCurrentItem) return;
        const statusEl = document.getElementById('mini-listen-status');
        speakListening(miniCurrentItem.lines, { rate: rate || 1.0, statusEl });
    }

    function answerMini(optIdx) {
        if (miniAnswered || !miniCurrentItem) return;
        miniAnswered = true;
        const item = miniCurrentItem;
        const chosen = item.options[optIdx];
        const isCorrect = chosen === item.correct;

        const buttons = document.querySelectorAll('#mini-listen-options .adaptive-opt-btn');
        buttons.forEach((btn, idx) => {
            btn.disabled = true;
            if (item.options[idx] === item.correct) btn.classList.add('correct');
            else if (idx === optIdx && !isCorrect) btn.classList.add('wrong');
        });

        if (isCorrect) {
            if (typeof window.playSound === 'function') window.playSound('correct');
            if (typeof window.addXP === 'function') window.addXP(12);
            if (typeof window.incrementDailyProgress === 'function') window.incrementDailyProgress();
        } else {
            if (typeof window.playSound === 'function') window.playSound('wrong');
        }

        if (window.AdaptiveLearning && typeof window.AdaptiveLearning.recordAttempt === 'function') {
            window.AdaptiveLearning.recordAttempt('listening', item._lvl, {
                id: item.id,
                prompt: item.question,
                subPrompt: `🎧 ${item.category} (${item._lvl})`,
                audio: item.lines,
                options: item.options,
                answer: item.correct,
                explanation: item.explanation
            }, isCorrect);
        }

        const fb = document.getElementById('mini-listen-feedback');
        if (fb) {
            fb.classList.remove('hidden');
            fb.style.background = isCorrect ? '#dcfce7' : '#fee2e2';
            fb.style.color = isCorrect ? '#166534' : '#991b1b';
            fb.innerHTML = `
                <b>${isCorrect ? '✓ Richtig!' : '✕ Falsch – Richtig: ' + escapeHtml(item.correct)}</b>
                <div style="margin-top:3px;">${escapeHtml(item.explanation)}</div>
                <div style="margin-top:6px;">
                    <button class="btn-stroke-ctl" style="padding:4px 10px; font-size:11.5px;" onclick="window.ListeningModule.nextMini()">Nächste Hör-Übung →</button>
                </div>
            `;
        }
    }

    function nextMini() {
        stopAudio();
        const lvl = getActiveLevel();
        const bank = LISTENING_BANK[lvl] || LISTENING_BANK.N5;
        const others = bank.filter(b => !miniCurrentItem || b.id !== miniCurrentItem.id);
        const pick = (others.length ? others : bank)[Math.floor(Math.random() * (others.length || bank.length))];
        miniCurrentItem = { ...pick, _lvl: lvl, options: shuffle(pick.options) };
        miniAnswered = false;
        renderMiniWidget('lernhub-listening-widget', lvl);
    }

    window.ListeningModule = {
        renderListeningTab,
        renderMiniWidget,
        getLevelExerciseCount,
        getRandomListeningTask,
        setMode,
        setRate,
        toggleTranscript,
        playCurrent,
        answer: answerCurrent,
        next: nextExercise,
        prev: prevExercise,
        reshuffle: reshuffleExercises,
        playMini,
        answerMini,
        nextMini
    };
})();

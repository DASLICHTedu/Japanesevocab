/**
 * JLPT Listening Module (N5, N4, N3, N2, N1) powered by JapaneseTest4You Audio Exercises
 * - Uses native HTML5 <audio> MP3 playback (works 100% WITHOUT browser TTS / speech client extensions)
 * - Includes real JLPT listening exercises (MP3 + question images + answers + PDF transcripts) for N5–N1
 * - Supports standard Exercise Sets (Exercise 01–03) AND Adaptive Listening mode (prioritizes mistakes)
 * - Full tab renderer (#view-hoeren) + embedded Lern-Hub mini widget + Adaptive Session tasks
 * - Reports all attempts directly to window.AdaptiveLearning
 *
 * Credits: All JLPT listening audio files, illustrations, and transcript PDFs are provided by
 * JapaneseTest4You (https://japanesetest4you.com/).
 */
(function () {
    'use strict';

    const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

    const JT4Y_CATEGORY_URLS = {
        N5: 'https://japanesetest4you.com/category/jlpt-n5/jlpt-n5-listening-test/',
        N4: 'https://japanesetest4you.com/category/jlpt-n4/jlpt-n4-listening-test/',
        N3: 'https://japanesetest4you.com/category/jlpt-n3/jlpt-n3-listening-test/',
        N2: 'https://japanesetest4you.com/category/jlpt-n2/jlpt-n2-listening-test/',
        N1: 'https://japanesetest4you.com/category/jlpt-n1/jlpt-n1-listening-test/'
    };

    // =========================================================================
    // 1. JAPANESETEST4YOU AUDIO EXERCISE BANK (N5 – N1, 75 REAL MP3 QUESTIONS)
    // =========================================================================
    const JT4Y_EXERCISES = {
        N5: [
            {
                setId: 'jt4y-n5-ex1',
                setTitle: 'JLPT N5 – Listening Exercise 01',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n5-listening-exercise-1/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n5-listening-1.pdf',
                questions: [
                    { id: 'jt4y-n5-1-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_1.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz1.jpg', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n5-1-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_2.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz2.jpg', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n5-1-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_3.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz3.jpg', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n5-1-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_4.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz4.jpg', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n5-1-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_5.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz5.jpg', options: ['1', '2', '3', '4'], correct: '1' }
                ]
            },
            {
                setId: 'jt4y-n5-ex2',
                setTitle: 'JLPT N5 – Listening Exercise 02',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n5-listening-exercise-2/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n5-listening-2.pdf',
                questions: [
                    { id: 'jt4y-n5-2-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_6.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz6.jpg', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n5-2-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_7.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz7.jpg', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n5-2-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_8.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz8.jpg', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n5-2-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_9.mp3', imageUrl: 'https://japanesetest4you.com/image/2007_04_listen_quiz9.jpg', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n5-2-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_10.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n5-listening-2-05.gif', options: ['1', '2', '3', '4'], correct: '4' }
                ]
            },
            {
                setId: 'jt4y-n5-ex3',
                setTitle: 'JLPT N5 – Listening Exercise 03',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n5-listening-exercise-3/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n5-listening-3.pdf',
                questions: [
                    { id: 'jt4y-n5-3-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_11.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n5-listening-3-01.gif', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n5-3-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_12.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n5-listening-3-02.gif', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n5-3-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_13.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n5-listening-3-03.gif', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n5-3-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_14.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n5-listening-3-04.gif', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n5-3-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0002/n5_1_15.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n5-listening-3-05.gif', options: ['1', '2', '3', '4'], correct: '3' }
                ]
            }
        ],
        N4: [
            {
                setId: 'jt4y-n4-ex1',
                setTitle: 'JLPT N4 – Listening Exercise 01',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n4-listening-exercise-1/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n4-listening-1.pdf',
                questions: [
                    { id: 'jt4y-n4-1-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_1.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz1.gif', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n4-1-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_2.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz2.gif', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n4-1-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_3.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz3.gif', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n4-1-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_4.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz4.gif', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n4-1-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_5.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz5.gif', options: ['1', '2', '3', '4'], correct: '4' }
                ]
            },
            {
                setId: 'jt4y-n4-ex2',
                setTitle: 'JLPT N4 – Listening Exercise 02',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n4-listening-exercise-2/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n4-listening-2.pdf',
                questions: [
                    { id: 'jt4y-n4-2-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_6.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz6.gif', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n4-2-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_7.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz7.gif', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n4-2-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_8.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz8.gif', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n4-2-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_9.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz9.gif', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n4-2-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1_10.mp3', imageUrl: 'https://japanesetest4you.com/image/2005_03_listen_quiz10.gif', options: ['1', '2', '3', '4'], correct: '1' }
                ]
            },
            {
                setId: 'jt4y-n4-ex3',
                setTitle: 'JLPT N4 – Listening Exercise 03',
                sourceUrl: 'https://japanesetest4you.com/jlpt-n4-listening-exercise-3/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n4-listening-3.pdf',
                questions: [
                    { id: 'jt4y-n4-3-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1b_1.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n4-listening-3-01.gif', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n4-3-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1b_2.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n4-listening-3-02.gif', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n4-3-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1b_3.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n4-listening-3-03.gif', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n4-3-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1b_4.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n4-listening-3-04.gif', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n4-3-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0004/n4_1b_5.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n4-listening-3-05.gif', options: ['1', '2', '3', '4'], correct: '4' }
                ]
            }
        ],
        N3: [
            {
                setId: 'jt4y-n3-ex1',
                setTitle: 'JLPT N3 – Listening Exercise 01',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n3-listening-exercise-1/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n3-listening-1.pdf',
                questions: [
                    { id: 'jt4y-n3-1-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_1.mp3', imageUrl: 'https://japanesetest4you.com/image/2010_07_listen_quiz1.png', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n3-1-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_2.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-1-02.gif', options: ['1. 400円', '2. 500円', '3. 600円', '4. 700円'], correct: '3. 600円' },
                    { id: 'jt4y-n3-1-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_3.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-1-03.gif', options: ['1. 帽子を送ります', '2. ファックスをします', '3. メールします', '4. 写真を送ります'], correct: '3. メールします' },
                    { id: 'jt4y-n3-1-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_4.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-1-04.gif', options: ['1. ラジオを聞きます', '2. 歌を歌います', '3. ラジオ局に電話します', '4. インターネットします'], correct: '4. インターネットします' },
                    { id: 'jt4y-n3-1-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_5.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-1-05.gif', options: ['1. 休みます', '2. 会議に出ます', '3. 田中さんに電話します', '4. 書類の準備をします'], correct: '3. 田中さんに電話します' }
                ]
            },
            {
                setId: 'jt4y-n3-ex2',
                setTitle: 'JLPT N3 – Listening Exercise 02',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n3-listening-exercise-2/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n3-listening-2.pdf',
                questions: [
                    { id: 'jt4y-n3-2-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_6.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-2-01.gif', options: ['1. 四時', '2. 四時半', '3. 五時', '4. 五時半'], correct: '4. 五時半' },
                    { id: 'jt4y-n3-2-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_7.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-2-02.gif', options: ['1. サッカー', '2. バスケット', '3. テニス', '4. 卓球'], correct: '4. 卓球' },
                    { id: 'jt4y-n3-2-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_8.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-2-03.gif', options: ['1. おいしい料理を食べること', '2. 子供と遊ぶこと', '3. 写真をもらうこと', '4. 日本の習慣を習うこと'], correct: '2. 子供と遊ぶこと' },
                    { id: 'jt4y-n3-2-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_9.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-2-04.gif', options: ['1. このグループの歌が好きだから。', '2. 友達がこのグループのファンだから。', '3. グループのリーダーが好きだから。', '4. グループのリーダーのポスターがほしいから。'], correct: '2. 友達がこのグループのファンだから。' },
                    { id: 'jt4y-n3-2-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1_10.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-2-05.gif', options: ['1. 虫に食べられた傷があるから。', '2. 薬を使ってしまうから。', '3. 味は普通のりんごほどよくないから。', '4. 台風で落ちてしまって、表面に傷があるから。'], correct: '4. 台風で落ちてしまって、表面に傷があるから。' }
                ]
            },
            {
                setId: 'jt4y-n3-ex3',
                setTitle: 'JLPT N3 – Listening Exercise 03',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n3-listening-exercise-3/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n3-listening-3.pdf',
                questions: [
                    { id: 'jt4y-n3-3-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1b_1.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-3-01.gif', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n3-3-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1b_2.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-3-02.gif', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n3-3-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1b_3.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-3-03.gif', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n3-3-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1b_4.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-3-04.gif', options: ['1', '2', '3'], correct: '2' },
                    { id: 'jt4y-n3-3-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0006/n3_1b_5.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n3-listening-3-05.gif', options: ['1', '2', '3'], correct: '3' }
                ]
            }
        ],
        N2: [
            {
                setId: 'jt4y-n2-ex1',
                setTitle: 'JLPT N2 – Listening Exercise 01',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n2-listening-exercise-1/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n2-listening-1.pdf',
                questions: [
                    { id: 'jt4y-n2-1-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_1.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz1.jpg', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n2-1-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_2.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz2.jpg', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n2-1-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_3.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz3.jpg', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n2-1-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_4.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz4.jpg', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n2-1-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_5.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz5.jpg', options: ['1', '2', '3', '4'], correct: '2' }
                ]
            },
            {
                setId: 'jt4y-n2-ex2',
                setTitle: 'JLPT N2 – Listening Exercise 02',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n1-listening-exercise-2-2/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n2-listening-2.pdf',
                questions: [
                    { id: 'jt4y-n2-2-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_6.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz6.jpg', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n2-2-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_7.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz7.jpg', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n2-2-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_8.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz8.jpg', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n2-2-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_9.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz9.jpg', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n2-2-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1_10.mp3', imageUrl: 'https://japanesetest4you.com/image/2009_02_listen_quiz10.jpg', options: ['1', '2', '3', '4'], correct: '4' }
                ]
            },
            {
                setId: 'jt4y-n2-ex3',
                setTitle: 'JLPT N2 – Listening Exercise 03',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n2-listening-exercise-3/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n2-listening-3.pdf',
                questions: [
                    { id: 'jt4y-n2-3-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1b_1.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n2-listening-3-01.gif', options: ['1', '2', '3', '4'], correct: '4' },
                    { id: 'jt4y-n2-3-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1b_2.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n2-listening-3-02.gif', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n2-3-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1b_3.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n2-listening-3-03.gif', options: ['1', '2', '3', '4'], correct: '2' },
                    { id: 'jt4y-n2-3-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1b_4.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n2-listening-3-04.gif', options: ['1', '2', '3', '4'], correct: '3' },
                    { id: 'jt4y-n2-3-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0001/n2_1b_5.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n2-listening-3-05.gif', options: ['1', '2', '3', '4'], correct: '3' }
                ]
            }
        ],
        N1: [
            {
                setId: 'jt4y-n1-ex1',
                setTitle: 'JLPT N1 – Listening Exercise 01',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n1-listening-exercise-1/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n1-listening-1.pdf',
                questions: [
                    { id: 'jt4y-n1-1-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_1.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-1-01.gif', options: ['1. 水の量を増やす', '2. 水の量を減らす', '3. ひりょうを増やす', '4. ひりょうを減らす'], correct: '2. 水の量を減らす' },
                    { id: 'jt4y-n1-1-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_2.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-1-02.gif', options: ['1. ゴミ袋を買う', '2. 清掃用具を買う', '3. お知らせの内容を書き足す', '4. 役所にゴミ回収を依頼する'], correct: '3. お知らせの内容を書き足す' },
                    { id: 'jt4y-n1-1-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_3.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-1-03.gif', options: ['1. パッケージのデザイン', '2. クリームの種類', '3. 一箱に入れるクッキーの量', '4. 販売価格'], correct: '2. クリームの種類' },
                    { id: 'jt4y-n1-1-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_4.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-1-04.gif', options: ['1. 一年間の契約をする', '2. 二年件の契約をする', '3. 携帯電話を買い換える', '4. 手数料を払う'], correct: '2. 二年件の契約をする' },
                    { id: 'jt4y-n1-1-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_5.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-1-05.gif', options: ['1. 野菜を収穫する', '2. 牛の世話をする', '3. 食事の準備をする', '4. 若手グループの話を聞く'], correct: '2. 牛の世話をする' }
                ]
            },
            {
                setId: 'jt4y-n1-ex2',
                setTitle: 'JLPT N1 – Listening Exercise 02',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n1-listening-exercise-2/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n1-listening-2.pdf',
                questions: [
                    { id: 'jt4y-n1-2-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_6.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-2-01.gif', options: ['1. 商品の開発', '2. 新人研修', '3. 主任研修', '4. 商品の製造'], correct: '1. 商品の開発' },
                    { id: 'jt4y-n1-2-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_7.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-2-02.gif', options: ['1. 外出するときにマスクをすること', '2. うがいと手洗いをすること', '3. 体を休めるために十分に寝ること', '4. えいようがある食事をとること'], correct: '3. 体を休めるために十分に寝ること' },
                    { id: 'jt4y-n1-2-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_8.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-2-03.gif', options: ['1. 薬品の量を間違えたこと', '2. 実験の順番を間違えたこと', '3. 温度設定をしなかったこと', '4. 温度設定をしたこと'], correct: '3. 温度設定をしなかったこと' },
                    { id: 'jt4y-n1-2-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_9.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-2-04.gif', options: ['1. すでに他社から類似の製品が出ているため', '2. 商品化に莫大な費用がかかるため', '3. 商品化に長時間かかると予想されるから', '4. 買う人が限定されると考えられるため'], correct: '1. すでに他社から類似の製品が出ているため' },
                    { id: 'jt4y-n1-2-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1_10.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-2-05.gif', options: ['1. 形が個性的なところ', '2. 色の使い方がざんしんなところ', '3. ブランド品で高級に見えるところ', '4. 値段が手ごろなところ'], correct: '1. 形が個性的なところ' }
                ]
            },
            {
                setId: 'jt4y-n1-ex3',
                setTitle: 'JLPT N1 – Listening Exercise 03',
                sourceUrl: 'https://japanesetest4you.com/japanese-language-proficiency-test-jlpt-n1-listening-exercise-3/',
                transcriptPdf: 'https://japanesetest4you.com/pdf/n1-listening-3.pdf',
                questions: [
                    { id: 'jt4y-n1-3-1', qNum: 1, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1b_1.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-3-01.gif', options: ['1. テレビコマーシャルで商品の説明をする', '2. 商品をテレビドラマに登場させる', '3. テレビコマーシャルに人気俳優を起用する', '4. バッケージを目立つデザインにする'], correct: '2. 商品をテレビドラマに登場させる' },
                    { id: 'jt4y-n1-3-2', qNum: 2, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1b_2.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-3-02.gif', options: ['1. ユニークなアイデアが出せること', '2. 皆の前で自分をアピールできること', '3. 議論の流れをふまえた意見が言えること', '4. 専門的知識に基づく意見が言えること'], correct: '3. 議論の流れをふまえた意見が言えること' },
                    { id: 'jt4y-n1-3-3', qNum: 3, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1b_3.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-3-03.gif', options: ['1. げんそうできな世界を楽しみたいから', '2. 電気代を節約したいから', '3. 省エネへの意識を持ち続けたいから', '4. 家族のきずなが深まるから'], correct: '3. 省エネへの意識を持ち続けたいから' },
                    { id: 'jt4y-n1-3-4', qNum: 4, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1b_4.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-3-04.gif', options: ['1', '2', '3', '4'], correct: '1' },
                    { id: 'jt4y-n1-3-5', qNum: 5, audioUrl: 'https://japanesetest4you.com/choukai/0008/n1_1b_5.mp3', imageUrl: 'https://japanesetest4you.com/image/jlpt-n1-listening-3-05.gif', options: ['1', '2', '3', '4'], correct: '2' }
                ]
            }
        ]
    };

    // =========================================================================
    // 2. NATIVE HTML5 AUDIO CONTROLLER (NO SPEECH EXTENSIONS REQUIRED!)
    // =========================================================================
    let activeAudioEl = null;

    function stopAudio() {
        if (activeAudioEl) {
            try {
                activeAudioEl.pause();
                activeAudioEl.currentTime = 0;
            } catch (e) {}
            activeAudioEl = null;
        }
        document.querySelectorAll('audio.jt4y-audio-el').forEach(a => {
            try { a.pause(); } catch (e) {}
        });
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (e) {}
        }
    }

    function playAudioElement(audioId, rate, statusEl) {
        const el = document.getElementById(audioId);
        if (!el) return;
        document.querySelectorAll('audio.jt4y-audio-el').forEach(a => {
            if (a !== el) {
                try { a.pause(); } catch (e) {}
            }
        });
        el.playbackRate = rate || 1.0;
        activeAudioEl = el;
        el.currentTime = 0;
        const p = el.play();
        if (p && typeof p.then === 'function') {
            p.then(() => {
                if (statusEl) statusEl.innerHTML = `🔊 Spielt Original-MP3 ab (${el.playbackRate}x) · JapaneseTest4You`;
            }).catch(() => {
                if (statusEl) statusEl.innerHTML = '▶️ Klicke auf den Play-Button im Audio-Player unten.';
            });
        }
    }

    function playUrl(url, options) {
        const opts = options || {};
        const rate = opts.rate || 1.0;
        const statusEl = opts.statusEl || null;
        stopAudio();
        try {
            const audio = new Audio(url);
            audio.playbackRate = rate;
            activeAudioEl = audio;
            if (statusEl) statusEl.innerHTML = `🔊 Lädt Original-Audio (${rate}x)...`;
            audio.onplaying = () => {
                if (statusEl) statusEl.innerHTML = `🔊 Spielt Original-MP3 ab (${rate}x) · JapaneseTest4You`;
            };
            audio.onended = () => {
                if (statusEl) statusEl.innerHTML = '✅ Wiedergabe beendet – erneut abspielbar.';
            };
            audio.onerror = () => {
                if (statusEl) statusEl.innerHTML = '⚠️ Audio konnte nicht direkt geladen werden. Öffne die Übung direkt über den Link unten.';
            };
            audio.play().catch(() => {
                if (statusEl) statusEl.innerHTML = '▶️ Bitte Play im Audio-Player anklicken.';
            });
        } catch (e) {
            if (statusEl) statusEl.innerHTML = '⚠️ Audio-Fehler.';
        }
    }

    // Legacy compatibility helper for non-listening quick vocab/kanji speak calls
    function speakCompat(input, options) {
        if (typeof input === 'string' && /^https?:\/\/.+\.(mp3|ogg|wav|m4a)/i.test(input)) {
            playUrl(input, options);
            return;
        }
        if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
            try {
                window.speechSynthesis.cancel();
                const text = Array.isArray(input) ? input.map(l => l.text).join(' ') : String(input || '');
                if (!text) return;
                const u = new SpeechSynthesisUtterance(text);
                u.lang = 'ja-JP';
                u.rate = (options && options.rate) || 1.0;
                window.speechSynthesis.speak(u);
            } catch (e) {}
        }
    }

    window.ListeningAudio = {
        playUrl,
        playAudioElement,
        speak: speakCompat,
        stop: stopAudio
    };

    // =========================================================================
    // 3. HELPERS & FLATTENING
    // =========================================================================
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

    function getAllQuestionsForLevel(level) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const sets = JT4Y_EXERCISES[lvl] || JT4Y_EXERCISES.N5;
        const flat = [];
        sets.forEach((set, setIdx) => {
            set.questions.forEach(q => {
                flat.push({
                    ...q,
                    level: lvl,
                    setIdx,
                    setId: set.setId,
                    setTitle: set.setTitle,
                    sourceUrl: set.sourceUrl,
                    transcriptPdf: set.transcriptPdf,
                    categoryUrl: JT4Y_CATEGORY_URLS[lvl]
                });
            });
        });
        return flat;
    }

    function getLevelExerciseCount(level) {
        return getAllQuestionsForLevel(level).length;
    }

    // Used by AdaptiveLearning.generateTaskForTopic('listening', ...)
    function getRandomListeningTask(level, usedIds) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const all = getAllQuestionsForLevel(lvl);
        const candidates = all.filter(q => !usedIds || !usedIds.has(q.id));
        const pick = (candidates.length ? candidates : all)[Math.floor(Math.random() * (candidates.length || all.length))];
        if (!pick) return null;
        return {
            id: pick.id,
            topic: 'listening',
            prompt: `${pick.setTitle} – Frage ${pick.qNum}`,
            subPrompt: `🎧 Höre dir die Original-Aufnahme (JLPT ${lvl}) an und wähle die richtige Antwort (1–${pick.options.length}).`,
            audioUrl: pick.audioUrl,
            imageUrl: pick.imageUrl,
            transcriptPdf: pick.transcriptPdf,
            sourceUrl: pick.sourceUrl,
            options: [...pick.options],
            correct: pick.correct,
            explanation: `Offizielle Lösung: Antwort ${pick.correct}. Quelle: JapaneseTest4You (${pick.setTitle}).`
        };
    }

    // =========================================================================
    // 4. STATE FOR #view-hoeren
    // =========================================================================
    const listenState = {
        mode: 'sets',      // 'sets' | 'adaptive'
        selectedSetIdx: 0, // 0, 1, 2
        currentIndex: 0,
        rate: 1.0,
        answered: false,
        pool: [],
        sessionCorrect: 0,
        sessionTotal: 0,
        _lastLevel: null
    };

    function buildPool(level) {
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const sets = JT4Y_EXERCISES[lvl] || JT4Y_EXERCISES.N5;

        if (listenState.mode === 'adaptive') {
            const all = getAllQuestionsForLevel(lvl);
            const mistakeIds = new Set();
            if (window.AdaptiveLearning && typeof window.AdaptiveLearning.getMistakeItems === 'function') {
                window.AdaptiveLearning.getMistakeItems(lvl)
                    .filter(m => m.topic === 'listening')
                    .forEach(m => mistakeIds.add(m.id));
            }
            const prioritized = all.filter(q => mistakeIds.has(q.id)).map(q => ({ ...q, isMistakeRepeat: true }));
            const rest = shuffle(all.filter(q => !mistakeIds.has(q.id)));
            return [...prioritized, ...rest];
        }

        const safeIdx = Math.max(0, Math.min(sets.length - 1, listenState.selectedSetIdx));
        listenState.selectedSetIdx = safeIdx;
        const set = sets[safeIdx];
        return set.questions.map(q => ({
            ...q,
            level: lvl,
            setIdx: safeIdx,
            setId: set.setId,
            setTitle: set.setTitle,
            sourceUrl: set.sourceUrl,
            transcriptPdf: set.transcriptPdf,
            categoryUrl: JT4Y_CATEGORY_URLS[lvl]
        }));
    }

    // =========================================================================
    // 5. FULL LISTENING TAB RENDERER (#view-hoeren)
    // =========================================================================
    function renderListeningTab(resetPool) {
        const container = document.getElementById('hoeren-content');
        if (!container) return;

        const level = getActiveLevel();
        const sets = JT4Y_EXERCISES[level] || JT4Y_EXERCISES.N5;

        if (resetPool || !listenState.pool.length || listenState._lastLevel !== level) {
            if (listenState._lastLevel !== level) {
                listenState.selectedSetIdx = 0;
            }
            listenState._lastLevel = level;
            listenState.pool = buildPool(level);
            listenState.currentIndex = 0;
            listenState.answered = false;
        }

        const item = listenState.pool[listenState.currentIndex];
        const catUrl = JT4Y_CATEGORY_URLS[level];

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
                <div>
                    <h1 style="margin-bottom:4px;">🎧 JLPT ${level} Hörverständnis</h1>
                    <p class="subtitle" style="margin-bottom:0;">Original-MP3 Audio-Übungen für alle JLPT-Level (N5–N1) – funktioniert direkt im Browser ohne Sprach-Client-Extensions.</p>
                </div>
                <span class="adaptive-pill" style="background:#dcfce7; color:#166534;">🎵 Echtes MP3-Audio · Kein TTS nötig</span>
            </div>

            <!-- Adaptive Category Banner Placeholder -->
            <div id="adaptive-banner-hoeren"></div>

            <!-- Level Quick-Selector -->
            <div style="display:flex; gap:8px; margin-bottom:14px; flex-wrap:wrap;">
                ${LEVELS.map(l => `
                    <button class="hub-lvl-pill ${l === level ? 'active' : ''}" onclick="selectLevel('${l}', true)">
                        <b>JLPT ${l}</b> <span style="opacity:0.75;">(${getLevelExerciseCount(l)})</span>
                    </button>
                `).join('')}
            </div>

            <!-- Mode Tabs -->
            <div class="kana-hub-tabs" style="margin-bottom:14px;">
                <button class="kana-hub-tab ${listenState.mode === 'sets' ? 'active' : ''}" onclick="window.ListeningModule.setMode('sets')">🎧 JapaneseTest4You Übungen</button>
                <button class="kana-hub-tab ${listenState.mode === 'adaptive' ? 'active' : ''}" onclick="window.ListeningModule.setMode('adaptive')">🧠 Adaptives Hören (Fehler-Fokus)</button>
            </div>

            ${listenState.mode === 'sets' ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:16px;">
                    ${sets.map((s, idx) => `
                        <button class="btn-stroke-ctl ${listenState.selectedSetIdx === idx ? 'active' : ''}" onclick="window.ListeningModule.selectSet(${idx})">
                            Exercise 0${idx + 1} (${s.questions.length} Fragen)
                        </button>
                    `).join('')}
                </div>
            ` : ''}

            ${item ? renderExerciseCardHtml(item, level) : '<div class="hub-card">Keine Übungen verfügbar.</div>'}

            <!-- Credits Box -->
            <div class="hub-card" style="margin-top:18px; padding:16px 20px; background:var(--subtle-bg); border:1px solid var(--border-color);">
                <div style="font-size:13px; font-weight:800; color:var(--primary-dark); margin-bottom:6px;">
                    🙏 Credits &amp; Quellenangabe – JapaneseTest4You
                </div>
                <p style="font-size:12.5px; color:var(--text-light); line-height:1.55; margin-bottom:10px;">
                    Alle JLPT-Hörverständnis-Audiodateien (MP3), Aufgaben-Illustrationen und Transkript-PDFs für die Level N5 bis N1 stammen von
                    <a href="https://japanesetest4you.com/" target="_blank" rel="noopener noreferrer" style="color:var(--accent-pink); font-weight:700; text-decoration:underline;">JapaneseTest4You (japanesetest4you.com)</a>.
                    Vielen Dank an JapaneseTest4You für diese großartigen kostenlosen JLPT-Übungsmaterialien!
                </p>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <a href="${catUrl}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none; font-size:12px;">
                        🔗 Alle JLPT ${level} Listening Tests auf JapaneseTest4You ↗
                    </a>
                    ${item ? `
                        <a href="${item.sourceUrl}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none; font-size:12px;">
                            🌐 Original-Übungsseite ↗
                        </a>
                        <a href="${item.transcriptPdf}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none; font-size:12px;">
                            📄 Transkript (PDF) ↗
                        </a>
                    ` : ''}
                </div>
            </div>
        `;

        if (window.AdaptiveLearning && typeof window.AdaptiveLearning.renderCategoryBanner === 'function') {
            window.AdaptiveLearning.renderCategoryBanner('hoeren');
        }
    }

    function renderExerciseCardHtml(item, level) {
        const total = listenState.pool.length;
        const audioId = 'jt4y-main-audio';

        return `
            <div class="hub-card" style="padding:22px;">
                <!-- Header row -->
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                        <span class="adaptive-pill" style="background:var(--badge-blue-bg); color:var(--badge-blue-text);">
                            ${escapeHtml(item.setTitle)} · Frage ${item.qNum}
                        </span>
                        ${item.isMistakeRepeat ? `<span class="adaptive-pill" style="background:#fee2e2; color:#b91c1c;">🔁 Fehler-Repeat</span>` : ''}
                    </div>
                    <span style="font-size:12.5px; font-weight:700; color:var(--text-light);">
                        Aufgabe ${listenState.currentIndex + 1} / ${total} · Treffer: ${listenState.sessionCorrect}/${listenState.sessionTotal}
                    </span>
                </div>

                <!-- Question Navigator Pills -->
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:16px;">
                    ${listenState.pool.map((q, idx) => `
                        <button class="btn-stroke-ctl ${idx === listenState.currentIndex ? 'active' : ''}"
                                style="padding:5px 11px; font-size:12px;"
                                onclick="window.ListeningModule.jumpTo(${idx})">
                            ${listenState.mode === 'sets' ? `Frage ${q.qNum}` : `#${idx + 1}`}
                        </button>
                    `).join('')}
                </div>

                <!-- Native HTML5 MP3 Player Box -->
                <div style="background:var(--subtle-bg); border:1px solid var(--border-color); border-radius:16px; padding:18px; text-align:center; margin-bottom:18px;">
                    <div style="display:flex; align-items:center; justify-content:center; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
                        <button class="duo-audio-btn" style="width:62px; height:62px; font-size:26px; margin:0;"
                                onclick="window.ListeningModule.playCurrent()" title="Original-MP3 abspielen">▶️</button>
                        <audio id="${audioId}" class="jt4y-audio-el" controls preload="none" referrerpolicy="no-referrer"
                               src="${escapeHtml(item.audioUrl)}"
                               style="flex:1; min-width:220px; max-width:440px; height:42px; border-radius:10px;"
                               onplay="this.playbackRate=${listenState.rate};">
                            Dein Browser unterstützt das HTML5-Audio-Element nicht.
                        </audio>
                    </div>

                    <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                        <button class="btn-stroke-ctl ${listenState.rate === 0.75 ? 'active' : ''}" onclick="window.ListeningModule.setRate(0.75)">🐢 0.75x</button>
                        <button class="btn-stroke-ctl ${listenState.rate === 1.0 ? 'active' : ''}" onclick="window.ListeningModule.setRate(1.0)">▶️ 1.0x Normal</button>
                        <button class="btn-stroke-ctl ${listenState.rate === 1.15 ? 'active' : ''}" onclick="window.ListeningModule.setRate(1.15)">⚡ 1.15x</button>
                        <button class="btn-stroke-ctl ${listenState.rate === 1.25 ? 'active' : ''}" onclick="window.ListeningModule.setRate(1.25)">🚀 1.25x</button>
                        <a href="${escapeHtml(item.transcriptPdf)}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none;">
                            📄 Transkript (PDF) ↗
                        </a>
                    </div>
                    <div id="hoeren-audio-status" style="font-size:12px; color:var(--text-light); min-height:16px;">
                        Klicke auf ▶️ oder nutze den Player oben, um die JLPT ${level} Aufnahme anzuhören.
                    </div>
                </div>

                <!-- Question Illustration / Visual Choices -->
                ${item.imageUrl ? `
                    <div style="background:#ffffff; border:1px solid var(--border-color); border-radius:14px; padding:12px; text-align:center; margin-bottom:18px;">
                        <img src="${escapeHtml(item.imageUrl)}"
                             alt="${escapeHtml(item.setTitle)} Frage ${item.qNum}"
                             referrerpolicy="no-referrer"
                             style="max-width:100%; max-height:360px; height:auto; border-radius:8px; display:inline-block;"
                             onerror="this.parentElement.innerHTML='<div style=\\'color:#64748b;font-size:12.5px;padding:10px;\\'>🖼️ Bild konnte nicht geladen werden – öffne die <a href=\\'${escapeHtml(item.sourceUrl)}\\' target=\\'_blank\\'>Original-Übungsseite ↗</a>.</div>';" />
                    </div>
                ` : ''}

                <!-- Answer Options -->
                <div style="font-size:15.5px; font-weight:800; color:var(--primary-dark); margin-bottom:12px;">
                    ❓ Wähle die richtige Antwort (JLPT ${level} · Frage ${item.qNum}):
                </div>

                <div class="adaptive-options-grid" id="hoeren-options">
                    ${item.options.map((opt, idx) => `
                        <button class="adaptive-opt-btn" onclick="window.ListeningModule.answer(${idx})">
                            ${opt.length <= 2 ? `Antwort ${escapeHtml(opt)}` : escapeHtml(opt)}
                        </button>
                    `).join('')}
                </div>

                <div id="hoeren-feedback" class="hidden" style="margin-top:16px; padding:14px; border-radius:12px; font-size:13.5px; line-height:1.5;"></div>

                <!-- Footer Controls -->
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:18px; gap:10px; flex-wrap:wrap;">
                    <button class="btn-stroke-ctl" onclick="window.ListeningModule.prev()">← Vorherige</button>
                    <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12px; color:var(--text-light); text-decoration:underline;">
                        Quelle: JapaneseTest4You ↗
                    </a>
                    <button class="btn-stroke-ctl active" onclick="window.ListeningModule.next()">Nächste Frage →</button>
                </div>
            </div>
        `;
    }

    function setMode(mode) {
        stopAudio();
        listenState.mode = mode;
        renderListeningTab(true);
    }

    function selectSet(idx) {
        stopAudio();
        listenState.selectedSetIdx = idx;
        renderListeningTab(true);
    }

    function jumpTo(idx) {
        stopAudio();
        if (idx < 0 || idx >= listenState.pool.length) return;
        listenState.currentIndex = idx;
        listenState.answered = false;
        renderListeningTab(false);
    }

    function setRate(rate) {
        listenState.rate = rate;
        const el = document.getElementById('jt4y-main-audio');
        if (el) el.playbackRate = rate;
        renderListeningTab(false);
        playCurrent();
    }

    function playCurrent() {
        const statusEl = document.getElementById('hoeren-audio-status');
        playAudioElement('jt4y-main-audio', listenState.rate, statusEl);
    }

    function answerCurrent(optIdx) {
        if (listenState.answered) return;
        const item = listenState.pool[listenState.currentIndex];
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
                prompt: `${item.setTitle} – Frage ${item.qNum}`,
                subPrompt: `🎧 JapaneseTest4You JLPT ${getActiveLevel()}`,
                audioUrl: item.audioUrl,
                imageUrl: item.imageUrl,
                options: item.options,
                answer: item.correct,
                explanation: `Offizielle Lösung: ${item.correct} (Quelle: JapaneseTest4You)`,
                task: {
                    prompt: `${item.setTitle} – Frage ${item.qNum}`,
                    subPrompt: `🎧 Höre dir die Original-Aufnahme (JLPT ${getActiveLevel()}) an und wähle die richtige Antwort.`,
                    audioUrl: item.audioUrl,
                    imageUrl: item.imageUrl,
                    transcriptPdf: item.transcriptPdf,
                    sourceUrl: item.sourceUrl,
                    options: item.options,
                    correct: item.correct,
                    explanation: `Offizielle Lösung: ${item.correct}. Quelle: JapaneseTest4You (${item.setTitle}).`
                }
            }, isCorrect);
            if (typeof window.AdaptiveLearning.renderCategoryBanner === 'function') {
                window.AdaptiveLearning.renderCategoryBanner('hoeren');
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
                ${!isCorrect ? `<div>Offizielle Lösung: <b>${escapeHtml(item.correct)}</b></div>` : ''}
                <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
                    <a href="${escapeHtml(item.transcriptPdf)}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none; font-size:12px;">
                        📄 Transkript-PDF ansehen ↗
                    </a>
                    <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none; font-size:12px;">
                        🌐 Auf JapaneseTest4You öffnen ↗
                    </a>
                </div>
            `;
        }
    }

    function nextExercise() {
        stopAudio();
        if (!listenState.pool.length) return;
        listenState.currentIndex = (listenState.currentIndex + 1) % listenState.pool.length;
        listenState.answered = false;
        renderListeningTab(false);
    }

    function prevExercise() {
        stopAudio();
        if (!listenState.pool.length) return;
        listenState.currentIndex = (listenState.currentIndex - 1 + listenState.pool.length) % listenState.pool.length;
        listenState.answered = false;
        renderListeningTab(false);
    }

    // =========================================================================
    // 6. EMBEDDED MINI LISTENING WIDGET FOR THE LERN-HUB STARTPAGE
    // =========================================================================
    let miniCurrentItem = null;
    let miniAnswered = false;

    function renderMiniWidget(containerId, level) {
        const el = document.getElementById(containerId);
        if (!el) return;
        const lvl = LEVELS.includes(level) ? level : getActiveLevel();
        const all = getAllQuestionsForLevel(lvl);
        if (!miniCurrentItem || miniCurrentItem.level !== lvl) {
            miniCurrentItem = all[Math.floor(Math.random() * all.length)];
            miniAnswered = false;
        }

        const item = miniCurrentItem;
        el.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <div>
                    <div style="font-weight:800; font-size:15px; color:var(--primary-dark);">🎧 ${escapeHtml(item.setTitle)} · Frage ${item.qNum}</div>
                    <div style="font-size:12px; color:var(--text-light);">Echtes MP3-Audio von <a href="https://japanesetest4you.com/" target="_blank" rel="noopener noreferrer" style="color:var(--accent-pink); font-weight:700;">JapaneseTest4You</a> (kein Sprach-Client nötig)</div>
                </div>
                <button class="btn-stroke-ctl" onclick="switchTab('hoeren')">Alle ${all.length} Übungen →</button>
            </div>

            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
                <audio id="jt4y-mini-audio" class="jt4y-audio-el" controls preload="none" referrerpolicy="no-referrer"
                       src="${escapeHtml(item.audioUrl)}"
                       style="flex:1; min-width:200px; height:38px;">
                </audio>
                <a href="${escapeHtml(item.transcriptPdf)}" target="_blank" rel="noopener noreferrer" class="btn-stroke-ctl" style="text-decoration:none; font-size:11.5px;">📄 PDF</a>
            </div>

            ${item.imageUrl ? `
                <div style="background:#ffffff; border:1px solid var(--border-color); border-radius:10px; padding:8px; text-align:center; margin-bottom:10px;">
                    <img src="${escapeHtml(item.imageUrl)}" alt="Listening Frage ${item.qNum}" referrerpolicy="no-referrer"
                         style="max-width:100%; max-height:220px; height:auto; border-radius:6px;" />
                </div>
            ` : ''}

            <div class="adaptive-options-grid" id="mini-listen-options">
                ${item.options.map((opt, idx) => `
                    <button class="adaptive-opt-btn" style="padding:10px 12px; font-size:13.5px;" onclick="window.ListeningModule.answerMini(${idx})">
                        ${opt.length <= 2 ? `Antwort ${escapeHtml(opt)}` : escapeHtml(opt)}
                    </button>
                `).join('')}
            </div>
            <div id="mini-listen-feedback" class="hidden" style="margin-top:10px; padding:10px 12px; border-radius:10px; font-size:12.5px;"></div>
        `;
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
            window.AdaptiveLearning.recordAttempt('listening', item.level, {
                id: item.id,
                prompt: `${item.setTitle} – Frage ${item.qNum}`,
                subPrompt: `🎧 JapaneseTest4You JLPT ${item.level}`,
                audioUrl: item.audioUrl,
                imageUrl: item.imageUrl,
                options: item.options,
                answer: item.correct,
                explanation: `Offizielle Lösung: ${item.correct} (JapaneseTest4You)`,
                task: {
                    prompt: `${item.setTitle} – Frage ${item.qNum}`,
                    subPrompt: `🎧 Höre dir die Original-Aufnahme (JLPT ${item.level}) an und wähle die richtige Antwort.`,
                    audioUrl: item.audioUrl,
                    imageUrl: item.imageUrl,
                    transcriptPdf: item.transcriptPdf,
                    sourceUrl: item.sourceUrl,
                    options: item.options,
                    correct: item.correct,
                    explanation: `Offizielle Lösung: ${item.correct} (Quelle: JapaneseTest4You).`
                }
            }, isCorrect);
        }

        const fb = document.getElementById('mini-listen-feedback');
        if (fb) {
            fb.classList.remove('hidden');
            fb.style.background = isCorrect ? '#dcfce7' : '#fee2e2';
            fb.style.color = isCorrect ? '#166534' : '#991b1b';
            fb.innerHTML = `
                <b>${isCorrect ? '✓ Richtig!' : '✕ Falsch – Richtig: ' + escapeHtml(item.correct)}</b>
                <div style="margin-top:6px; display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <button class="btn-stroke-ctl" style="padding:4px 10px; font-size:11.5px;" onclick="window.ListeningModule.nextMini()">Nächste Hör-Übung →</button>
                    <a href="${escapeHtml(item.transcriptPdf)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px; color:inherit; text-decoration:underline;">Transkript-PDF ↗</a>
                </div>
            `;
        }
    }

    function nextMini() {
        stopAudio();
        const lvl = getActiveLevel();
        const all = getAllQuestionsForLevel(lvl);
        const others = all.filter(b => !miniCurrentItem || b.id !== miniCurrentItem.id);
        miniCurrentItem = (others.length ? others : all)[Math.floor(Math.random() * (others.length || all.length))];
        miniAnswered = false;
        renderMiniWidget('lernhub-listening-widget', lvl);
    }

    window.ListeningModule = {
        JT4Y_CATEGORY_URLS,
        JT4Y_EXERCISES,
        renderListeningTab,
        renderMiniWidget,
        getLevelExerciseCount,
        getAllQuestionsForLevel,
        getRandomListeningTask,
        setMode,
        selectSet,
        jumpTo,
        setRate,
        playCurrent,
        answer: answerCurrent,
        next: nextExercise,
        prev: prevExercise,
        answerMini,
        nextMini
    };
})();

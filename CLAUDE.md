# my-video

ヒデキさんの楽曲MV・ショート・解説動画を作る Remotion プロジェクト。
コードは `src/`、Remotion が読む素材は `public/`、作品ごとの企画・納品物は `mv/<作品名>/` に置く。

## コマンド

- プレビュー: `npm run dev`（Remotion Studio）
- レンダー: `npx remotion render src/index.ts <CompositionId> out/<名前>.mp4`
- 型チェック: `npx tsc --noEmit`（既存エラーが十数件ある。作業前後で件数が増えていないかを見る）
- ffmpeg はシステムに無い。Remotion 同梱のものを使う
- 歌の文字起こし（`.lrc` 用の時刻取り）: `node scripts/transcribe_song.mjs <音源> out/<名前>_whisper.json`（whisper.cpp とモデルは `whisper.cpp/` に入っていて git 管理外。単語ごとの時刻が出るので、歌詞と照らして `.lrc` にする）

## スキル

- `.claude/skills/remotion-lecture-video`：講義・解説動画（MathGacha 型）の組み立て。骨組み作成（`scaffold.py`）、音声の尺計測、確認用の静止画・動画の書き出し、BGMの測り方、つまずき集。新作はここから始める。

## 次の動画制作でやること

- 次に動画制作に進むときは、一度 `music/flow-mv-cutter.html`（ヒデキさんのPCの `C:\Users\hiden\my-video\music\flow-mv-cutter.html`）を使って作ってみる。まだ git に入っていないので、クラウドで使うときは先にコミットしてもらうか、PC側で開いて使う。中身を読んでから使い方を決める。

## Suno との連携（ファイル受け渡し）

Suno には公式 API／MCP が無いので、ファイルで受け渡す。Suno の操作（入力・生成・ダウンロード）はヒデキさんがやる。

1. Claude が書く：歌詞 `lyrics/<曲名>.txt`（メタタグ入り、`lyrics/白.txt` が見本）と、Title・Style・Exclude などを入れた `lyrics/<曲名>_Suno設定.txt`（`lyrics/_Suno設定テンプレート.txt` をコピーして使う）
2. ヒデキさんが Suno に貼って生成し、採用テイクを `music/<曲名>.wav`（と `.mp3`）として置く。テイクの感想は `_Suno設定.txt` の生成ログに書く
3. Claude が受け取る：尺を実測し（申告尺は当てにならない）、`.lrc`・DistroKid 用歌詞・MV 企画へ進む

## フォルダの役割

| フォルダ | 中身 | git |
|---|---|---|
| `src/<作品>/` | Remotion のコード。登録は `src/Root.tsx`（Folder で MV / Shachiku-series / Explainer / Archive-2025 に分類） | ○ |
| `public/` | Remotion が `staticFile()` で読む素材。新しい作品は `public/<slug>/` にまとめる（直下のバラ置きは旧作のもの） | テキストのみ |
| `mv/<作品名>/` | 作品ごとの企画md・Codex依頼・YouTube投稿メモ・ジャケ・サムネ・完成MP4。古い版は `_archive/` | テキストのみ |
| `shorts/<slug>/` | ショート動画の書き出しと作業ファイル | テキストのみ |
| `music/` | 曲のマスター音源（mp3/wav）、`jacket/`、`mastered/`、DistroKid入力メモ | テキストのみ |
| `lyrics/` | 歌詞（`.lrc` と DistroKid 用 `.txt`） | ○ |
| `voice/<作品>/` | VOICEVOX のセリフ音声。VOICEVOX は `voice/` 直下に書き出すので、書き出したら `voice/<作品>/` へ移す | テキストのみ |
| `photo/<作品名>/` | 生成した画像の元ファイル（Remotion は `public/photo/` 側のコピーを使う） | テキストのみ |
| `font/` | フォントの元ファイル（Remotion 用は `public/fonts/`） | テキストのみ |
| `scripts/` | 音声処理・レンダー・検証用の Python / Node スクリプト | ○ |
| `channel-art/` | チャンネルのバナー・アイコン | − |
| `out/` | レンダーの一時出力。完成したら `mv/<作品>/` へ移す。いつ消してもよい | × |

`.gitignore` で動画・音声・画像・フォントは git の管理外にしている（PC にだけある）。

## 置き場のルール

- 完成品は必ず `mv/<作品名>/` に置く。ルートや `out/` に置きっぱなしにしない
- 新しいバージョンを作ったら、古い版は `mv/<作品名>/_archive/` へ移す（最新版だけを作品フォルダ直下に残す）
- 作業用の一時ファイルは `out/` か各フォルダの `_work/` に置き、終わったら消す
- 部分プレビュー・変更点の確認用の書き出し・レイアウト案などは使い捨て。`out/` に出し、確認が済んだら消す（`mv/` には入れない）
- 消してよいものは `_to_delete/` に入れる（git 管理外）

## 作品対応表

1つの作品が場所ごとに違う名前で置かれている。迷ったらこの表を見る。

### MV

| 作品 | src | public | mv | その他 |
|---|---|---|---|---|
| 円周ラブ | `EnshuLove` | `enshu-love/` | `円周ラブ` | |
| Cosine 〜私・君＝好きの最大値!?〜 | `Cosine` | `cosine/` | `Cosine` | |
| Sine 〜僕×君＝好きの面積!?〜 | `Sine` | `sine/` | `Sine` | |
| Squared 〜僕×君＝好きの2乗!?〜 | `Squared` | `squared/` | `Squared` | |
| 恋する牛丼 | `Gyudon` | `gyudon/` | `恋する牛丼` | `voice/gyudon` |
| CIRCLE Ø | `CircleZero` | `circle-zero/` | `CIRCLE Ø` | `shorts/circle-zero` |
| Forward Glow | `ForwardGlow`, `ForwardGlowV2` | 直下の `forward-glow-*` | `Forward Glow` | `shorts/forward-glow`, `music/ForwardGlow`（15秒ごとの切り出し） |
| I close my mind | `ICloseMyMind` | `i-close-my-mind/` | `I close my mind` | `shorts/i-close-my-mind`, `photo/I close my mind` |
| Fire in my senses | `FireInMySenses` | `fire-in-my-senses/` | `Fire in my senses` | `shorts/fire-in-my-senses` |
| JiGaMe | `JiGaMe` | `photo/JiGaMe/` | `JiGaMe` | |
| I'll Find You Again | `IllFindYouAgain` | `photo/IllFindYouAgain/` | − | |
| ルミアと始まりの海 | `Lumia`, `LumiaBeginningSea` | `photo/lumia/`, `movie/` | `ルミアと始まりの海` | |
| So stupid, but so good | − | − | `So stupid, but so good` | `shorts/so-stupid-but-so-good` |
| 世界はまだ途中 | `SekaiMadaTochu`（カット表 `cuts.json`） | `sekai-mada-tochu/` | `世界はまだ途中` | `music/世界はまだ途中_完成.wav`（v6）, `scripts/sekai_mada_tochu_*.py`, `photo/世界はまだ途中` |
| 白 | `Shiro`, `Shiro/Short.tsx`（縦ショート4本） | `shiro/` | `白` | `shorts/shiro`（`scripts/render_shiro_short.cjs`）, `music/白.wav`, `music/白.mp3`, `lyrics/白.lrc`, `photo/白` |
| I'm not that strong | `ImNotThatStrong`（切替グリッチ `Glitch.tsx` の `GLITCH_HITS`）, `ImNotThatStrongFlow`（60fpsのなめらか版。絵とカメラだけ作り直し、歌詞・グリッチは元の版を使う） | `im-not-that-strong/` | `I'm not that strong` | `scripts/render_im_not_that_strong.cjs`（still / preview / full）, なめらか版は `scripts/render_im_not_that_strong_flow.cjs`（素材づくりは `scripts/ints_flow_assets.py`）, `music/I’m not that strong.wav`, `photo/I'm not that strong` |
| December Lights | `DecemberLights`（フル尺 `FullMV.tsx`＋`FullScene3D.tsx`、カット表・歌詞 `fullData.ts`、縦ショート3本 `Short.tsx`、リリース告知ショート `ShortRelease.tsx`） | `december-lights/` | `December Lights` | `shorts/december-lights`（`scripts/render_december_lights_full.cjs`）, `lyrics/December Lights.lrc` |
| 言の葉葬 | `Kotonoha`（本編は60fps。書き出し用入口 `entry.tsx`、炎は `Flame.tsx` がWebGLで描く。二番サビ頭の変身は `Awakening.tsx`。ショートは `Short.tsx`・`ShortsPack.tsx`） | `kotonoha/` | `言の葉葬` | `scripts/render_kotonoha.cjs`（still / preview / full。full は区間ごとに再開可）, 素材づくりは `scripts/kotonoha_flow_assets.py`・`scripts/kotonoha_retime.py`・`scripts/kotonoha_cracks.py`（小面のひび）, `music/言の葉葬.wav`, `lyrics/言の葉葬.lrc`, `photo/言の葉葬` |
| 二重面相 | `NijuMenso`（フル尺 `FullMV.tsx`。カットは `SecIntro.tsx`〜`SecOutro.tsx` とサビ1の `Proto.tsx`。時刻は `timeline.ts`、書き出し用入口 `entry.tsx`） | `niju-menso/` | `二重面相` | `scripts/render_niju_menso.cjs`（still / full-stills / range / full / proto。full は区間ごとに再開可）, 素材づくりは `scripts/niju_menso_assets.py`（生成動画は `public/niju-menso/clips/` に置くと差し替わる）, 波形の実測は `scripts/niju_menso_audio.py`, `music/二重面相.wav`, `lyrics/二重面相.lrc`, `photo/二重面相/layers_mv`・`phase2_stills` |
| DUETA 操作紹介ショート（曲は二重面相） | `Dueta`（縦ショート `Short.tsx`、書き出し用入口 `short-entry.tsx`） | `dueta/`（操作画面の録画） | − | `shorts/dueta` |

### 社畜シリーズ（ドット絵MV・チャンネル「ただいま正気を失い中」）

| 作品 | src | public | mv | shorts | voice |
|---|---|---|---|---|---|
| 社長、ここは地球です | `ShachoChikyu` | `photo/shacho/` | `社長ここは地球です` | `shacho-chikyu` | − |
| 課長、ここは会社です（よ） | `KachoKaisha` | `photo/kacho/` | `課長ここは会社ですよ` | `kacho-kaisha` | `課長、ここは会社です` |
| ウェルカム・トゥ・ザ・社畜！ | `ShachikuWelcome` | `photo/shachiku/` | `ウェルカムトゥザ社畜` | − | `ウェルカムトゥザ社畜` |
| 部長、ここは地上です！ | `BuchoChijo` | `photo/bucho/` | `部長ここは地上です` | `bucho-chijo` | `部長ここは地上です` |
| 軽トラのおじさん | `KeitoraOjisan` | `photo/keitora/` | `軽トラのおじさん` | `keitora-ojisan` | `軽トラのおじさん` |

### 解説動画（急に詳しくなりたいチャンネル）

| 作品 | src | public | mv | voice |
|---|---|---|---|---|
| ピラミッド（第1弾） | `Pyramid`（台本・データ）, `PyramidFull`, `PyramidPrevis` | `audio/pyramid/`, `photo/pyramid*/` | `ピラミッド` | `pyramid` |
| ピラミッド2 | `Pyramid2`（台本・データ）, `Pyramid2Full` | `audio/pyramid2/`, `photo/pyramid2-anime/` | `ピラミッド2` | `pyramid2` |
| 鎌倉（プリビズ） | `KamakuraPrevis` | `audio/`（`scripts/generate_kamakura_audio.cjs`） | `鎌倉` | − |
| 数学講義 確率と統計 #1「1%のガチャ、100回引けば当たる？」 | `MathGacha`（台本・データ）, `MathGachaFull`（3D＋2D） | `audio/mathgacha/`, `music/mathgacha/`, `photo/math-guide/`, `photo/math-gacha/` | `MathGacha` | `MathGacha`（元は `voice/MathGacha`） |
| エアコンの仕組み | `Aircon`（調査・台本・データ）, `AirconFull`（Previs 2D/SVG） | `audio/aircon/`, `photo/pyramid-guide/`, `music/pyramid/` | `エアコン` | `aircon` |

### 語り・昔話

「地獄の一日」の続編（〇〇地獄）を作るときは、先に `mv/地獄の一日/00_シリーズ制作メモ.md` を読む（決まりごと・話の型・手順・ひな形・確認・次の題材候補）。

| 作品 | src | public | mv | その他 |
|---|---|---|---|---|
| 地獄の一日（地獄絵巻が動く語り） | `JigokuEmaki`（試作v1の描きおこし版。人物・道具 `figures.tsx`、書き出し用入口 `entry.tsx`） | `jigoku/` | `地獄の一日` | 試作v2から本物の絵を動かす方式：`scripts/jigoku_ugokue.py`（本編。still / scene / full / join）, `scripts/jigoku_koe.py`（語り。`voice/地獄の一日/`）, `scripts/jigoku_thumbnail.py`, `photo/地獄の一日/colbase/`。v1用：`scripts/render_jigoku.cjs`, `scripts/generate_jigoku_ambience.mjs` |
| 地獄の一日 鶏地獄（第2弾） | − | − | `地獄の一日 鶏地獄` | `scripts/jigoku_tori.py`（本編。土台は `jigoku_ugokue.py`）, `scripts/jigoku_tori_koe.py`（`voice/地獄の一日 鶏地獄/`）, `scripts/jigoku_tori_kaisetsu.py`（最後の解説画面をつなぐ）, `scripts/jigoku_tori_thumbnail.py`, `photo/地獄の一日/colbase/tnm_A-1546/` |
| 地獄の一日 函量所（第3弾） | − | − | `地獄の一日 函量所` | `scripts/jigoku_masu.py`（本編。土台は `jigoku_ugokue.py`）, `scripts/jigoku_masu_koe.py`（`voice/地獄の一日 函量所/`）, `scripts/jigoku_masu_kaisetsu.py`（最後の解説画面をつなぐ）, `scripts/jigoku_masu_thumbnail.py`, `photo/地獄の一日/colbase/tnm_A-1546/` |

### アーカイブ（2025年〜2026年初めのリリックMV）

`src/` の `LyricVideo`（Fire in my senses 初版）・`GlitchCandy`・`WorldHateProtocol`・`Chikichihi`（知己知彼）・`Freedom`（ふりーだむ）・`OhanaBatake`（おはな ばたけ）・`Dokkoisho`（どっこいしょ）・`Poppo`（ぽっぽー）・`Seasons`・`Setsubunn`・`MahouShojoTanabe`（魔法少女田辺さん）・`NichijoTakagi`（日常の守り人、高木さん）・`HarakataNabe`（ハーカタ・ナーベの日常）。
素材は主に `public/` 直下と `public/photo/<作品>/`、元画像は `photo/<作品名>/`。
完成MP4が残っているのは `mv/ハーカタ・ナーベの日常` と `mv/日常の守り人、高木さん` だけ。

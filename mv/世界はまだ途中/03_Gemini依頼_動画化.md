# 世界はまだ途中 MV 動画化依頼（Gemini / Veo）

<!-- scripts/sekai_mada_tochu_cuts.py が src/SekaiMadaTochu/cuts.json から作ったもの。直すときは cuts.json を直して作り直す -->

`02_Midjourney依頼_静止画.md` で作った静止画を1枚ずつ Gemini（Veo）に入れて、8秒の動画にする。
静止画が最初のフレームになるので、顔は静止画のまま保たれやすい。動かしている途中で顔が変わるカットは、Midjourney の動画（Animate）で作ってもよい（5秒＋延長で8秒以上にできる）

## やり方

1. Gemini アプリ（または Google Flow）で「動画」を選び、静止画 `public/sekai-mada-tochu/stills/<カット>.png` を添付
2. 下の各カットのプロンプト（共通文つき）を貼って生成。横長 16:9、8秒
3. できた mp4 を `public/sekai-mada-tochu/clips/<カット>.mp4` の名前で保存（例: `c01.mp4`）
4. `python scripts/sekai_mada_tochu_cuts.py` を実行すると、Remotion のプレビューに反映される

- 音（効果音・声）が付いてきても、MVでは消して曲だけ流すので気にしなくてよい
- 「使う秒数」より後ろはMVに入らない（カットの頭から使う）。動きの見せ場はその秒数の中に収まるように
- 生成回数が足りないときは **優先度A** から。B は静止画のまま（ゆっくりズーム）でも成り立つ
- `r1`〜`r5` は新しく作らない（ラスサビで、ほかのカットの動画の後ろ半分を使う）

### 毎回プロンプトの最後に付ける共通文

```
Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

サビのカットには、その前に次の一文も入れてある（下のプロンプトには入れ済み）

```
Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion.
```

---

## カット一覧

| カット | 時間 | 使う秒数 | 優先度 | 内容 |
|---|---|---|---|---|
| c01 | 0:00.00 | 7.5 秒 | A | 真っ白な紙。鉛筆の線がすっと地平線を引き、丘と町の輪郭が描かれていく |
| c02 | 0:07.50 | 7.5 秒 | A | 鉛筆画だけの小さな町（モノクロ）。朝。町の外は描きかけで白いまま |
| c03 | 0:15.00 | 7.6 秒 | A | ミチの部屋（鉛筆画）。壁に描きかけの地図。ミチが目を開ける |
| c04 | 0:22.62 | 3.6 秒 | A | 窓辺のミチ。外はいつもの灰色の町 |
| c05 | 0:26.24 | 2.9 秒 | B | 町を囲む鉛筆の壁。その向こうにだけ、かすかに色の光 |
| c06 | 0:29.10 | 2.8 秒 | A | 地図で折った紙の鳥が窓から飛び込む。通った跡に色が弾ける |
| c07 | 0:31.90 | 3.1 秒 | A | ミチの目のアップ。瞳に色が映り、髪に色が流れ込む |
| c08 | 0:34.98 | 5.7 秒 | A | 紙の鳥を広げると地図。描いてある所の先に、白い空白がまた現れる |
| c09 | 0:40.72 | 5.8 秒 | A | 階段を駆け下りて外へ。踏んだ所から色がつく |
| c10 | 0:46.54 | 3.0 秒 | B | 十字路の道しるべ。どの札も真っ白。ミチは胸に手を当てて選ぶ |
| c11 | 0:49.58 | 5.7 秒 | A | 町のはずれの、地面に引かれた鉛筆の線。助走して跳ぶ |
| c12 | 0:55.30 | 4.2 秒 | A | 線の向こうに着地。そこは一面の色の草原。風 |
| c13 | 0:59.52 | 2.9 秒 | A | 【ドーン】足元から花が一斉に咲き広がる。俯瞰 |
| c14 | 1:02.44 | 3.2 秒 | A | 丘の上で手をかざす。遠くに浮かぶ島々 |
| c15 | 1:05.62 | 2.8 秒 | A | 大きな光るたんぽぽの綿毛に指で触れる |
| c16 | 1:08.44 | 3.5 秒 | A | 崖沿いの道を紙の鳥と並んで走る |
| c17 | 1:11.92 | 2.3 秒 | A | 【ドーン】超ロング。行く手の地平が、巨大な鉛筆の線でいま描かれている最中 |
| c18 | 1:14.20 | 2.9 秒 | A | ミチのアップ。輪郭の一部がまだ鉛筆の線のまま。笑う |
| c19 | 1:17.12 | 6.6 秒 | A | 崖のてっぺんに着く。その先の空が水彩で塗られていく |
| c20 | 1:23.76 | 5.4 秒 | B | 奥へ走っていく背中。紙の鳥がついていく |
| c21 | 1:29.12 | 5.5 秒 | A | 積み上げられた灰色の石壁（札はどれも白紙）が紙くずになって崩れる |
| c22 | 1:34.66 | 5.8 秒 | A | ふり返ると、消しゴムの跡だらけの足跡から花が咲いている |
| c23 | 1:40.50 | 5.5 秒 | B | 砂漠を真っ直ぐ横切る定規の線と柵。向こう側を見つめる |
| c24 | 1:45.98 | 6.2 秒 | A | 線をまたいで霧の中へ。手の中の紙の鳥が灯りになる |
| c25 | 1:52.22 | 5.6 秒 | A | 線で描かれた急な階段をのぼる。下に、鉛筆画のままの昨日のミチが立ち止まっている |
| c26 | 1:57.80 | 7.9 秒 | A | 水たまりに映るいろんな未来の自分。笑って高い所から跳ぶ |
| c27 | 2:05.73 | 2.4 秒 | A | 【ドン】夜。巨大になった紙の鳥の背に乗って飛ぶ。星が点で打たれていく |
| c28 | 2:08.10 | 3.1 秒 | A | 眼下に紙灯籠の街。光が川のように流れる |
| c29 | 2:11.22 | 2.8 秒 | A | 鉛筆の点の星に手を伸ばすと、ぱっと光る |
| c30 | 2:14.06 | 3.5 秒 | A | スピード線。どんどん加速 |
| c31 | 2:17.57 | 5.1 秒 | A | 【ドーン】谷の手前で飛び降り、鉛筆で空中に光の橋を描きながら走って渡る |
| c32 | 2:22.70 | 6.7 秒 | A | 山頂で両手を上げる。その先にもっと広い、描きかけの地平 |
| c33 | 2:29.36 | 6.6 秒 | B | 季節の早回し①：季節がめぐる道（春→夏） |
| c34 | 2:35.96 | 6.7 秒 | B | 季節の早回し②：秋→冬。雪になる |
| c35 | 2:42.62 | 6.4 秒 | A | 嵐。紙と墨が吹き荒れる中、ミチが一歩も引かずに立つ（重いハーフタイム） |
| c36 | 2:48.98 | 5.8 秒 | A | 地図を破って描き直す。色が何度も塗り替わる |
| c37 | 2:54.82 | 5.6 秒 | A | 体の半分は鉛筆画、半分は色のミチ。カメラが回り込む |
| c38 | 3:00.42 | 5.0 秒 | A | 世界の果て。描かれた地面がそこで終わり、先は真っ白。小さなミチ |
| c39 | 3:05.42 | 6.1 秒 | B | 白を見つめる横顔。紙の鳥がそっと肩にとまる |
| c40 | 3:11.48 | 5.9 秒 | A | 白の中へ一歩。足元から色がにじんで広がる |
| c41 | 3:17.42 | 8.0 秒 | A | 白の中を走り出す。一歩ごとに地面が描かれていく |
| c42 | 3:25.42 | 2.6 秒 | A | 走るミチの周りで、森や街が一気に立ち上がる |
| c43 | 3:28.02 | 3.1 秒 | A | 空を見上げると、空も描かれていく |
| c44 | 3:31.12 | 2.8 秒 | A | 手のひらに光る紙の鳥 |
| c45 | 3:33.96 | 3.4 秒 | A | 溜め。走るミチに全部の光が吸い込まれていく |
| c46 | 3:37.40 | 5.1 秒 | A | 【ドーン】色の大爆発。白かった所が全部、鮮やかな世界になる。カメラは空へ |
| r1 | 3:42.54 | − | 再利用 | c16 の 3.5 秒目から 3.7 秒 |
| r2 | 3:46.20 | − | 再利用 | c17 の 3.0 秒目から 2.6 秒 |
| r3 | 3:48.76 | − | 再利用 | c31 の 5.0 秒目から 2.7 秒 |
| r4 | 3:51.46 | − | 再利用 | c27 の 3.0 秒目から 3.2 秒 |
| r5 | 3:54.66 | − | 再利用 | c42 の 3.0 秒目から 3.2 秒 |
| c47 | 3:57.84 | 6.2 秒 | B | 夕焼けの丘を走り抜ける。紙の鳥と |
| c48 | 4:04.00 | 5.0 秒 | A | 崖のふちに座って、スケッチブックの白いページを開く |
| c49 | 4:09.02 | 4.3 秒 | A | 引いていくと、世界全体が描きかけの地図。ミチが次の線を引く |
| c50 | 4:13.32 | 8.0 秒 | A | ミチのアップ。こちらを見て笑う。タイトルを重ねる |

### c01（0:00.00 「Oh-oh-oh／We're still on our way!」／使う秒数 7.5 秒／優先度 A）

入力画像: `stills/c01.png` → 保存: `clips/c01.mp4`

```
Slow push-in. An invisible pencil keeps drawing: graphite lines race along the horizon and sketch more hills, roofs and a church tower. Faint eraser dust drifts. Calm, magical. Animate the input image. Keep the art style and composition exactly as in the image for the whole clip. No people or characters appear. Keep the graphite pencil drawing look on paper, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c02（0:07.50 （歌なし）／使う秒数 7.5 秒／優先度 A）

入力画像: `stills/c02.png` → 保存: `clips/c02.mp4`

```
Slow aerial drift over the sketched town. Tiny sketched birds flap across, chimney smoke drawn as moving pencil curls. Everything stays monochrome pencil. Animate the input image. Keep the art style and composition exactly as in the image for the whole clip. No people or characters appear. Keep the graphite pencil drawing look on paper, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c03（0:15.00 （歌なし）／使う秒数 7.6 秒／優先度 A）

入力画像: `stills/c03.png` → 保存: `clips/c03.mp4`

```
Michi slowly opens her eyes and sits up, stretching, the camera dollies sideways past the half-blank map on the wall. Dust motes in the window light. The room stays a monochrome graphite pencil drawing for the whole clip, no color appears; only the girl is in color. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c04（0:22.62 「当たり前だと思っていた」／使う秒数 3.6 秒／優先度 A）

入力画像: `stills/c04.png` → 保存: `clips/c04.mp4`

```
Gentle breeze moves Michi's hair, she puffs out her cheeks, drums her fingers on the frame and leans further out, the camera slowly pulls back from the window. The town outside stays monochrome gray pencil drawing for the whole clip, no color appears in the town. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c05（0:26.24 「小さな世界のその外に」／使う秒数 2.9 秒／優先度 B）

入力画像: `stills/c05.png` → 保存: `clips/c05.mp4`

```
Slow zoom toward the horizon, the thin band of color beyond the wall shimmers and pulses like a sunrise. Everything except that faint band of light stays monochrome gray pencil. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c06（0:29.10 「知らない色が溢れていた」／使う秒数 2.8 秒／優先度 A）

入力画像: `stills/c06.png` → 保存: `clips/c06.mp4`

```
The map-paper origami bird swoops through the window toward camera, a trail of liquid watercolor color bursts behind it and splashes over the pencil walls, which turn colored where the paint lands. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c07（0:31.90 「昨日までの僕も知らずに」／使う秒数 3.1 秒／優先度 A）

入力画像: `stills/c07.png` → 保存: `clips/c07.mp4`

```
Extreme close-up: color blooms through Michi's irises, her pupils widen, soft color flows down her long straight hair like ink in water, the fluffy trim of her hood glows warm, a small smile forms. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c08（0:34.98 「答えをひとつ見つけるたび／新しい疑問が顔を出す」／使う秒数 5.7 秒／優先度 A）

入力画像: `stills/c08.png` → 保存: `clips/c08.mp4`

```
As Michi traces a route on the map with her pencil, the route fills with color, and new blank areas appear unfolding at the edges of the map as if the paper keeps growing. The map then refolds itself into the bird and lifts off. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c09（0:40.72 「終わりのないこの繰り返しが／たまらなく愛おしいんだ」／使う秒数 5.8 秒／優先度 A）

入力画像: `stills/c09.png` → 保存: `clips/c09.mp4`

```
Tracking shot running with Michi down the stairs, every footstep splashes color into the pencil street and the color spreads up the walls behind her. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c10（0:46.54 「正解なんていらないさ」／使う秒数 3.0 秒／優先度 B）

入力画像: `stills/c10.png` → 保存: `clips/c10.mp4`

```
The blank signpost boards slowly spin in the wind, Michi opens her eyes and turns toward the path the bird is circling. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c11（0:49.58 「心が動くその方へ／まだ何も知らないことが」／使う秒数 5.7 秒／優先度 A）

入力画像: `stills/c11.png` → 保存: `clips/c11.mp4`

```
Low tracking shot: Michi sprints and leaps over the pencil line, slow motion at the top of the jump, her hair and hoodie flying. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c12（0:55.30 「こんなにも嬉しいんだ！」／使う秒数 4.2 秒／優先度 A）

入力画像: `stills/c12.png` → 保存: `clips/c12.mp4`

```
Michi lands and the grass ripples outward in a wave of wind, flower petals lift, camera rises slightly as she looks up at the sky. The wind settles to stillness at the very end. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c13（0:59.52 「もっと知りたい　知らない世界」／使う秒数 2.9 秒／優先度 A）

入力画像: `stills/c13.png` → 保存: `clips/c13.mp4`

```
Explosive bloom: a shockwave of flowers bursts outward from Michi's feet across the whole meadow, camera rapidly rises upward. High energy. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c14（1:02.44 「もっと見てみたい　見えない未来」／使う秒数 3.2 秒／優先度 A）

入力画像: `stills/c14.png` → 保存: `clips/c14.mp4`

```
Slow arc around Michi on the hilltop; in the distance the floating islands fill in with color as she looks. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c15（1:05.62 「もっと触れたい　消えない期待」／使う秒数 2.8 秒／優先度 A）

入力画像: `stills/c15.png` → 保存: `clips/c15.mp4`

```
Michi touches the giant dandelion and hundreds of glowing seeds burst into the air and float upward around her. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c16（1:08.44 「もっと遠くまで　この心で」／使う秒数 3.5 秒／優先度 A）

入力画像: `stills/c16.png` → 保存: `clips/c16.mp4`

```
Fast side tracking shot, Michi running with the bird beside her, grass whipping past in the foreground, accelerating. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c17（1:11.92 「世界はまだ途中なんだ！」／使う秒数 2.3 秒／優先度 A）

入力画像: `stills/c17.png` → 保存: `clips/c17.mp4`

```
The camera slowly pushes forward from behind Michi, keeping her fully in frame at about the same size, as gigantic pencil lines sweep across the horizon drawing new mountains and color floods in behind them. The camera never passes through or in front of her. Grand and exhilarating. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c18（1:14.20 「僕らもまだ途中なんだ！」／使う秒数 2.9 秒／優先度 A）

入力画像: `stills/c18.png` → 保存: `clips/c18.mp4`

```
The sketched edges of Michi's hair flutter and slowly fill with color, she laughs and turns her head toward the horizon. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c19（1:17.12 「辿り着いたその場所から／また新しい空が始まる」／使う秒数 6.6 秒／優先度 A）

入力画像: `stills/c19.png` → 保存: `clips/c19.mp4`

```
Huge invisible brush strokes paint the sky from left to right in sunrise colors, light washes over Michi, she raises both arms. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c20（1:23.76 「Never stop, never fade／We're still on our way!」／使う秒数 5.4 秒／優先度 B）

入力画像: `stills/c20.png` → 保存: `clips/c20.mp4`

```
Camera follows behind Michi then slows down and lets her run off into the distance along the winding road. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c21（1:29.12 「積み上げてきた常識が／音を立てて崩れていく」／使う秒数 5.5 秒／優先度 A）

入力画像: `stills/c21.png` → 保存: `clips/c21.mp4`

```
The towering walls crumble from the top, the stone blocks turn into crumpled paper as they fall and blow away like leaves, revealing a colorful landscape behind. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c22（1:34.66 「間違いだらけの足跡も／今では僕を彩っている」／使う秒数 5.8 秒／優先度 A）

入力画像: `stills/c22.png` → 保存: `clips/c22.mp4`

```
Flowers grow up from the smudged footprints one after another toward Michi, she watches with a soft smile. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c23（1:40.50 「誰かが描いた境界線／その向こうには何がある？」／使う秒数 5.5 秒／優先度 B）

入力画像: `stills/c23.png` → 保存: `clips/c23.mp4`

```
Slow push toward Michi at the line, wind blows sand across the ink line, the fog on the other side swirls invitingly. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c24（1:45.98 「知らずに通り過ぎるくらいなら／迷いながらでも進みたい」／使う秒数 6.2 秒／優先度 A）

入力画像: `stills/c24.png` → 保存: `clips/c24.mp4`

```
Close on the glowing paper bird in her hands, then racks focus to Michi as she takes a step forward into the fog and the fog parts a little ahead of her. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c25（1:52.22 「限界なんて知らないさ／昨日の僕が決めただけ」／使う秒数 5.6 秒／優先度 A）

入力画像: `stills/c25.png` → 保存: `clips/c25.mp4`

```
Michi climbs the line staircase upward, the camera tilts down to the grey sketched past self, which slowly fades away like an erased drawing. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c26（1:57.80 「まだ何者でもないことが／こんなにも楽しいんだ！」／使う秒数 7.9 秒／優先度 A）

入力画像: `stills/c26.png` → 保存: `clips/c26.mp4`

```
The reflections in the water shift between different future versions of Michi, then she laughs and jumps off the top into open sky; the shot ends with her mid-air and a moment of stillness. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c27（2:05.73 「もっと知りたい　知らない世界」／使う秒数 2.4 秒／優先度 A）

入力画像: `stills/c27.png` → 保存: `clips/c27.mp4`

```
Michi lands on the giant paper bird's back and it surges forward through the night sky, stars pop into existence around them. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c28（2:08.10 「もっと見てみたい　見えない未来」／使う秒数 3.1 秒／優先度 A）

入力画像: `stills/c28.png` → 保存: `clips/c28.mp4`

```
Flying over the lantern city, lanterns rise up from the streets toward the camera. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c29（2:11.22 「もっと触れたい　消えない期待」／使う秒数 2.8 秒／優先度 A）

入力画像: `stills/c29.png` → 保存: `clips/c29.mp4`

```
Michi's fingertip touches the pencil dot and it ignites into a bright star, light ripples outward across the sky. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c30（2:14.06 「もっと遠くまで　この心で」／使う秒数 3.5 秒／優先度 A）

入力画像: `stills/c30.png` → 保存: `clips/c30.mp4`

```
Extreme speed: the bird dives, clouds streak past, camera shakes slightly, building to a peak. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c31（2:17.57 「世界はまだ途中なんだ！／僕らもまだ途中なんだ！」／使う秒数 5.1 秒／優先度 A）

入力画像: `stills/c31.png` → 保存: `clips/c31.mp4`

```
Michi sweeps her pencil and a bridge of light draws itself across the chasm, she lands on it and runs across as it keeps forming under each step. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c32（2:22.70 「夢が叶うその瞬間も／次の物語の始まり」／使う秒数 6.7 秒／優先度 A）

入力画像: `stills/c32.png` → 保存: `clips/c32.mp4`

```
Camera cranes up and over Michi to reveal the enormous unfinished world beyond the summit, she drops her arms and laughs in amazement. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c33（2:29.36 「Never stop, never fade／We're still on our way!」／使う秒数 6.6 秒／優先度 B）

入力画像: `stills/c33.png` → 保存: `clips/c33.mp4`

```
Time-lapse: Michi keeps walking while the seasons change around her from spring blossoms to summer green, clouds racing. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c34（2:35.96 （歌なし）／使う秒数 6.7 秒／優先度 B）

入力画像: `stills/c34.png` → 保存: `clips/c34.mp4`

```
Time-lapse: autumn leaves fall and turn into snow, the landscape whitens, Michi pulls up her fluffy-trimmed hood and keeps walking. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c35（2:42.62 「知らないことを　恥じないで／変わることを　恐れないで」／使う秒数 6.4 秒／優先度 A）

入力画像: `stills/c35.png` → 保存: `clips/c35.mp4`

```
Heavy, slow, powerful motion: gusts of paper and ink slam past Michi in half-time rhythm, colored lightning flashes, she takes one heavy step forward against the wind. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c36（2:48.98 「壊して　描いて／何度でも塗り替えて」／使う秒数 5.8 秒／優先度 A）

入力画像: `stills/c36.png` → 保存: `clips/c36.mp4`

```
Michi tears the page and throws the pieces up, the landscape behind her repaints itself in waves of different colors, the storm clouds break into light. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c37（2:54.82 「Incomplete!／Infinite!／I'm still becoming!」／使う秒数 5.6 秒／優先度 A）

入力画像: `stills/c37.png` → 保存: `clips/c37.mp4`

```
Slow 180-degree orbit around Michi, the sketch half and color half shift and trade places as the camera moves, paper scraps orbit her. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c38（3:00.42 「いつかこの命が尽きるまで」／使う秒数 5.0 秒／優先度 A）

入力画像: `stills/c38.png` → 保存: `clips/c38.mp4`

```
Very slow pull-back revealing how small Michi is at the edge of the endless white, utterly still and quiet. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c39（3:05.42 「世界の全ては見えなくて」／使う秒数 6.1 秒／優先度 B）

入力画像: `stills/c39.png` → 保存: `clips/c39.mp4`

```
The paper bird flutters down and settles on Michi's shoulder, she turns her head slightly toward it, a breath. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c40（3:11.48 「それでも明日は今日よりも」／使う秒数 5.9 秒／優先度 A）

入力画像: `stills/c40.png` → 保存: `clips/c40.mp4`

```
Michi's foot touches the white paper and color spreads out from it in a widening circle, grass and ground drawing themselves into existence. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c41（3:17.42 「少しだけ広い世界にいたい」／使う秒数 8.0 秒／優先度 A）

入力画像: `stills/c41.png` → 保存: `clips/c41.mp4`

```
Tracking shot: Michi runs faster and faster into the white, the world sketches and colors itself just ahead of her feet, building momentum. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c42（3:25.42 「もっと知りたい　知らない世界」／使う秒数 2.6 秒／優先度 A）

入力画像: `stills/c42.png` → 保存: `clips/c42.mp4`

```
Pop-up world: buildings and trees spring up from the paper ground around running Michi, fast and joyful. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c43（3:28.02 「もっと見てみたい　見えない未来」／使う秒数 3.1 秒／優先度 A）

入力画像: `stills/c43.png` → 保存: `clips/c43.mp4`

```
Camera tilts up from Michi to the sky as clouds and a rainbow paint themselves across the white. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c44（3:31.12 「もっと触れたい　消えない期待」／使う秒数 2.8 秒／優先度 A）

入力画像: `stills/c44.png` → 保存: `clips/c44.mp4`

```
The bird on her palm glows brighter, unfolds its wings and takes off toward the camera. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c45（3:33.96 「もっと遠くまで　この心で」／使う秒数 3.4 秒／優先度 A）

入力画像: `stills/c45.png` → 保存: `clips/c45.mp4`

```
All the color and light rush inward toward Michi as she runs, the background goes briefly pale, building to a peak — then hold for the drop. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c46（3:37.40 「世界はまだ途中なんだ！／僕らもまだ途中なんだ！」／使う秒数 5.1 秒／優先度 A）

入力画像: `stills/c46.png` → 保存: `clips/c46.mp4`

```
A huge shockwave of color explodes outward from Michi, the whole white world instantly fills with vivid landscape, camera launches up into the sky revealing it all. Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, punchy, exhilarating motion. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c47（3:57.84 「Never stop, never fade／We're still on our way!」／使う秒数 6.2 秒／優先度 B）

入力画像: `stills/c47.png` → 保存: `clips/c47.mp4`

```
Michi runs over the crest of the hill and slows to a stop at the top, catching her breath, the sunset glowing. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c48（4:04.00 （歌なし）／使う秒数 5.0 秒／優先度 A）

入力画像: `stills/c48.png` → 保存: `clips/c48.mp4`

```
Michi flips the sketchbook pages to a blank one, the wind ruffles the pages, she smiles and lifts her pencil. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c49（4:09.02 「世界はまだ途中だ」／使う秒数 4.3 秒／優先度 A）

入力画像: `stills/c49.png` → 保存: `clips/c49.mp4`

```
Camera pulls back higher and higher until the whole world is a single map on paper, a new pencil line extends from where tiny Michi sits. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

### c50（4:13.32 「And so am I.」／使う秒数 8.0 秒／優先度 A）

入力画像: `stills/c50.png` → 保存: `clips/c50.mp4`

```
Michi turns from the sunset to look at the camera and smiles, the wind moves her hair, then the camera slowly drifts back. Warm, happy ending. Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts. No text, no subtitles, no dialogue, no music.
```

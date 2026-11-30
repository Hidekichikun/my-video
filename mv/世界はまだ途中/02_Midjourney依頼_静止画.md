# 世界はまだ途中 MV用イラスト 生成依頼（Midjourney）

<!-- scripts/sekai_mada_tochu_cuts.py が src/SekaiMadaTochu/cuts.json から作ったもの。直すときは cuts.json を直して作り直す -->

曲「世界はまだ途中」のMVで使う静止画を、Midjourney で1カットずつ作る。
元のミチの絵を Midjourney で作ったので、同じ Midjourney で続きを作るのが顔と絵柄が一番そろう（Gemini は顔が別人になった）。
この静止画は、あとで Gemini（Veo）で8秒の動画にするための**最初のフレーム**になる。

## 最初に一度だけ

Midjourney の Web 版で、**niji** を選び、プロンプト欄の画像ボタンから **Character Reference** にミチの画像を入れておく（入れたままにしておけば、毎回入れ直さなくてよい）

- 入れる画像: `photo/世界はまだ途中/ミチ_案2_全身.webp`（正面・斜め・顔のアップが並んだ絵）
- 絵柄はシャープなアニメ（くっきりした線、すっきりした色、すらっとした等身）。3DCG やマスコットっぽくしない
- `--s 200` は、光と空気感（エモさ）を残すため。つるっとしすぎたら 100 に、エモさが足りなければ 250 に
- ミチが出ないカット（`no people` と書いたもの）は、**Character Reference の画像を外して**から作る（入れたままだとミチが出てくる）
- Character Reference の強さ（`--cw`）は 100（顔・髪・服をそろえる）。ポーズや構図まで案2に引っぱられるときは 60 くらいに下げる
- 画像のURLを `scripts/sekai_mada_tochu_cuts.py` の `MJ_CREF` に書いて実行し直すと、下のプロンプト全部に `--cref` が入る（Discord で使うとき）

## 作ったあと

1. 4枚の中から選んで、アップスケールして保存
2. `public/sekai-mada-tochu/stills/<カット>.png` の名前で保存（例: `c01.png`）
3. `03_Gemini依頼_動画化.md` の同じカットで動画にする
4. `python scripts/sekai_mada_tochu_cuts.py` を実行すると、Remotion のプレビューに反映される

- 動画にしたとき動かしやすいよう、**動きの始まりの瞬間**を描く（爆発や変化は「起こる直前〜起こり始め」）
- 画面の下から5分の1は歌詞をのせるので、ごちゃごちゃしていないものを選ぶ

---

## カット一覧

全 50 枚。


### c01. `c01.png`（0:00.00 「Oh-oh-oh／We're still on our way!」／イントロ／優先度 A）

真っ白な紙。鉛筆の線がすっと地平線を引き、丘と町の輪郭が描かれていく

**Character Reference を外す**（ミチは出ない）

```
A vast blank sheet of cream drawing paper filling the whole frame, a single graphite pencil line has just drawn a long horizon, faint sketched outlines of rolling hills and a tiny town beginning to appear along it, soft morning light, paper texture visible, almost monochrome, no people, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c02. `c02.png`（0:07.50 （歌なし）／イントロ／優先度 A）

鉛筆画だけの小さな町（モノクロ）。朝。町の外は描きかけで白いまま

**Character Reference を外す**（ミチは出ない）

```
High aerial view of a small European-Japanese hillside town drawn entirely in graphite pencil sketch on cream paper, monochrome, a low pencil-drawn wall circles the town, outside the wall the land fades into unfinished blank paper with only a few construction lines, early morning, no people, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c03. `c03.png`（0:15.00 （歌なし）／イントロ／優先度 A）

ミチの部屋（鉛筆画）。壁に描きかけの地図。ミチが目を開ける

Character Reference あり（ミチ）

```
Inside a small attic bedroom drawn in graphite pencil sketch style, monochrome except for the girl who is in soft muted color, she lies on her bed just opening her eyes, a large hand-drawn map pinned to the wall with big blank unexplored areas, a round window with morning light, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c04. `c04.png`（0:22.62 「当たり前だと思っていた」／1番Aメロ／優先度 A）

窓辺のミチ。外はいつもの灰色の町

Character Reference あり（ミチ）

```
the girl leaning on the round attic window frame, chin in her hands, looking out at the grey pencil-sketched town below, her room and the town are monochrome pencil, she is the only thing in soft color, restless and itching to go somewhere, puffing out her cheeks, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c05. `c05.png`（0:26.24 「小さな世界のその外に」／1番Aメロ／優先度 B）

町を囲む鉛筆の壁。その向こうにだけ、かすかに色の光

Character Reference あり（ミチ）

```
Wide view from the girl's window over the monochrome pencil town to its encircling sketched wall, beyond the wall on the far horizon a thin band of glowing watercolor light — gold, turquoise and pink — seeps into the blank paper sky, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c06. `c06.png`（0:29.10 「知らない色が溢れていた」／1番Aメロ／優先度 A）

地図で折った紙の鳥が窓から飛び込む。通った跡に色が弾ける

Character Reference あり（ミチ）

```
An origami bird folded from an old hand-drawn map flies in through the round window, trailing a ribbon of vivid watercolor color — gold, turquoise, coral — that splashes across the grey pencil room, the girl startled and delighted, color drops landing on her face, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c07. `c07.png`（0:31.90 「昨日までの僕も知らずに」／1番Aメロ／優先度 A）

ミチの目のアップ。瞳に色が映り、髪に色が流れ込む

Character Reference あり（ミチ）

```
Close-up of the girl's face, her bright sparkling eyes reflecting swirling watercolor colors, wonder in her expression, the color spreading from her cheeks into her pale champagne-blonde hair, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c08. `c08.png`（0:34.98 「答えをひとつ見つけるたび／新しい疑問が顔を出す」／1番Aメロ／優先度 A）

紙の鳥を広げると地図。描いてある所の先に、白い空白がまた現れる

Character Reference あり（ミチ）

```
the girl's hands unfolding the origami bird into a hand-drawn map on her desk, one route is inked in color but around it many blank white areas with tiny question-mark-shaped swirls of pencil, her pencil hovering above, warm desk lamp light mixed with morning light, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c09. `c09.png`（0:40.72 「終わりのないこの繰り返しが／たまらなく愛おしいんだ」／1番Aメロ／優先度 A）

階段を駆け下りて外へ。踏んだ所から色がつく

Character Reference あり（ミチ）

```
the girl running down a narrow pencil-sketched stone staircase street of the town, laughing, each step she lands on bursts into watercolor color — warm stone, green ivy, blue doors — leaving a colored trail behind her in the grey town, the paper bird flying ahead, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c10. `c10.png`（0:46.54 「正解なんていらないさ」／1番Bメロ／優先度 B）

十字路の道しるべ。どの札も真っ白。ミチは胸に手を当てて選ぶ

Character Reference あり（ミチ）

```
the girl standing at a crossroads at the edge of the pencil town, a wooden signpost with many arrow boards all completely blank, she has one hand on her chest and closes her eyes, the paper bird circling above one path, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c11. `c11.png`（0:49.58 「心が動くその方へ／まだ何も知らないことが」／1番Bメロ／優先度 A）

町のはずれの、地面に引かれた鉛筆の線。助走して跳ぶ

Character Reference あり（ミチ）

```
The edge of the town: a thick graphite line drawn across the ground marks where the drawn world ends, beyond it a hint of glowing color, the girl sprinting toward the line from behind, low angle, dynamic, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c12. `c12.png`（0:55.30 「こんなにも嬉しいんだ！」／1番Bメロ／優先度 A）

線の向こうに着地。そこは一面の色の草原。風

Character Reference あり（ミチ）

```
the girl landing in a vast meadow of vivid watercolor color — emerald grass, wildflowers, a huge blue sky with towering white clouds — the pencil town visible small behind her, wind blowing everything, she looks up with an open-mouthed smile, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c13. `c13.png`（0:59.52 「もっと知りたい　知らない世界」／1番サビ／優先度 A）

【ドーン】足元から花が一斉に咲き広がる。俯瞰

Character Reference あり（ミチ）

```
Top-down aerial shot of the girl standing in the meadow with arms spread, a huge ring of flowers blooming outward from her feet in every color, the bloom wave expanding to the edges of the frame, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c14. `c14.png`（1:02.44 「もっと見てみたい　見えない未来」／1番サビ／優先度 A）

丘の上で手をかざす。遠くに浮かぶ島々

Character Reference あり（ミチ）

```
the girl on a grassy hilltop shading her eyes with one hand, looking at distant floating islands with waterfalls pouring into the clouds, the far islands still half pencil sketch, half watercolor color, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c15. `c15.png`（1:05.62 「もっと触れたい　消えない期待」／1番サビ／優先度 A）

大きな光るたんぽぽの綿毛に指で触れる

Character Reference あり（ミチ）

```
Close-up of the girl's fingertip touching a giant glowing dandelion seed head as big as her, golden backlight, sparkling seeds, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c16. `c16.png`（1:08.44 「もっと遠くまで　この心で」／1番サビ／優先度 A）

崖沿いの道を紙の鳥と並んで走る

Character Reference あり（ミチ）

```
Side view of the girl running along a clifftop path above a turquoise sea, the map-paper origami bird flying right beside her, motion and speed, bright afternoon, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c17. `c17.png`（1:11.92 「世界はまだ途中なんだ！」／1番サビ／優先度 A）

【ドーン】超ロング。行く手の地平が、巨大な鉛筆の線でいま描かれている最中

Character Reference あり（ミチ）

```
Epic super-wide shot from behind tiny the girl at the cliff edge: ahead of her the land and sea are still being drawn — giant graphite construction lines sketch mountains and coastlines across the sky, with watercolor color flooding in behind the lines, sunbeams, awe, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c18. `c18.png`（1:14.20 「僕らもまだ途中なんだ！」／1番サビ／優先度 A）

ミチのアップ。輪郭の一部がまだ鉛筆の線のまま。笑う

Character Reference あり（ミチ）

```
Medium close-up of the girl smiling into the wind, the edges of her own hair and hoodie sleeves are still loose graphite sketch lines that are being filled with color, she does not mind at all, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c19. `c19.png`（1:17.12 「辿り着いたその場所から／また新しい空が始まる」／1番サビ／優先度 A）

崖のてっぺんに着く。その先の空が水彩で塗られていく

Character Reference あり（ミチ）

```
the girl standing on the top of the cliff, the sky in front of her is half blank paper and half being painted with broad wet watercolor strokes of sunrise orange, rose and blue, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c20. `c20.png`（1:23.76 「Never stop, never fade／We're still on our way!」／間奏／優先度 B）

奥へ走っていく背中。紙の鳥がついていく

Character Reference あり（ミチ）

```
the girl running away from camera down a long winding road through colorful hills toward the horizon, the origami bird following, long shadow, golden light, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c21. `c21.png`（1:29.12 「積み上げてきた常識が／音を立てて崩れていく」／2番Aメロ／優先度 A）

積み上げられた灰色の石壁（札はどれも白紙）が紙くずになって崩れる

Character Reference あり（ミチ）

```
the girl looking up at towering grey stone walls stacked like giant blocks with blank signboards, drawn in heavy pencil, oppressive scale, a crack of light in the middle, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c22. `c22.png`（1:34.66 「間違いだらけの足跡も／今では僕を彩っている」／2番Aメロ／優先度 A）

ふり返ると、消しゴムの跡だらけの足跡から花が咲いている

Character Reference あり（ミチ）

```
the girl looking back over her shoulder at a long trail of her footprints behind her on a pale paper-colored plain, the footprints are smudged eraser marks and crossed-out pencil, but from each one colorful flowers are sprouting, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c23. `c23.png`（1:40.50 「誰かが描いた境界線／その向こうには何がある？」／2番Aメロ／優先度 B）

砂漠を真っ直ぐ横切る定規の線と柵。向こう側を見つめる

Character Reference あり（ミチ）

```
A perfectly straight ruler-drawn ink line runs across a pale desert to the horizon with a low fence of drawn posts, the girl stands right at the line looking across to the other side where a mysterious misty glow waits, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c24. `c24.png`（1:45.98 「知らずに通り過ぎるくらいなら／迷いながらでも進みたい」／2番Aメロ／優先度 A）

線をまたいで霧の中へ。手の中の紙の鳥が灯りになる

Character Reference あり（ミチ）

```
the girl stepping over the ink line into thick luminous fog, holding the softly glowing paper bird in her cupped hands like a small lantern, its light pushing the fog back a little, nervous but excited, biting her lip with a grin, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c25. `c25.png`（1:52.22 「限界なんて知らないさ／昨日の僕が決めただけ」／2番Bメロ／優先度 A）

線で描かれた急な階段をのぼる。下に、鉛筆画のままの昨日のミチが立ち止まっている

Character Reference あり（ミチ）

```
the girl climbing a steep staircase made of drawn lines up into the sky, below her on the ground stands a monochrome pencil-sketch version of herself, motionless and looking down, the colored the girl glances back at her past self with determination, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c26. `c26.png`（1:57.80 「まだ何者でもないことが／こんなにも楽しいんだ！」／2番Bメロ／優先度 A）

水たまりに映るいろんな未来の自分。笑って高い所から跳ぶ

Character Reference あり（ミチ）

```
the girl at the top of the line staircase looking down into a large still pool of water whose reflection shows several different possible versions of her — an explorer, a painter, a pilot — she laughs, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c27. `c27.png`（2:05.73 「もっと知りたい　知らない世界」／2番サビ／優先度 A）

【ドン】夜。巨大になった紙の鳥の背に乗って飛ぶ。星が点で打たれていく

Character Reference あり（ミチ）

```
Night sky: the girl riding on the back of the map-paper origami bird now grown huge, soaring through a deep blue sky where stars are being dotted in one by one like pencil points that then glow, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c28. `c28.png`（2:08.10 「もっと見てみたい　見えない未来」／2番サビ／優先度 A）

眼下に紙灯籠の街。光が川のように流れる

Character Reference あり（ミチ）

```
View over the girl's shoulder from the bird's back: far below, a city made of glowing paper lanterns, rivers of warm light flowing through its streets, night, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c29. `c29.png`（2:11.22 「もっと触れたい　消えない期待」／2番サビ／優先度 A）

鉛筆の点の星に手を伸ばすと、ぱっと光る

Character Reference あり（ミチ）

```
the girl reaching out from the bird's back to touch a small graphite pencil dot floating in the night sky, her fingertip almost touching it, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c30. `c30.png`（2:14.06 「もっと遠くまで　この心で」／2番サビ／優先度 A）

スピード線。どんどん加速

Character Reference あり（ミチ）

```
Front view of the girl on the giant paper bird diving fast through the night clouds, streaks of cloud rushing past, her hair and hood blown back, eyes shining, a breathless laugh, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c31. `c31.png`（2:17.57 「世界はまだ途中なんだ！／僕らもまだ途中なんだ！」／2番サビ／優先度 A）

【ドーン】谷の手前で飛び降り、鉛筆で空中に光の橋を描きながら走って渡る

Character Reference あり（ミチ）

```
the girl leaping off the bird over a vast dark chasm, drawing a glowing bridge of light in the air ahead of her with her short yellow pencil, the bridge forming just in time under her feet, dramatic dawn light on the far side, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c32. `c32.png`（2:22.70 「夢が叶うその瞬間も／次の物語の始まり」／2番サビ／優先度 A）

山頂で両手を上げる。その先にもっと広い、描きかけの地平

Character Reference あり（ミチ）

```
the girl on a mountain summit at dawn with both arms raised in triumph, but beyond the summit an even larger unfinished world stretches out — sketched continents and seas partly in color, partly pencil lines on paper, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c33. `c33.png`（2:29.36 「Never stop, never fade／We're still on our way!」／間奏／優先度 B）

季節の早回し①：季節がめぐる道（春→夏）

Character Reference あり（ミチ）

```
the girl walking along a long road through hills with the paper bird, the scene split across seasons from left to right: cherry blossom spring turning into bright green summer, watercolor style, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c34. `c34.png`（2:35.96 （歌なし）／間奏／優先度 B）

季節の早回し②：秋→冬。雪になる

Character Reference あり（ミチ）

```
the girl walking through an autumn forest of red and gold leaves that turns into a snowy winter landscape further along the path, the paper bird with a little snow on it, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c35. `c35.png`（2:42.62 「知らないことを　恥じないで／変わることを　恐れないで」／ブレイクダウン／優先度 A）

嵐。紙と墨が吹き荒れる中、ミチが一歩も引かずに立つ（重いハーフタイム）

Character Reference あり（ミチ）

```
A violent storm of torn paper pages and splashing black ink swirling around the girl, who stands firm on a rock with her feet planted and fists clenched, hair and hoodie whipping in the wind, squinting into the wind but grinning, refusing to back down, dark dramatic sky with flashes of colored lightning, low heroic angle, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c36. `c36.png`（2:48.98 「壊して　描いて／何度でも塗り替えて」／ブレイクダウン／優先度 A）

地図を破って描き直す。色が何度も塗り替わる

Character Reference あり（ミチ）

```
the girl standing in the storm, tearing a page out of her sketchbook, the torn pieces flying, behind her the landscape is being repainted in bold new colors, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c37. `c37.png`（2:54.82 「Incomplete!／Infinite!／I'm still becoming!」／ブレイクダウン／優先度 A）

体の半分は鉛筆画、半分は色のミチ。カメラが回り込む

Character Reference あり（ミチ）

```
Full-body portrait of the girl where the left half of her is loose graphite pencil sketch on paper and the right half is fully colored, standing in a swirl of paper scraps and paint drops, looking straight at camera with a bright, fearless smile, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c38. `c38.png`（3:00.42 「いつかこの命が尽きるまで」／ブリッジ（ピアノ）／優先度 A）

世界の果て。描かれた地面がそこで終わり、先は真っ白。小さなミチ

Character Reference あり（ミチ）

```
The end of the drawn world: the colored ground ends abruptly in a torn paper edge, beyond it endless pure white blank paper, tiny the girl stands at the edge seen from far behind, quiet, minimal, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c39. `c39.png`（3:05.42 「世界の全ては見えなくて」／ブリッジ（ピアノ）／優先度 B）

白を見つめる横顔。紙の鳥がそっと肩にとまる

Character Reference あり（ミチ）

```
Side profile of the girl at the white edge looking out into the blank, the small paper bird landing softly on her shoulder, faint warm light on her face, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c40. `c40.png`（3:11.48 「それでも明日は今日よりも」／ブリッジ（ピアノ）／優先度 A）

白の中へ一歩。足元から色がにじんで広がる

Character Reference あり（ミチ）

```
Close-up of the girl's worn white sneaker stepping off the edge onto the blank white paper, a pool of watercolor color spreading outward from under her foot, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c41. `c41.png`（3:17.42 「少しだけ広い世界にいたい」／ブリッジ（ピアノ）／優先度 A）

白の中を走り出す。一歩ごとに地面が描かれていく

Character Reference あり（ミチ）

```
the girl running forward into the endless white, the ground forming under each step with pencil lines then color, a trail of colored path behind her, the paper bird flying ahead, rising energy, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c42. `c42.png`（3:25.42 「もっと知りたい　知らない世界」／ラスサビ／優先度 A）

走るミチの周りで、森や街が一気に立ち上がる

Character Reference あり（ミチ）

```
the girl sprinting while forests, houses and towers rise up out of the blank white paper around her like pop-up book pages, half sketch half color, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c43. `c43.png`（3:28.02 「もっと見てみたい　見えない未来」／ラスサビ／優先度 A）

空を見上げると、空も描かれていく

Character Reference あり（ミチ）

```
Low angle of the girl looking up as the white sky above her is being drawn with clouds and a rainbow by sweeping pencil and watercolor strokes, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c44. `c44.png`（3:31.12 「もっと触れたい　消えない期待」／ラスサビ／優先度 A）

手のひらに光る紙の鳥

Character Reference あり（ミチ）

```
Close-up of the girl's open palm with the small origami bird glowing brightly on it, her smiling face softly out of focus behind, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c45. `c45.png`（3:33.96 「もっと遠くまで　この心で」／ラスサビ／優先度 A）

溜め。走るミチに全部の光が吸い込まれていく

Character Reference あり（ミチ）

```
the girl running toward camera with light and color being sucked inward toward her from all directions, like the world inhaling, intense anticipation, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c46. `c46.png`（3:37.40 「世界はまだ途中なんだ！／僕らもまだ途中なんだ！」／ラスサビ／優先度 A）

【ドーン】色の大爆発。白かった所が全部、鮮やかな世界になる。カメラは空へ

Character Reference あり（ミチ）

```
Massive explosion of color radiating from the girl who jumps with arms wide, the entire blank white world transforming at once into a vibrant landscape of meadows, seas, mountains and floating islands, ultra wide, euphoric, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c47. `c47.png`（3:57.84 「Never stop, never fade／We're still on our way!」／アウトロ／優先度 B）

夕焼けの丘を走り抜ける。紙の鳥と

Character Reference あり（ミチ）

```
the girl and the paper bird running over the crest of a hill against a huge sunset sky, silhouetted with rim light, joyful, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c48. `c48.png`（4:04.00 （歌なし）／アウトロ／優先度 A）

崖のふちに座って、スケッチブックの白いページを開く

Character Reference あり（ミチ）

```
the girl sitting on the edge of a cliff at sunset with her legs dangling, opening her sketchbook to a fresh blank page, pencil in hand, the paper bird beside her, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c49. `c49.png`（4:09.02 「世界はまだ途中だ」／アウトロ／優先度 A）

引いていくと、世界全体が描きかけの地図。ミチが次の線を引く

Character Reference あり（ミチ）

```
Grand pull-back view: the whole world is revealed to be a giant unfinished hand-drawn map on paper, colored where the girl has been and blank pencil elsewhere, tiny the girl at the cliff edge drawing the next line, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

### c50. `c50.png`（4:13.32 「And so am I.」／アウトロ／優先度 A）

ミチのアップ。こちらを見て笑う。タイトルを重ねる

Character Reference あり（ミチ）

```
Close-up of the girl looking toward the camera with a big bright grin and sparkling eyes, sunset light, her hair edges still faintly pencil-sketched, warm and hopeful, background softly blurred, the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes, black star drop earring, small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers, sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, uncluttered lower fifth of the frame --ar 16:9 --niji 6 --s 200 --cw 100 --no text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin
```

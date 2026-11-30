# 世界はまだ途中 ミチの見本づくり（Midjourney）

ヒデキさんが作った案2の絵を基準に、いろんな方向・表情・動きのミチを Midjourney で作る。
ここで作った絵は、カットの静止画（`02_Midjourney依頼_静止画.md`）を作るときの見本にもなる。

- 基準の絵: `photo/世界はまだ途中/ミチ_案2_全身.webp`（正面・斜め・顔のアップが並んだ絵）
- 気に入ったものは `photo/世界はまだ途中/` に残す。見本に使うものは `public/sekai-mada-tochu/ref-*.png` の名前でも保存

| 何 | 保存先 |
|---|---|
| ミチ（見本にする1枚） | `public/sekai-mada-tochu/ref-michi.png` |
| 紙の鳥 | `public/sekai-mada-tochu/ref-bird.png` |
| 世界の絵柄（鉛筆画と水彩の境目） | `public/sekai-mada-tochu/ref-world.png` |

## ミチ（案2で決めたこと）

- **旅人ではない**。部屋で絵を描いていた普段着のまま、紙の鳥を追って外へ出た子。カバン・コンパスなど旅の道具は持たない
- **クールな子ではない**。好奇心でいっぱいの明るい子で、すぐ笑い、表情がよく動き、ちょっとドジ（曲が「Youthful curiosity, freedom and relentless forward momentum」なので）
- 見た目は案2のまま
  - 髪: 薄いシャンパンブロンド（ほんのりピンク）のロングストレート。軽く透ける前髪
  - 目: 大きな薄い紫の瞳。まつ毛長め
  - 耳: 黒い星のピアス、小さな銀のイヤーカフ
  - 服: ファスナー付きのクリーム色のオーバーサイズのパーカー（フードは下ろす、袖は長め）、白T、ゆるいグレーのスウェット、白いスニーカー
- **案2は無表情に近いので、表情はプロンプトで足す**（笑う、驚く、泣き笑い…）。ここが一番大事
- 黄色い鉛筆は、描くシーンなどで必要なときだけ持たせる（毎回は持たせない）
- そばかすは案2にないので使わない

## 作り方（Web 版）

1. バージョンを **niji 6**（新しい niji があればそれ）にする
2. プロンプト欄の画像ボタンから、案2の絵を **Character Reference** に入れる
3. 下のプロンプトを貼る。`--cref` は画像を枠に入れれば自動で付くので、書かなくてよい（Discord のときだけ `--cref 画像のURL` を足す）

数字の意味
- `--cw 100`：案2の顔・髪・服をそっくり借りる。ポーズや構図まで案2に引っぱられるときは 60 に下げる
- `--s 200`：Midjourney の盛り。つるっとしすぎたら 100、エモさが足りなければ 250
- `--ar`：全身は `2:3`、顔のアップや場面は `16:9`

## 共通の見た目の文（毎回、これをプロンプトに入れる）

```
the same girl, 17-year-old, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes with soft glittering highlights, black star drop earring and small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down and sleeves a little too long, white T-shirt, loose grey sweatpants, white canvas sneakers
```

以下のプロンプトは、この文を最初から入れて書いてある。

---

## 1. いろんな方向（全身）

背景は案2と同じ、無地のやわらかい色。表情は全部「明るく笑う」にしてある。

### 正面

```
full body, front view, the same girl, 17-year-old, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes with soft glittering highlights, black star drop earring and small silver ear cuffs, oversized cream-white zip-up hoodie with the hood down and sleeves a little too long, white T-shirt, loose grey sweatpants, white canvas sneakers, smiling brightly at the viewer with a curious grin, standing with weight on one leg, plain soft peach background, sharp modern anime key visual, crisp clean lineart, soft pastel colors --ar 2:3 --niji 6 --s 200 --cw 100 --no text, watermark, chibi
```

### 向きを変えるとき

正面のプロンプトの `front view` と `standing with weight on one leg` を、次に差しかえる。

| 向き | 差しかえる言葉 |
|---|---|
| 斜め前（3/4） | `three-quarter view, looking back at the viewer with a bright grin, one hand in her hoodie pocket` |
| 横 | `side view, walking forward with a spring in her step, hair swaying` |
| 斜め後ろ | `three-quarter back view, looking over her shoulder with a cheerful smile` |
| 後ろ | `back view, long hair falling down her back, head turned slightly to look up at the sky` |
| 俯瞰（上から） | `from above, high angle shot, looking up at the camera with a bright smile, arms spread` |
| 煽り（下から） | `from below, low angle shot, standing tall against the sky, laughing, wind in her hair` |

---

## 2. 表情（顔のアップ）

`--ar 16:9`。案2の顔のアップは無表情に近かったので、ここで表情を作り分ける。
プロンプトは共通。`EXPRESSION` の部分だけ差しかえる。

```
close-up portrait of the same girl, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes with soft glittering highlights, black star drop earring, small silver ear cuffs, cream-white hoodie, EXPRESSION, golden backlight, rim light along her hair, dappled sunlight, floating light particles, warm hazy glow, sharp modern anime key visual, crisp clean lineart, soft pastel colors, bittersweet and hopeful mood --ar 16:9 --niji 6 --s 200 --cw 100 --no text, watermark, chibi
```

| 場面 | EXPRESSION に入れる言葉 |
|---|---|
| 明るく笑う（基本） | `bright open smile, eyes crinkled with joy` |
| キラキラの驚き（c03 の目のアップなど） | `eyes wide with wonder, sparkling highlights, lips slightly parted, a small excited smile` |
| 泣き笑い | `smiling with tears welling up in her eyes, touched and happy` |
| 声を出して笑う（サビ） | `laughing out loud with her mouth open, eyes shining, carefree` |
| いたずらっぽいニヤッ | `mischievous grin, biting her lip slightly, nervous but excited` |
| 風に目を細めて笑う（嵐） | `squinting into the wind but grinning, hair whipping across her face, refusing to back down` |
| 静かに息をのむ（ピアノの場面） | `quiet awe, eyes wide and gentle, a faint tender smile, soft tearful shimmer` |
| 横顔で遠くを見る | `profile view, looking at the distant horizon with hopeful eyes, a gentle smile` |
| 振り返って笑う（ラスト） | `turning to look at the viewer with a big bright grin and sparkling eyes, warm sunset light` |

---

## 3. 動き（ポーズ）

背景は場面ごとに変わるので、まず無地の背景で動きだけ作る。`--ar 16:9`。

```
dynamic full body shot of the same girl, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, large lavender eyes with soft glittering highlights, black star drop earring, oversized cream-white zip-up hoodie, white T-shirt, loose grey sweatpants, white canvas sneakers, POSE, wind blowing her hair and hoodie, golden backlight, floating light particles, sharp modern anime key visual, crisp clean lineart, soft pastel colors, plain soft sky-colored background --ar 16:9 --niji 6 --s 200 --cw 100 --no text, watermark, chibi
```

| 場面 | POSE に入れる言葉 |
|---|---|
| 全力で走る（サビ） | `sprinting toward the camera with a huge grin, arms swinging, slow-motion feel` |
| 跳ぶ | `mid-air leap over a line, arms spread wide, laughing, hair streaming` |
| 見上げる | `standing and looking up at the sky with one hand shading her eyes, amazed` |
| 紙の鳥を追って飛び出す | `running out of a door, reaching out toward a small glowing paper bird, excited` |
| 鉛筆で描く | `crouching and drawing a glowing line in the air with a short yellow pencil, absorbed and smiling` |
| 手に紙の鳥をのせる | `holding a small origami paper bird in cupped hands, looking at it with wonder` |
| 嵐の中に立つ | `standing firm with feet planted, fists clenched, grinning into the storm` |
| 立ち止まって深呼吸 | `eyes closed, arms slightly open, breathing in the breeze, peaceful smile` |

---

## 4. 紙の鳥

```
an origami bird folded from an old hand-drawn map, cream paper with faint ink coastlines and compass lines, crisp worn folds, edges softly glowing with warm light, perched on an open hand, several angles, one giant version large enough for a girl to ride on, sharp modern anime style, crisp clean lineart, soft pastel colors, plain warm cream background --ar 16:9 --niji 6 --s 200 --no text, labels, watermark
```

（Character Reference は入れない）

## 5. 世界の絵柄（キービジュアル）

```
the same girl seen from behind, standing at the boundary of an unfinished world, her long pale champagne-blonde hair blowing in the wind, oversized cream-white hoodie, behind her a small town drawn only in graphite pencil sketch on cream paper, monochrome, in front of her a vast landscape painted in vivid watercolor and gouache, meadows, sea and distant floating islands, the boundary is a line where pencil sketch turns into color, an origami map bird flying ahead, brilliant golden morning backlight, floating light particles, warm hazy glow, sharp modern anime key visual, exhilarating and emotional --ar 16:9 --niji 6 --s 200 --cw 100 --no text, watermark, 3d render
```

---

## うまくいかないとき

| 困ったこと | 変えること |
|---|---|
| 表情が案2のまま無表情 | 表情の言葉を最初のほうに移す（`smiling brightly` をプロンプトの頭に）。`--cw` を 80 に下げる |
| 顔が案2と違ってくる | `--cw` を 100 のままか、案2の顔のアップだけを Character Reference に入れる |
| ポーズや構図が案2に引っぱられる | `--cw` を 60 に下げる |
| エモさが足りない | `--s` を 250〜300 に。`lens flare, golden hour, soft focus background` を足す |
| つるっとしすぎ・いかにもMJ | `--s` を 100 に下げる |
| マスコット・ちびキャラっぽい | `slender, tall, mature proportions` を足す |
| 星のピアスやイヤーカフが消える | 気にしなくてよい（全身では小さい）。顔のアップで出れば十分 |

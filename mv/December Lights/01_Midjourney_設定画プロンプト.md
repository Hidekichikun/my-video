# December Lights Midjourney プロンプト集（現代TVアニメ調・モデル指定）

Remotion + Three.js（`@remotion/three`）で **「本当のアニメのように立体的に動くMV」** を作るための素材一式を、Midjourney で生成するプロンプト集です。

保存先：
- 気に入った元画像：`photo/December Lights/`
- Remotion が読む清書素材：`public/december-lights/`（下記のファイル名で保存）

---

## 0. 使うモデルとパラメータ（重要）

### 推奨モデル：**`--niji 6`**（Web版なら **Niji 6**）
- **画風の狙い**：『佐々木とピーちゃん』の同僚女性（25歳前後・星崎さん系）のような、**王道の現代TVアニメ／ライトノベル原作アニメ調**。
  - リアル寄り・大人っぽすぎにせず、**くっきりした綺麗な線画・透明感のあるセル塗り・大きめで表情豊かな瞳** が出るように `--style raw` は外し、Niji 6 本来のアニメ感を活かします。
- **Web版 Midjourney の手順**：
  1. モデルを **Niji 6** に設定
  2. まず **「1. 主人公 基準モデル」** を生成して、一番好みの1枚を決める
  3. **2以降**は、プロンプト欄の画像ボタンから **1で選んだ画像を Character Reference（`--cref`）に設定**（Discord版のみ末尾に `--cref <URL>` を追加）
- パラメータの意味：
  - `--cw 100`：1枚目の顔・髪・服を固定（ポーズが引っぱられすぎるときは `70〜80` に下げる）
  - `--s 200`：アニメらしい艶と光の盛り（すっきりさせるなら `150`）

---

## 共通の主人公デザイン（25歳前後・現代TVアニメタッチ）

- **雰囲気**：24〜25歳くらいの親しみやすくて綺麗な社会人女性。大人すぎず、可愛さと透明感のある現代アニメヒロインのバランス。
- **髪**：やわらかいダークブラウン〜栗色のセミロング（軽く透ける前髪、サイドに少し流れるおくれ毛）
- **瞳**：大きめで澄んだ明るいブラウン〜ヘーゼル系（イルミネーションの光がキラキラ映る）
- **衣装**：キャメルベージュまたはネイビーの冬用ロングコート（襟が立てられる形）、白〜生成りのふんわりニットマフラー、黒タイツ＆ショートブーツ
  - ※ コートを落ち着いたネイビーやダークグレー系にしたい場合は `soft navy-blue wool winter coat` に変えるだけでOKです。

```text
a pretty 25-year-old Japanese anime woman, approachable young office lady charm, modern Japanese TV anime style, soft dark chestnut-brown shoulder-length hair with wispy bangs and gentle side locks, large bright expressive anime eyes with sparkling highlights, wearing a stylish tailored navy-blue wool winter coat with collar, fluffy cream-white knit scarf, warm knit sweater underneath, black tights and ankle boots
```

---

## 1. 主人公 基準モデル（まずこれを1枚決める）

- 保存先：`public/december-lights/ref-girl.png`
- 最初は **Character Reference なし** で数回回して、一番イメージに合う1枚を確定します。

### 1-A. 基準の立ち姿（全身・単色背景・おすすめ）
```text
full body, front three-quarter view, standing naturally with a gentle warm smile, a pretty 25-year-old Japanese anime woman, approachable young office lady charm, soft dark chestnut-brown shoulder-length hair with wispy bangs and gentle side locks, large bright expressive anime eyes with sparkling highlights, wearing a stylish tailored navy-blue wool winter coat with collar, fluffy cream-white knit scarf, black tights and ankle boots, isolated on a clean solid flat light-green background, modern Japanese TV anime character art, clean crisp lineart, vibrant cel shading, light novel anime aesthetic --ar 2:3 --niji 6 --s 200 --no text, watermark, chibi, realistic, 3D, floor, shadow
```

### 1-B. 三面図シート（正面・横・後ろを1枚で作りたい場合）
```text
anime character turnaround reference sheet, front view, side profile view, and back view, full body, a pretty 25-year-old Japanese anime woman, approachable young office lady charm, soft dark chestnut-brown shoulder-length hair with wispy bangs and gentle side locks, large bright expressive anime eyes, wearing a stylish tailored navy-blue wool winter coat, fluffy cream-white knit scarf, black tights and ankle boots, clean solid flat light-gray background, modern Japanese TV anime production sheet, clean crisp lineart, vibrant cel shading --ar 16:9 --niji 6 --s 180 --no text, watermark, chibi, realistic, 3D, scenery
```

---

## 2. Remotion 3D並木道に配置する「切り抜き用ポーズ素材」（単色背景）

すべて **1で決めた画像を Character Reference に設定** して生成します。単色グリーン背景から透過して3D空間に配置します。

### 2-1. `char_walk_side.png`（Verse 1・2：並木道を歩く・全身）
```text
full body, side three-quarter view, walking forward calmly with hands tucked in her coat pockets, hair and scarf swaying gently in winter breeze, the same pretty 25-year-old Japanese anime woman, soft dark chestnut-brown shoulder-length hair with wispy bangs, large bright expressive anime eyes, stylish navy-blue wool winter coat, fluffy cream-white knit scarf, black tights and ankle boots, subtle warm golden rim light on hair and coat edges, isolated on a clean solid flat bright-green chroma-key background, modern Japanese TV anime style, clean crisp lineart, vibrant cel shading --ar 2:3 --niji 6 --s 200 --cw 90 --no text, watermark, chibi, realistic, 3D, floor, shadow, scenery
```

### 2-2. `char_collar_breath.png`（Verse 1：コートの襟を立てる横顔・バストアップ）
```text
upper body, side profile view, raising one hand gently to pull up the collar of her navy-blue wool winter coat, softly exhaling into cold winter air, wind brushing her chestnut-brown hair across her cheek, the same pretty 25-year-old Japanese anime woman, large expressive anime eyes, fluffy cream-white knit scarf, warm golden rim light along her face and hair, isolated on a clean solid flat bright-green chroma-key background, modern Japanese TV anime style, clean crisp lineart, vibrant cel shading --ar 4:5 --niji 6 --s 200 --cw 90 --no text, watermark, chibi, realistic, 3D, scenery
```

### 2-3. `char_stop_turn.png`（Pre-Chorus / Outro：立ち止まって振り返る・全身）
```text
full body, three-quarter back view, standing still and turning her head over her shoulder toward the camera with a nostalgic warm gentle smile, chestnut-brown hair and fluffy cream-white knit scarf catching the winter breeze, the same pretty 25-year-old Japanese anime woman, stylish navy-blue wool winter coat, black ankle boots, warm golden backlight rim glow, isolated on a clean solid flat bright-green chroma-key background, modern Japanese TV anime style, clean crisp lineart, vibrant cel shading --ar 2:3 --niji 6 --s 200 --cw 85 --no text, watermark, chibi, realistic, 3D, floor, shadow, scenery
```

### 2-4. `char_run_01.png`（Chorus：駆け出す疾走ポーズ・全身）
```text
full body, dynamic three-quarter front view, running forward energetically through the winter wind with a bright hopeful smile, coat hem flying back, fluffy cream-white knit scarf and chestnut-brown hair streaming in the wind, the same pretty 25-year-old Japanese anime woman, stylish navy-blue wool winter coat, black tights and ankle boots, warm golden and cool blue rim lighting, isolated on a clean solid flat bright-green chroma-key background, modern Japanese TV anime style, Sakuga animation keyframe feel, clean crisp lineart, vibrant cel shading --ar 2:3 --niji 6 --s 200 --cw 75 --no text, watermark, chibi, realistic, 3D, floor, shadow, scenery
```

---

## 3. 【見せ場用】「くるっと1周 360°回り込み → 空が広がる」用マルチアングル素材

サビの見せ場で **カメラが下からくるっと1周だけ回り込み、最後に顔を見上げて空へ抜ける** シーン用の角度別素材です。

### 3-A. 顔の360°ターンアラウンド（バストアップ・横並びシート）
- 保存先：`public/december-lights/char_head_turnaround.png`
```text
anime character head and shoulders turnaround sheet, 5 angles in a clean horizontal row: front view, three-quarter front view, side profile view, back view, and looking up at the sky with a radiant smile, the same pretty 25-year-old Japanese anime woman, soft dark chestnut-brown shoulder-length hair with wispy bangs, large bright expressive anime eyes, navy-blue wool coat collar and fluffy cream-white knit scarf, warm golden rim light along hair edges, isolated on a clean solid flat bright-green chroma-key background, modern Japanese TV anime style, clean crisp lineart, vibrant cel shading --ar 16:9 --niji 6 --s 180 --cw 95 --no text, watermark, chibi, realistic, 3D, scenery
```

### 3-B. 下から見上げ（ローアングル・全身4方向）
以下の `ANGLE` を差し替えて4枚作ると、くるっと1周する3秒間が本物のアニメ作画のように立体的に回ります（`char_low_front.png` / `char_low_side.png` / `char_low_back34.png` / `char_low_back.png`）。
```text
dramatic low-angle full body shot looking up from below, ANGLE, the same pretty 25-year-old Japanese anime woman, soft dark chestnut-brown shoulder-length hair and fluffy cream-white knit scarf flowing in the winter wind, stylish navy-blue wool winter coat, black tights and ankle boots, warm champagne-gold backlight rim glow, isolated on a clean solid flat bright-green chroma-key background, modern Japanese TV anime style, clean crisp lineart, vibrant cel shading --ar 2:3 --niji 6 --s 200 --cw 85 --no text, watermark, chibi, realistic, 3D, floor, shadow, scenery
```
- `ANGLE` 差し替え：
  - 正面見上げ：`front view looking upward with bright sparkling eyes and a warm smile`
  - 横見上げ：`side profile view, hair and scarf swaying back in the wind`
  - 斜め後ろ見上げ：`three-quarter back view, glancing back over her shoulder with a gentle smile`
  - 後ろ見上げ：`back view, coat and hair catching the winter breeze`

---

## 4. キービジュアル＆1枚絵カット（16:9・2.5Dパララックス＆サムネ用）

### 4-1. `kv_main_avenue.png`（メインKV・サムネ）
```text
modern Japanese TV anime key visual, the same pretty 25-year-old Japanese anime woman with soft dark chestnut-brown shoulder-length hair wearing a stylish navy-blue wool winter coat and fluffy cream-white knit scarf, standing in a glowing December illumination tree-lined avenue in Tokyo at night, turning toward the camera with a warm nostalgic smile as her hair and scarf catch the cold breeze, visible white breath glowing in the golden backlight, shimmering champagne-gold and ice-blue bokeh lights in foreground and background, crisp clean anime lineart, vibrant cel shading, theatrical anime lighting --ar 16:9 --niji 6 --s 220 --cw 85 --no text, watermark, chibi, realistic, 3D
```

### 4-2. `kf_bridge_eye.png`（Bridge 3:12〜3:33：光を映す瞳のアップ）
```text
close-up anime shot of the face and eyes of the same pretty 25-year-old Japanese anime woman with soft dark chestnut-brown wispy bangs, large bright expressive anime eyes glistening with emotion, warm golden December illuminations reflected inside her eyes, gentle hopeful smile, deep midnight blue winter night with warm golden rim light and floating light particles, modern Japanese TV anime style, clean crisp lineart, vibrant cel shading --ar 16:9 --niji 6 --s 220 --cw 85 --no text, watermark, chibi, realistic, 3D
```

### 4-3. `bg_december_avenue.png`（背景単体・人物なし）
```text
modern Japanese anime background art, no people, wide perspective view down a Tokyo winter tree-lined avenue at night in December, rows of winter trees wrapped in glowing warm champagne-gold LED illuminations, reflective dark wet asphalt street, cozy glowing glass shopfronts on both sides, deep midnight blue starry sky, sparkling foreground bokeh lights, vibrant anime scenery lighting --ar 16:9 --niji 6 --s 220 --no text, watermark, people, characters, realistic photo
```

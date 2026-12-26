# 世界はまだ途中 MV 着地するミチの正面（ドンの瞬間用）生成依頼（Codex）

サビ頭の「ドン！」で、空から落ちてきたミチが大通りに着地する場面の絵です。
正面からミチを見せたあと、くるっと振り向いて走り出します（そのあとは `run/run_01〜06.png` の後ろ姿の走り）。
今は設定画の「立っている正面」を仮で使っているので、これに差し替えます。

## 渡すもの

- 参考画像1（全身の正面・斜め・横・後ろ）: `public/sekai-mada-tochu/ref-michi2_turnaround.png`
- 参考画像2（顔の表情・後ろ髪）: `public/sekai-mada-tochu/ref-michi2_faces.png`
- 参考画像3（走る後ろ姿。服・塗り・光をそろえる）: `public/sekai-mada-tochu/run/run_sheet.png`
- ※前の `ref-michi.png`・`michi_back.png`（スウェットのミチ）は使わない
- ※チョーカーは黒いスタッズ付き

## 作ってほしいもの

- **1枚の絵に 3コマ**（横に3つ並べる）。全体のサイズは **横1800 × 縦800**（1コマ＝横600 × 縦800）
- 保存先: `public/sekai-mada-tochu/land/land_sheet.png`（フォルダが無ければ作る）
- 背景は**ベタ塗りの緑（#00B140）**。地面・影・模様は入れない
- 文字・数字・枠線・ロゴは入れない
- 3コマとも、ミチの**足が着く高さ（地面の線）をコマの下から5%の同じ高さ**、体はコマの左右まん中

## 3コマの中身

| コマ | ポーズ | 表情 |
|---|---|---|
| ① 着地 | 空から落ちてきて、ドンと着地した瞬間。ひざを深く曲げてしゃがみ、片手を地面について体を支える。ポニーテールとカーディガンのすそと袖はふわっと上に舞い上がっている。正面からやや下（ひざの高さ）から見上げる | 目をぎゅっと閉じて、歯を見せて笑う（「着いた！」） |
| ② 立ち上がる | しゃがんだところから勢いよく立ち上がり、両こぶしを軽くにぎって前を見る。髪とすそはまだ少し舞っている | 目をキラキラさせて、口を大きく開けた明るい笑顔（設定画の表情の左上の顔） |
| ③ 振り向く | 体がくるっと左に回り始め、走り出す直前。上半身は斜め後ろ、顔だけこちらにちらっと向く。右足を一歩ふみ出している | いたずらっぽい笑顔 |

## プロンプト（そのまま貼る）

```
A sprite sheet for a 2D animation: three frames of the same girl, arranged left to right in one row. Overall image 1800x800 pixels, each frame 600x800. Solid flat chroma green background (#00B140) everywhere, no ground, no shadows, no gradients, no panel borders, no numbers. In every frame the character is full body, centered horizontally, with her feet on the same ground level about 5% from the bottom of the frame. Same face, hair, clothes, coloring and lighting in all three frames.

Frame 1 (landing): she has just dropped from the sky and landed hard: deep crouch with knees bent, one hand pressed on the ground, seen from the front at knee height looking slightly up at her; her high ponytail, the hem and long sleeves of her cardigan are flung upward by the impact; eyes squeezed shut, a big toothy grin. Frame 2 (getting up): springing up from the crouch, standing and facing the viewer, both fists lightly clenched, hair and hem still floating a little; sparkling eyes, wide open bright smile. Frame 3 (turning to run): her body starts turning to her left, upper body seen from a three-quarter back angle, only her face glancing back at the viewer over her shoulder, right foot stepping forward, about to run off; a playful, mischievous smile.

Keep the character exactly the same as the reference images (Michi: a slender teenage Japanese girl, very long straight pastel pink-blonde hair tied in a high ponytail with a silver hair tie, blunt bangs, lavender eyes, several silver ear piercings and star drop earrings, a black studded choker, an oversized chunky cream cable-knit cardigan slipping off one shoulder with long puffy sleeves, a lavender camisole, light-blue frayed denim cutoff shorts, slouchy white loose socks, chunky white sneakers with lavender accents, no bag). Same drawing style as the references: Japanese manga-style illustration with bold clean black outlines, light halftone screentone dot shading, soft pastel colors (pink, lavender, cream, light blue), slender proportions (not chibi, not a mascot, not 3D). No text, no letters, no numbers, no logo, no watermark.
```

## できたら

- Claude に「着地の絵できた」と言ってくれたら、3コマに切り分けて緑を消し、`land/land_01.png`〜`land_03.png` にして、ドンの瞬間 → 立ち上がる → 振り向いて走り出す、の順に入れます
- 曲の拍（165BPM）に合わせて、ドン＝①、1拍後＝②、2拍目＝③、その次の拍から後ろ姿の走り

# 世界はまだ途中 MV 走るミチの後ろ姿（パラパラ用）生成依頼（Codex）

3Dの街の大通りを、カメラが後ろから追いかける場面で使う「走るミチ」の絵です。
6コマをパラパラ漫画のように切り替えて、走っているように見せます。
1コマずつバラバラに作ると顔や服や光がズレてカクついて見えるので、**6コマを1枚の絵にまとめて**作ってください。

## 渡すもの

- 参考画像1（全身の正面・斜め・横・後ろ）: `public/sekai-mada-tochu/ref-michi2_turnaround.png`
- 参考画像2（顔の表情・後ろ姿の髪のアップ）: `public/sekai-mada-tochu/ref-michi2_faces.png`
- ※2026-12-02 にミチの服を変更（スウェットはやめ）。前の `ref-michi.png`・`michi_back.png` は使わない
- ※チョーカーは参考画像1の**黒いスタッズ付き**にそろえる（参考画像2の細い銀のチョーカーにはしない）

## 作ってほしいもの

- **1枚の絵に 6コマ**（横3コマ × 縦2コマ）。全体のサイズは **横1800 × 縦1600**（1コマ＝横600 × 縦800）
- 並び順: 上の段の左から ①②③、下の段の左から ④⑤⑥
- 保存先: `public/sekai-mada-tochu/run/run_sheet.png`（フォルダが無ければ作る）
- 背景は**ベタ塗りの緑（#00B140）**。模様・影・地面・グラデーションは入れない（あとで背景を消すため）
- 文字・数字・コマの番号・枠線・ロゴは入れない

## そろえること（ここがいちばん大事）

- 6コマとも**同じ大きさ・同じ位置**にミチを描く。コマの中で、頭のてっぺんはだいたい上から8%、足の着く高さ（地面の線）はどのコマも下から5%の同じ高さ
- 体はコマの左右まん中。カメラは真後ろ、ミチの腰くらいの高さからほぼ水平に見る
- 顔・髪・服・塗り・光は6コマで全く同じにする。変わるのは**手足の位置と、ポニーテールのなびき方の少しの違い**だけ
- 後ろ姿なので、高いポニーテール・肩が落ちたケーブル編みのカーディガン・デニムのショートパンツの後ろポケット・ルーズソックス・厚底スニーカーのかかとが見える。参考画像1の後ろ姿（右はし）をそのまま走らせるイメージ
- 光: 進む方向（画面の奥）から差す、あたたかい夕方の逆光。体の輪郭と髪のふちが金色に光り、背中側はやわらかい影
- 走り方: 元気いっぱいに走る女の子。腕を大きく振る。ちょっと前のめりで、うれしくて走り出した感じ

## 6コマの中身（右足から1歩、左足で1歩＝ちょうど2歩でひとまわり）

| コマ | 足 | 腕 | 体の高さ |
|---|---|---|---|
| ① | 右足のかかとが前で地面に着いたところ。左足は後ろに伸びて、つま先だけ地面 | 左腕が前、右腕が後ろ | ふつう |
| ② | 右足に体重がのって、ひざが少し曲がる。左足は後ろから前へ通り過ぎる途中 | 腕は体の横を通り過ぎる途中 | いちばん低い |
| ③ | 右足のつま先で地面をけり出す。左ひざが前に高く上がる。両足が地面から離れかける | 左腕が後ろ、右腕が前 | いちばん高い |
| ④ | 左足のかかとが前で地面に着いたところ（①の左右反対） | 右腕が前、左腕が後ろ | ふつう |
| ⑤ | 左足に体重がのって、ひざが少し曲がる（②の左右反対） | 腕は体の横を通り過ぎる途中 | いちばん低い |
| ⑥ | 左足のつま先でけり出す。右ひざが前に高く上がる（③の左右反対） | 右腕が後ろ、左腕が前 | いちばん高い |

※真後ろから見ているので、前に出た足はひざから下が少し短く見え、靴の裏が見えるのは後ろにけった足だけ。
※ポニーテールは走るリズムで左右にゆれる（①〜③で右へ、④〜⑥で左へ、くらい）。カーディガンのすそと袖もふわっと動く。

## プロンプト（そのまま貼る）

```
A sprite sheet for a 2D animation: six frames of the same girl running directly away from the camera, seen from straight behind at hip height, arranged in a grid of 3 columns and 2 rows (top row frames 1-3 left to right, bottom row frames 4-6 left to right). Overall image 1800x1600 pixels, each frame 600x800. Solid flat chroma green background (#00B140) everywhere, no ground, no shadows, no gradients, no panel borders, no numbers.

Identical character, size and position in every frame: full body, centered horizontally, top of the head about 8% from the top of each frame, feet landing on the same ground level about 5% from the bottom of each frame. Same face, hair, clothes, coloring and lighting in all six frames; only the arms, legs and the flutter of the hair change.

Run cycle (two steps): 1) right heel touching down in front, left leg stretched behind on its toes, left arm forward, right arm back. 2) weight on the bent right leg, body at its lowest, left leg swinging forward past it, arms passing the body. 3) pushing off the right toes, left knee lifted high in front, body at its highest, nearly airborne, right arm forward, left arm back. 4) left heel touching down in front (mirror of 1). 5) weight on the bent left leg, body lowest (mirror of 2). 6) pushing off the left toes, right knee lifted high, body highest (mirror of 3). Energetic, joyful run, leaning slightly forward, arms swinging wide, like she just started running because she is happy.

Lighting: warm golden late-afternoon backlight coming from ahead of her (the far side), a thin warm rim light on the outline of her body and the edges of her ponytail, soft shadow on her back.

Keep the character exactly the same as the reference images, especially the back view on the far right of the first reference image (Michi: a slender teenage Japanese girl, very long straight pastel pink-blonde hair tied in a high ponytail with a silver hair tie, the ponytail swinging and streaming behind her as she runs, blunt bangs, several silver ear piercings and star drop earrings, a black studded choker, an oversized chunky cream cable-knit cardigan slipping off one shoulder with long puffy sleeves, a lavender camisole, light-blue frayed denim cutoff shorts with back pockets, slouchy white loose socks, chunky white sneakers with lavender accents, no bag). Same drawing style as the references: Japanese manga-style illustration with bold clean black outlines, light halftone screentone dot shading, soft pastel colors (pink, lavender, cream, light blue), slender proportions (not chibi, not a mascot, not 3D). No text, no letters, no numbers, no logo, no watermark.
```

## できたら

- Claude に「走りの絵できた」と言ってくれたら、6コマに切り分けて緑を消し、`run/run_01.png`〜`run_06.png` にして3Dの街に入れます
- 足の着地（①と④）を曲の拍（165BPM）に合わせて切り替えます
- うまくそろわなかったコマがあれば、そのコマだけ「①と同じ大きさ・位置で」と言って作り直してもらう

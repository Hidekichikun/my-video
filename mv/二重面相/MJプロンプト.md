# 二重面相 Midjourney プロンプト（場面ごと）

KV（`photo/二重面相/二重面相_KV.png`）と同じ画風・同じ顔でそろえるための、場面ごとの静止画プロンプト。
できた画像は `photo/二重面相/` に下の「保存名」で置く。flow-mv-cutter がファイル名から役割（キャラ・背景・小物など）を判定する。

## 共通のやり方

- **niji ではなく通常モデル（V7）で作る。** KV は半写実のコラージュなので、niji だとアニメ寄りになって揃わない（他の MV の「静止画は niji」とはここだけ変える）
- KV を Midjourney にアップロードして、全プロンプトの末尾に付ける：
  - `--sref <KVのURL>`：画風（紙・粒子・版ズレ・3色）を揃える
  - `--oref <KVのURL> --ow 60`：顔と翼を揃える（顔が出ない場面では外す。数値を上げるほど KV そっくりになる）
- 全部 `--ar 16:9`
- 文字は Midjourney に描かせない（崩れた文字が出る）。「不良品」などの文字は Remotion で後から載せる
- できたら **Upscale（Subtle）** をかけてから保存する（寄りに耐えられるように、横 2000px 以上）

共通の画風（各プロンプトに入れてある）：
`dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters`

---

## 0. KV の 16:9 版（最優先）

正方形の KV を横に広げる。Midjourney で KV を開き、**Editor → アスペクト比を 16:9 に変更**（または Pan で左右に広げる）。広がった部分には次を入れる：

```
torn black wings extending to both edges of the frame, empty charcoal grey paper with scratches and fold creases, dark semi-realistic collage, risograph print, heavy film grain, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters
```

元の絵の縁にある意味のない文字やバーコードは、Editor の Erase で消してから広げる。
Upscale（Subtle）して保存。

- 保存名：`二重面相_KV_16x9.png`
- 使う場所：全体の基準。flow-mv-cutter では元の正方形 KV と入れ替える

---

## 1. 光輪だけの闇（イントロ）

- 保存名：`二重面相_背景_光輪.png`
- カット：#01〜#03（0:00〜0:20）

```
an extreme wide shot of an empty dark charcoal paper void, a single thin glowing white halo floating in the upper third, a few black feathers drifting far below, vast negative space, quiet and ominous, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV>
```

## 2. 鏡の前の私／鏡の奥の私（Aメロ1）

- 保存名：`二重面相_鏡.png`
- カット：#04〜#05（0:20〜0:33）「鏡の前で微笑む私／鏡の奥で舌を出す私」

```
a woman with a cracked white plaster statue face smiling politely in front of an ornate antique mirror, a thin white halo above her head, but her reflection in the mirror is her hot pink self sticking out her tongue with a mocking grin, black wings folded behind her, split between obedience and rebellion, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV> --oref <KV> --ow 60
```

## 3. 白く塗って黒を隠す（Aメロ1）

- 保存名：`二重面相_白塗り.png`
- カット：#05〜#07（0:27〜0:45）「白く塗って 黒を隠して／はみ出した色を指差して」

```
gloved hands with a paint roller covering a woman's black silhouette with thick flat white paint, hot pink bleeding through the fresh white layer and spilling outside the edges, a finger pointing at the pink stain, drips and brush streaks, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV>
```

## 4. 消される顔（Bメロ）

- 保存名：`二重面相_修正.png`
- カット：#08〜#09、#21〜#22（Correct me, reject me / Erase me, replace me）

```
a close-up portrait of the woman's white plaster face being erased, half of it scrubbed away by erasers and correction tape, white correction fluid strokes across her eyes, harsh editor's proofreading marks scribbled over her in hot pink, crumpled paper, a calm defiant expression underneath, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV> --oref <KV> --ow 60
```

## 5. 箱からはみ出す（サビ）

- 保存名：`二重面相_箱.png`
- カット：#10〜#13、#23〜#27（White, black, right, wrong / Pick a box and play along）

```
a rigid grid of four boxes, two pure white and two pure black, the winged woman bursting out of the grid, tearing through the lines, hot neon pink ink spilling over every border, black feathers flying, low angle, powerful and defiant, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV> --oref <KV> --ow 60
```

## 6. 神様の誤植（ポストサビ）

- 保存名：`二重面相_誤植.png`
- カット：#14〜#15（1:18〜1:28）「God made a typo」

```
a giant old letterpress printing plate seen from above, rows of blank metal type blocks, one single block misaligned and printed in hot neon pink, the winged woman standing on that block like a statue, misregistered ink, ink smudges, sacred and wrong at the same time, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV>
```

## 7. 値札の付いた光輪（Aメロ2）

- 保存名：`二重面相_小物_値札の光輪.png`
- カット：#16（1:28〜1:33）「天使の輪っかに値札がついて／いいねの数だけ光るらしい」

```
a close-up of a thin glowing white halo with a cheap paper price tag hanging from it on a string, small hot pink heart icons floating around and making the halo glow brighter, the halo for sale, satirical, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV>
```

## 8. 善人の行列と空いた椅子（Aメロ2）

- 保存名：`二重面相_行列.png`
- カット：#17〜#19（1:33〜1:48）「善人ごっこは順番待ちで／悪人役だけ空いている／みんな違ってみんな同じ」

```
a long queue of identical angels with blank white plaster faces and tiny halos waiting in a perfectly straight line, all the same, at the end a single empty chair under a hot pink spotlight, nobody sitting in it, eerie and satirical, wide shot, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV>
```

## 9. お手本の線からはみ出す（Bメロ2）

- 保存名：`二重面相_お手本.png`
- カット：#21〜#22（1:53〜2:06）「お手本通りに生きたくない／誰が描いた Paradise?」

```
a sheet of tracing paper with a dotted outline of a perfect smiling angel girl, the woman's real hot pink figure refusing to fit inside the outline, her arms and wings spilling far outside the dotted lines, a pencil snapped in half, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV> --oref <KV> --ow 40
```

## 10. 検品ライン（ブレイクダウン）

- 保存名：`二重面相_検品.png`
- カット：#28〜#29、#31（2:28〜2:47）「不良品 規格外 想定外 論外」
- 文字は Remotion で、スタンプの位置に「不良品」「規格外」「例外」を押す

```
a factory conveyor belt of identical white plaster angel busts with halos, an inspection machine slamming heavy rubber stamps down, one bust in the middle is cracked and glowing hot neon pink, rejected and pushed off the line, blank stamp marks in hot pink ink splattered everywhere, aggressive and industrial, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV>
```

## 11. 向き合う二つの顔（ブレイクダウン）

- 保存名：`二重面相_キャラ_二つの顔.png`
- カット：#29〜#30（2:33〜2:42）「Two-faced? Damn right. / Which one's real? Which one's fake?」

```
two profiles of the same woman facing each other nose to nose in perfect symmetry, the left face a cracked white plaster statue with blank white eyes, the right face hot neon pink with eyes wide open and a fierce stare, a single halo floating between them, black wings behind both, intense confrontation, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV> --oref <KV> --ow 80
```

## 12. 落ちていく羽根（ブリッジ）

- 保存名：`二重面相_キャラ_ブリッジ.png`
- カット：#33〜#38（2:52〜3:24）「もしも神様がいるのなら」〜「I just wanna feel everything」

```
almost complete darkness, only the woman's hot neon pink profile softly emerging, eyes closed, face tilted up, her halo slipping off and falling, black feathers slowly falling around her like snow, intimate and fragile, lots of negative space, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV> --oref <KV> --ow 80
```

## 13. 線から溢れるピンク（ラスサビ）

- 保存名：`二重面相_ラスサビ.png`
- カット：#39〜#48（3:24〜4:05）「Let every color bleed through the lines」

```
the winged woman with wings spread fully open, her white plaster face and hot pink face melting into one, a flood of hot neon pink ink bursting out of her and overflowing every line and border of the black and white world around her, triumphant, low angle, explosive climax, dark semi-realistic collage, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, palette strictly limited to black, charcoal grey and hot neon pink, no text, no letters --ar 16:9 --sref <KV> --oref <KV> --ow 60
```

---

## アウトロについて

#49〜#50（4:05〜4:18）は新しく作らない。KV の 16:9 版を Remotion で左右反転し、最後に光輪へピンクの「×」を描き足す。

## 作る順番のおすすめ

1. **0（KV 16:9）**：全体の土台
2. **5（箱）・13（ラスサビ）・11（二つの顔）**：サビとブレイクダウンの山場。カット数が多い
3. **2（鏡）・12（ブリッジ）・1（光輪）**：曲の頭と、静かな山
4. 残り（3・4・6・7・8・9・10）

全部そろったら、flow-mv-cutter に KV と一緒に入れて「再生成」→ CSV を `mv/二重面相/` に保存し直す。

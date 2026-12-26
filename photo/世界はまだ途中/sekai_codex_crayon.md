# 『世界はまだ途中』MV用 クレヨン画 生成指示（crayon_v1）

## このMVでの役割
日常パートは「白いスケッチブックに、クレヨンで少しずつ描かれていく世界」です。動画側で、線画 → 線で区切られたブロックを1つずつ塗る → 完成、という順に見せます。

## Codexへのお願い
- 保存先：「my-video/photo/世界はまだ途中/crayon_v1」フォルダを作り、指定のファイル名で保存してください。
- サイズ：すべて 1920x1080。
- キャラが出る画像は「anime_v1/00_character_sheet.png」を参照にして、同じ顔・髪型・服装にしてください（絵柄はクレヨン画に変える）。
- 各シーンは **先に線画版（b）** を作り、その線画の線を一切変えずに色を塗って **色つき版（a）** を作ってください。
- 線画版は「白い紙に黒いクレヨンの線だけ」。**線は必ず閉じて、ぬりえのように区切られたブロックになるように**してください（線が途切れていると、そこから色があふれてしまうため）。
- 色つき版は、線画のブロックの中をクレヨンで塗ったもの。少しはみ出したり、塗りムラや紙の白が残る、手描きのクレヨンらしさを出してください。
- 背景はすべて白い画用紙（ほんのり紙の質感）。文字・サイン・透かしは入れないでください。
- 黄色っぽい色かぶりは避けて、紙は白く保ってください。

## 共通：絵柄
```
Hand-drawn crayon drawing on white sketchbook paper, wax crayon texture, slightly wobbly but clean outlines, simple and warm, like a talented teenager's sketchbook. White paper background with subtle paper grain. No text, no signature. 16:9, 1920x1080.
```

## 共通：線画版の指示
```
Black wax crayon outlines only on plain white paper. Every outline is closed, so the picture is divided into clear coloring-book regions. No color, no shading, no gray fill.
```

## 共通：色つき版の指示
```
Color the reference lineart with wax crayons without changing any lines. Visible crayon strokes, slight color going over the lines, some white paper showing through. Clear, natural colors, no yellow color cast.
```

---

## C00 スケッチブックの白いページ
ファイル名：`c00_sketchbook_page.png`
```
A top-down view of an open blank sketchbook filling the frame, spiral binding at the top, clean white drawing paper with subtle grain, soft even daylight, a few crayons lying at the bottom edge. No drawing on the page.
```

## C01 夜の部屋（1番Verse）
参考：`anime_v1/02a_room_night_color.png` と同じ構図
- 線画：`c01b_room_lineart.png` → 色つき：`c01a_room_color.png`
```
Night, a small bedroom. The girl sits at a desk by the window, chin in her hand, looking out at the night sky with a small curious smile. Desk lamp, books, notebooks, plant, moon and stars outside.
```

## C02 屋上と街（1番Verse）
参考：`anime_v1/01a_rooftop_bg_color.png` と同じ構図（人物なし）
- 線画：`c02b_rooftop_lineart.png` → 色つき：`c02a_rooftop_color.png`
```
The rooftop of an apartment building at early morning, water tank, railing, laundry poles, rows of houses, power lines and a train in the distance, morning sky with simple clouds. No people.
```

## C03 女の子（Pre-Chorus）
参考：`anime_v1/03a_girl_rooftop_green.png` と同じポーズ
- 線画：`c03b_girl_lineart.png` → 色つき：`c03a_girl_color.png`
```
Full body, three-quarter view, the girl stands with hands in her jacket pockets, looking up at the sky with a hopeful smile, ponytail blowing in the wind. Plain white paper around her, no background.
```

## C04 境界線をまたぐ（2番Verse「誰かが描いた境界線」）
- 線画：`c04b_boundary_lineart.png` → 色つき：`c04a_boundary_color.png`
```
A quiet residential street in the morning. A long white line is painted across the road like a boundary. The girl, seen from behind, is stepping over the line with one foot, toward the street ahead that leads to a bright open sky.
```

## C05 星空に手を伸ばす（Bridge）
参考：`anime_v1/08_bridge_stars.png` と同じ構図
- 線画：`c05b_stars_lineart.png` → 色つき：`c05a_stars_color.png`
```
Night, the girl lies on her back on the rooftop, one hand reaching up toward a sky full of stars, calm gentle smile. Water tank on the left, distant town lights.
```

## C06 地球（アウトロ）
参考：`anime_v1/09a_earth_color.png` と同じ構図
- 線画：`c06b_earth_lineart.png` → 色つき：`c06a_earth_color.png`
```
The whole Earth floating in the middle of the page, continents, ocean and a few clouds, a few small stars around it. Simple and warm.
```

---

## 生成するファイル一覧（全13枚）
| No. | ファイル名 |
|---|---|
| C00 | c00_sketchbook_page.png |
| C01 | c01b_room_lineart.png / c01a_room_color.png |
| C02 | c02b_rooftop_lineart.png / c02a_rooftop_color.png |
| C03 | c03b_girl_lineart.png / c03a_girl_color.png |
| C04 | c04b_boundary_lineart.png / c04a_boundary_color.png |
| C05 | c05b_stars_lineart.png / c05a_stars_color.png |
| C06 | c06b_earth_lineart.png / c06a_earth_color.png |

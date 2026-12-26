// scripts/niju_menso_assets.py が書き出す。手で直さない。box = [x, y, 幅, 高さ]（原画 2048 四方の座標。w02・p02・iris02 は 1344x756 の座標）
export const LAYERS = {
  wingL: {"src": "niju-menso/layers/02_wing_left.png", "box": [0, 513, 995, 1200]},
  wingR: {"src": "niju-menso/layers/03_wing_right.png", "box": [1179, 0, 869, 1643]},
  coat: {"src": "niju-menso/layers/04_black_body.png", "box": [476, 625, 1144, 1423]},
  whiteFace: {"src": "niju-menso/layers/05_white_face.png", "box": [797, 316, 364, 416]},
  whiteNeck: {"src": "niju-menso/layers/06_white_neck.png", "box": [854, 625, 248, 171]},
  pinkFace: {"src": "niju-menso/layers/07_pink_face.png", "box": [958, 319, 386, 386]},
  pinkNeck: {"src": "niju-menso/layers/08_pink_neck.png", "box": [1078, 569, 258, 342]},
  pinkBody: {"src": "niju-menso/layers/09_pink_body.png", "box": [926, 563, 891, 1485]},
  pinkPaint: {"src": "niju-menso/layers/10_pink_paint.png", "box": [373, 145, 1446, 1903]},
  shadow: {"src": "niju-menso/layers/11_face_shadow.png", "box": [855, 352, 699, 1696]},
  halo: {"src": "niju-menso/layers/12_halo.png", "box": [843, 156, 284, 92]},
  grunge: {"src": "niju-menso/layers/13_grunge.png", "box": [0, 0, 2048, 2048]},
  frame: {"src": "niju-menso/layers/14_frame.png", "box": [0, 0, 2048, 2048]},
  typography: {"src": "niju-menso/layers/15_typography.png", "box": [22, 39, 35, 1978]},
  background: {"src": "niju-menso/layers/01_background.jpg", "box": [0, 0, 2048, 2048]},
  whiteBig_base: {"src": "niju-menso/plates/white_base.png", "box": [791, 310, 376, 428]},
  whiteBig_k: {"src": "niju-menso/plates/white_k.png", "box": [791, 310, 376, 428]},
  pinkBig_base: {"src": "niju-menso/plates/pink_base.png", "box": [952, 313, 398, 398]},
  pinkBig_k: {"src": "niju-menso/plates/pink_k.png", "box": [952, 313, 398, 398]},
  pinkNeckBig_base: {"src": "niju-menso/plates/pinkNeck_base.png", "box": [1072, 563, 270, 354]},
  pinkNeckBig_k: {"src": "niju-menso/plates/pinkNeck_k.png", "box": [1072, 563, 270, 354]},
  cutout: {"src": "niju-menso/plates/cutout_white.png", "box": [476, 316, 1144, 1732]},
  wingLOuter: {"src": "niju-menso/plates/wingLOuter.png", "box": [-1055, -81, 1598, 1979]},
  wingROuter: {"src": "niju-menso/plates/wingROuter.png", "box": [1579, -500, 1502, 2170]},
  wingFL: {"src": "niju-menso/plates/wingFL.png", "box": [-674, 142, 1775, 1401]},
  wingFR: {"src": "niju-menso/plates/wingFR.png", "box": [979, 143, 1760, 1399]},
  w02: {"src": "niju-menso/sprites/w02.png", "box": [525.5, 142.0, 189.0, 225.0]},
  p02: {"src": "niju-menso/sprites/p02.png", "box": [701.5, 148.0, 156.0, 285.0]},
  iris02: {"src": "niju-menso/sprites/iris02.png", "box": [587.5, 275.5, 94.5, 17.0]},
  void: {"src": "niju-menso/plates/void.png", "box": [937, 318, 861, 1730]},
} as const;

export type LayerFile = keyof typeof LAYERS;

// 生成動画（public/niju-menso/clips/）。null のうちは Phase 2 の静止画で描く。python scripts/niju_menso_assets.py clips で調べ直す
export type Clip = { src: string; dur: number };
export const CLIPS: Record<'clip_02_two_faces_front' | 'clip_03_bridge_pink_breath' | 'clip_04_bridge_white_tear' | 'clip_06_final_unified', Clip | null> = {
  clip_02_two_faces_front: null,
  clip_03_bridge_pink_breath: {"src": "niju-menso/clips/clip_03_bridge_pink_breath.mp4", "dur": 10.0},
  clip_04_bridge_white_tear: {"src": "niju-menso/clips/clip_04_bridge_white_tear.mp4", "dur": 10.0},
  clip_06_final_unified: {"src": "niju-menso/clips/clip_06_final_unified.mp4", "dur": 10.0},
};

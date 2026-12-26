// 「世界はまだ途中」横型 16:9 フル MV（1920x1080 / 30fps / 268.0秒 = 8040フレーム）
// 路線：塗り絵（crayon_v1）→ アニメ（anime_v1）→ リアル（real_v1）＋ 3段階の 3D 紙破り突破
import { Easing } from "remotion";
import { LYRICS as RAW_LYRICS } from "../SekaiMadaTochu/generated";

export const FPS = 30;
export const VW = 1920;
export const VH = 1080;
export const FULL_SECONDS = 268.0;
export const HEART_FULL_DURATION = Math.round(FULL_SECONDS * FPS); // 8040 frames

export const ASSET_DIR = "sekai-heart-full";
export const AUDIO_PATH = "sekai-mada-tochu/世界はまだ途中_完成.wav";
export const FONT_PATH = "fonts/ShipporiMincho-SemiBold.ttf";

export const PAGE_W = 16;
export const PAGE_H = 9;
export const pageXY = (u: number, v: number) => ({
  x: (u - 0.5) * PAGE_W,
  y: (0.5 - v) * PAGE_H,
});

export type Key = [number, number] | [number, number, (x: number) => number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export const lin = (t: number, a: number, b: number, v0: number, v1: number, ease?: (x: number) => number) => {
  const p = clamp01((t - a) / Math.max(b - a, 1e-6));
  const e = ease ? ease(p) : p;
  return v0 + (v1 - v0) * e;
};

export const track = (t: number, keys: Key[]): number => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t0, v0] = keys[i - 1];
    const [t1, v1, ease] = keys[i];
    if (t <= t1) {
      const p = clamp01((t - t0) / Math.max(t1 - t0, 1e-6));
      return v0 + (v1 - v0) * (ease ? ease(p) : p);
    }
  }
  return keys[keys.length - 1][1];
};

/** ページパートの定義（机の上のスケッチブック） */
export type PageScene = {
  id: string;
  pageKey: string; // "wakeup" | "room" | "rooftop" | "globe" | "girl" | "boundary" | "boundary2" | "earth" | "stars" | "blank"
  fieldKey: "field_center" | "field_stars";
  start: number;
  end: number;
  lineRange: [number, number];
  paintRange: [number, number];
  aliveRange?: [number, number]; // undefined ならクレヨンのまま
  dimRange?: [number, number];
  tiltPeak?: number; // 3D で傾く強さ（0〜1）
  tear?: {
    start: number;
    through: number;
    holeU: number;
    holeV: number;
    behindKey: string; // 穴の向こうに見える世界テクスチャキー
    behindEnd: number; // 穴を抜けた後、その世界を見せる終了時刻
    risingStars: boolean;
  };
  camZ: [number, number]; // 16:9 の適正距離: 12.4 でぴったり、14.8 で机が少し見える
  camPanX: [number, number];
  camPanY: [number, number];
  turnIn?: boolean; // 前のページから3Dページめくりで入るか
};

export const PAGE_SCENES: PageScene[] = [
  // ---- Act 1: イントロ 〜 1番A/Bメロ ----
  {
    id: "p01_wakeup",
    pageKey: "wakeup",
    fieldKey: "field_center",
    start: 0.0,
    end: 15.0,
    lineRange: [0.3, 4.5],
    paintRange: [4.2, 11.5],
    camZ: [11.2, 14.8],
    camPanX: [-0.3, 0.2],
    camPanY: [0.2, -0.15],
  },
  {
    id: "p02_room",
    pageKey: "room",
    fieldKey: "field_center",
    start: 15.0,
    end: 29.1,
    lineRange: [15.3, 18.8],
    paintRange: [18.5, 24.5],
    aliveRange: [24.2, 28.6],
    camZ: [14.4, 11.8],
    camPanX: [0.25, -0.25],
    camPanY: [-0.1, 0.15],
    turnIn: true,
  },
  {
    id: "p03_rooftop",
    pageKey: "rooftop",
    fieldKey: "field_center",
    start: 29.1,
    end: 34.98,
    lineRange: [29.3, 30.8],
    paintRange: [30.6, 32.8],
    aliveRange: [32.5, 34.6],
    camZ: [13.8, 11.6],
    camPanX: [-0.2, 0.2],
    camPanY: [0.1, 0.25],
    turnIn: true,
  },
  {
    id: "p04_globe",
    pageKey: "globe",
    fieldKey: "field_center",
    start: 34.98,
    end: 40.72,
    lineRange: [35.2, 36.8],
    paintRange: [36.6, 38.8],
    aliveRange: [38.5, 40.4],
    camZ: [13.6, 11.4],
    camPanX: [0.2, -0.15],
    camPanY: [0.0, 0.1],
    turnIn: true,
  },
  {
    id: "p05_girl",
    pageKey: "girl",
    fieldKey: "field_center",
    start: 40.72,
    end: 46.54,
    lineRange: [40.9, 42.6],
    paintRange: [42.4, 44.5],
    aliveRange: [44.2, 46.2],
    camZ: [13.5, 11.2],
    camPanX: [-0.15, 0.15],
    camPanY: [-0.1, 0.2],
    turnIn: true,
  },
  // 1番Bメロ → 第1回 3D 紙破り突破！
  {
    id: "p06_boundary_tear",
    pageKey: "boundary",
    fieldKey: "field_center",
    start: 46.54,
    end: 59.52,
    lineRange: [46.8, 49.0],
    paintRange: [48.8, 52.2],
    aliveRange: [52.0, 55.2],
    dimRange: [54.2, 55.6],
    tiltPeak: 0.75,
    tear: {
      start: 55.4,
      through: 57.6,
      holeU: 0.5,
      holeV: 0.45,
      behindKey: "w_new_world",
      behindEnd: 59.52,
      risingStars: true,
    },
    camZ: [14.2, 11.8],
    camPanX: [0, 0],
    camPanY: [0, 0],
    turnIn: true,
  },

  // ---- Act 3: 2番A/Bメロ ----
  {
    id: "p07_room2",
    pageKey: "room",
    fieldKey: "field_center",
    start: 89.12,
    end: 100.5,
    lineRange: [89.4, 92.2],
    paintRange: [92.0, 96.5],
    aliveRange: [96.2, 100.0],
    camZ: [14.4, 11.6],
    camPanX: [-0.25, 0.25],
    camPanY: [0.1, -0.1],
  },
  {
    id: "p08_boundary2",
    pageKey: "boundary2",
    fieldKey: "field_center",
    start: 100.5,
    end: 112.22,
    lineRange: [100.8, 103.5],
    paintRange: [103.2, 107.8],
    aliveRange: [107.5, 111.8],
    camZ: [14.0, 11.4],
    camPanX: [0.2, -0.2],
    camPanY: [-0.1, 0.15],
    turnIn: true,
  },
  // 2番Bメロ → 第2回 3D 紙破り突破（地球 → 本物の地球・夜の世界）！
  {
    id: "p09_earth_tear",
    pageKey: "earth",
    fieldKey: "field_center",
    start: 112.22,
    end: 125.73,
    lineRange: [112.5, 115.2],
    paintRange: [115.0, 118.6],
    aliveRange: [118.4, 121.2],
    dimRange: [120.2, 121.6],
    tiltPeak: 0.85,
    tear: {
      start: 121.3,
      through: 123.5,
      holeU: 0.5,
      holeV: 0.48,
      behindKey: "w_earth_real",
      behindEnd: 125.73,
      risingStars: true,
    },
    camZ: [14.4, 11.8],
    camPanX: [0, 0],
    camPanY: [0, 0],
    turnIn: true,
  },

  // ---- Act 4: Cメロ（高速ページめくり塗り替えモンタージュ） ----
  {
    id: "p10_cmel_1",
    pageKey: "rooftop",
    fieldKey: "field_center",
    start: 162.62,
    end: 166.3,
    lineRange: [162.7, 163.5],
    paintRange: [163.4, 164.8],
    aliveRange: [164.7, 166.1],
    camZ: [13.4, 11.6],
    camPanX: [-0.2, 0.2],
    camPanY: [0, 0.1],
  },
  {
    id: "p11_cmel_2",
    pageKey: "globe",
    fieldKey: "field_center",
    start: 166.3,
    end: 168.98,
    lineRange: [166.4, 167.1],
    paintRange: [167.0, 168.0],
    aliveRange: [167.9, 168.9],
    camZ: [13.2, 11.4],
    camPanX: [0.2, -0.2],
    camPanY: [0.1, -0.05],
    turnIn: true,
  },
  {
    id: "p12_cmel_3",
    pageKey: "boundary",
    fieldKey: "field_center",
    start: 168.98,
    end: 172.08,
    lineRange: [169.1, 169.8],
    paintRange: [169.7, 170.9],
    aliveRange: [170.8, 172.0],
    camZ: [13.0, 11.2],
    camPanX: [-0.15, 0.15],
    camPanY: [-0.05, 0.1],
    turnIn: true,
  },
  {
    id: "p13_cmel_4",
    pageKey: "earth",
    fieldKey: "field_center",
    start: 172.08,
    end: 174.82,
    lineRange: [172.2, 172.9],
    paintRange: [172.8, 173.8],
    aliveRange: [173.7, 174.7],
    camZ: [12.8, 11.0],
    camPanX: [0.15, -0.15],
    camPanY: [0.05, 0],
    turnIn: true,
  },

  // ---- Act 5: Bridge（心に刺さる3Dショートの核を16:9フルワイドで完全再現！） ----
  {
    id: "p14_stars_climax_tear",
    pageKey: "stars",
    fieldKey: "field_stars",
    start: 180.0,
    end: 205.42,
    lineRange: [180.0, 184.5],
    paintRange: [181.6, 192.2],
    aliveRange: [192.4, 196.6],
    dimRange: [195.8, 197.4],
    tiltPeak: 1.0,
    tear: {
      start: 197.9,
      through: 200.2,
      holeU: 0.452,
      holeV: 0.35,
      behindKey: "w_real_stars",
      behindEnd: 205.42,
      risingStars: true,
    },
    camZ: [8.6, 14.8], // 手元アップからページ全体へゆっくり引く
    camPanX: [0, 0],
    camPanY: [0, 0],
  },

  // ---- Act 6: アウトロ（再び真っ白なページへ戻る） ----
  {
    id: "p15_outro_blank",
    pageKey: "blank",
    fieldKey: "field_center",
    start: 245.26,
    end: FULL_SECONDS,
    lineRange: [999, 1000],
    paintRange: [999, 1000],
    camZ: [13.2, 15.2],
    camPanX: [0.15, 0],
    camPanY: [0.1, 0],
  },
];

/** 3D ワールドカット（1番サビ・2番サビ・Cメロ頂点・ラスサビ） */
export type WorldCut = {
  id: string;
  texKey: string;
  start: number;
  end: number;
  zoom: [number, number]; // 1.0 = ぴったり、1.18 = ぐっと寄る
  panX: [number, number]; // -1〜1 の軽いパン
  panY: [number, number];
  roll: [number, number]; // ラジアン
  kind?: "normal" | "eye" | "climax" | "ending";
};

export const WORLD_CUTS: WorldCut[] = [
  // ---- Act 2: 1番サビ 〜 間奏 (59.52 - 89.12) ----
  { id: "c1_01", texKey: "w_new_world", start: 59.52, end: 62.44, zoom: [1.02, 1.14], panX: [-0.2, 0.2], panY: [0.05, -0.05], roll: [0.015, -0.008] },
  { id: "c1_02", texKey: "w_town1", start: 62.44, end: 65.62, zoom: [1.03, 1.15], panX: [0.25, -0.15], panY: [-0.05, 0.08], roll: [-0.014, 0.01] },
  { id: "c1_03", texKey: "w_sea1", start: 65.62, end: 68.44, zoom: [1.02, 1.16], panX: [-0.15, 0.2], panY: [0.08, -0.04], roll: [0.012, -0.012] },
  { id: "c1_04", texKey: "w_terrace", start: 68.44, end: 71.92, zoom: [1.04, 1.16], panX: [0.15, -0.2], panY: [0.0, 0.08], roll: [-0.01, 0.012] },
  { id: "c1_05", texKey: "w_new_world_aerial", start: 71.92, end: 74.2, zoom: [1.04, 1.18], panX: [-0.1, 0.15], panY: [0.06, -0.06], roll: [0.018, -0.01], kind: "climax" },
  { id: "c1_06", texKey: "w_girl_face", start: 74.2, end: 77.12, zoom: [1.02, 1.12], panX: [0.08, -0.08], panY: [0.04, 0.0], roll: [-0.008, 0.008] },
  { id: "c1_07", texKey: "w_sea2", start: 77.12, end: 80.02, zoom: [1.02, 1.15], panX: [-0.2, 0.15], panY: [-0.05, 0.05], roll: [0.01, -0.01] },
  { id: "c1_08", texKey: "w_town0", start: 80.02, end: 83.76, zoom: [1.03, 1.16], panX: [0.15, -0.15], panY: [0.05, -0.05], roll: [-0.012, 0.008] },
  { id: "c1_09", texKey: "w_flying", start: 83.76, end: 89.12, zoom: [1.02, 1.14], panX: [-0.15, 0.2], panY: [-0.08, 0.1], roll: [0.012, 0] },

  // ---- Act 3: 2番サビ 〜 間奏2 (125.73 - 162.62) ----
  { id: "c2_01", texKey: "w_earth_real", start: 125.73, end: 128.1, zoom: [1.03, 1.16], panX: [0.1, -0.1], panY: [0.05, -0.05], roll: [0.016, -0.01] },
  { id: "c2_02", texKey: "w_city0", start: 128.1, end: 131.22, zoom: [1.04, 1.18], panX: [-0.2, 0.2], panY: [-0.04, 0.06], roll: [-0.014, 0.012] },
  { id: "c2_03", texKey: "w_snow0", start: 131.22, end: 134.06, zoom: [1.02, 1.15], panX: [0.2, -0.15], panY: [0.06, -0.04], roll: [0.01, -0.012] },
  { id: "c2_04", texKey: "w_city1", start: 134.06, end: 137.36, zoom: [1.03, 1.16], panX: [-0.15, 0.2], panY: [-0.05, 0.05], roll: [-0.01, 0.01] },
  { id: "c2_05", texKey: "w_aurora2", start: 137.36, end: 139.84, zoom: [1.04, 1.18], panX: [0.15, -0.15], panY: [0.08, -0.06], roll: [0.016, -0.012], kind: "climax" },
  { id: "c2_06", texKey: "w_girl_full", start: 139.84, end: 142.7, zoom: [1.02, 1.12], panX: [-0.06, 0.06], panY: [-0.08, 0.08], roll: [-0.008, 0.008] },
  { id: "c2_07", texKey: "w_waterfall", start: 142.7, end: 145.98, zoom: [1.03, 1.16], panX: [0.12, -0.12], panY: [0.08, -0.08], roll: [0.01, -0.01] },
  { id: "c2_08", texKey: "w_desert", start: 145.98, end: 149.36, zoom: [1.02, 1.14], panX: [-0.2, 0.2], panY: [0.04, -0.04], roll: [-0.01, 0.008] },
  { id: "c2_09", texKey: "w_city2", start: 149.36, end: 155.8, zoom: [1.02, 1.14], panX: [0.18, -0.18], panY: [-0.04, 0.04], roll: [0.01, -0.008] },
  { id: "c2_10", texKey: "w_aurora3", start: 155.8, end: 162.62, zoom: [1.02, 1.12], panX: [-0.15, 0.15], panY: [0.05, -0.05], roll: [-0.008, 0] },

  // ---- Act 4: Cメロ頂点 (174.82 - 180.0) ----
  { id: "cm_eye", texKey: "w_eye", start: 174.82, end: 176.78, zoom: [1.06, 1.2], panX: [0, 0], panY: [0, 0], roll: [0, 0], kind: "eye" },
  { id: "cm_space", texKey: "w_space2", start: 176.78, end: 177.9, zoom: [1.04, 1.18], panX: [-0.1, 0.1], panY: [0.05, -0.05], roll: [0.015, -0.01] },
  { id: "cm_stars", texKey: "w_bridge_stars", start: 177.9, end: 180.0, zoom: [1.02, 1.12], panX: [0.1, -0.1], panY: [0, 0.06], roll: [-0.01, 0] },

  // ---- Act 5: ラスサビ (205.42 - 245.26) ----
  { id: "c3_01", texKey: "w_space1", start: 205.42, end: 208.02, zoom: [1.03, 1.18], panX: [0.2, -0.15], panY: [0.06, -0.05], roll: [0.018, -0.01] },
  { id: "c3_02", texKey: "w_town0", start: 208.02, end: 211.12, zoom: [1.03, 1.17], panX: [-0.18, 0.18], panY: [-0.04, 0.06], roll: [-0.014, 0.012] },
  { id: "c3_03", texKey: "w_snow3", start: 211.12, end: 213.96, zoom: [1.03, 1.17], panX: [0.15, -0.15], panY: [0.05, -0.06], roll: [0.012, -0.014] },
  { id: "c3_04", texKey: "w_grass", start: 213.96, end: 216.25, zoom: [1.02, 1.24], panX: [0, 0], panY: [0.04, -0.06], roll: [0, 0] },
  // 一瞬の無音ブレイク：瞳のマクロアップ！
  { id: "c3_eye", texKey: "w_eye", start: 216.25, end: 217.24, zoom: [1.08, 1.22], panX: [0, 0], panY: [0, 0], roll: [0, 0], kind: "eye" },
  // 最大ピーク「世界はまだ途中なんだ！」朝の屋上の笑顔！
  { id: "c3_bustup", texKey: "w_bustup", start: 217.24, end: 219.68, zoom: [1.04, 1.15], panX: [0.06, -0.06], panY: [0.03, -0.03], roll: [0, 0], kind: "climax" },
  { id: "c3_07", texKey: "w_space3", start: 219.68, end: 222.54, zoom: [1.03, 1.17], panX: [-0.18, 0.18], panY: [0.05, -0.05], roll: [0.016, -0.01] },
  { id: "c3_08", texKey: "w_aurora2", start: 222.54, end: 225.52, zoom: [1.03, 1.16], panX: [0.18, -0.18], panY: [-0.05, 0.06], roll: [-0.012, 0.012] },
  { id: "c3_09", texKey: "w_sea1", start: 225.52, end: 228.76, zoom: [1.03, 1.16], panX: [-0.15, 0.15], panY: [0.06, -0.04], roll: [0.01, -0.01] },
  { id: "c3_10", texKey: "w_new_world", start: 228.76, end: 231.46, zoom: [1.03, 1.16], panX: [0.15, -0.15], panY: [-0.04, 0.05], roll: [-0.012, 0.01] },
  { id: "c3_11", texKey: "w_grass", start: 231.46, end: 234.66, zoom: [1.02, 1.18], panX: [-0.12, 0.12], panY: [0.04, -0.04], roll: [0.008, -0.008] },
  { id: "c3_12", texKey: "w_earth_real", start: 234.66, end: 237.84, zoom: [1.02, 1.14], panX: [0.1, -0.1], panY: [0, 0], roll: [-0.01, 0.006] },
  { id: "c3_end", texKey: "w_ending_smile", start: 237.84, end: 245.26, zoom: [1.02, 1.1], panX: [0, 0], panY: [0.04, -0.02], roll: [0, 0], kind: "ending" },
];

export const HITS = [59.52, 71.92, 125.73, 137.57, 205.42, 217.24];

export const isChorusTime = (t: number) =>
  (t >= 59.52 && t < 89.12) || (t >= 125.73 && t < 162.62) || (t >= 205.42 && t < 245.26);

export const isClimaxLyric = (t: number) =>
  (t >= 71.8 && t <= 77.2) || (t >= 137.2 && t <= 142.8) || (t >= 217.1 && t <= 222.6);

export const isDarkScene = (t: number): boolean => {
  if (isChorusTime(t)) return true;
  if (t >= 174.82 && t < 180.0) return true;
  if (t >= 54.5 && t < 59.52) return true;
  if (t >= 120.5 && t < 125.73) return true;
  if (t >= 195.8 && t < 205.42) return true;
  return false;
};

export type FullLyric = {
  start: number;
  end: number;
  text: string;
  kind: "verse" | "bridge" | "chorus" | "climax" | "outro";
};

export const FULL_LYRICS: FullLyric[] = RAW_LYRICS.map((l) => {
  let kind: FullLyric["kind"] = "verse";
  if (l.t >= 245.0) kind = "outro";
  else if (isClimaxLyric(l.t)) kind = "climax";
  else if (isChorusTime(l.t)) kind = "chorus";
  else if (l.t >= 180.0 && l.t < 205.42) kind = "bridge";
  return { start: l.t, end: l.end, text: l.text, kind };
});

export const EASE_IO = Easing.inOut(Easing.sin);
export const EASE_OUT = Easing.out(Easing.cubic);
export const EASE_IN = Easing.in(Easing.quad);

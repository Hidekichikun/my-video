// December Lights — 3D アニメMV プロトタイプ用データ
// Pre-Chorus 1 後半（1:11）〜 Chorus 1（1:33）の 22 秒間で
// 静→動のブレイクと 3D カメラワーク（ドリー・回り込み・クレーンアップ）を検証する

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

// 曲の切り出し開始位置（秒）: 1:11.0（Pre-Chorus 1 後半 → 1:18.0 サビ爆発 → 1:33.0）
export const PROTO_START_SEC = 71.0;
export const PROTO_DURATION_SEC = 22.0;
export const PROTO_DURATION_FRAMES = Math.round(PROTO_DURATION_SEC * FPS); // 660 frames

// サビ頭のローカル時刻（プロトタイプ内 7.0 秒目 = 曲 1:18.0）
export const CHORUS_DROP_LOCAL_SEC = 7.0;

// 曲の推定 BPM（ハーフタイム重厚グルーヴ約 100.4 BPM）
export const BPM = 100.4;

export interface LyricLine {
  startSec: number; // 曲全体の秒
  endSec: number;
  text: string;
  isEnglish?: boolean;
  isChorus?: boolean;
}

export const PROTO_LYRICS: LyricLine[] = [
  {
    startSec: 71.0,
    endSec: 74.0,
    text: "忘れたはずの 季節がまだ",
  },
  {
    startSec: 74.0,
    endSec: 77.7,
    text: "手を振ってる 気がした",
  },
  {
    startSec: 77.95,
    endSec: 82.9,
    text: "Shine on, December lights, take me back tonight",
    isEnglish: true,
    isChorus: true,
  },
  {
    startSec: 82.95,
    endSec: 87.9,
    text: "凍えた指先 温めながら",
    isChorus: true,
  },
  {
    startSec: 87.95,
    endSec: 92.8,
    text: "理由もなく 走った夜を",
    isChorus: true,
  },
];

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

// 擬似乱数（フレーム間で決定論的に同一の配置を保証）
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ビートに合わせたパルス（0..1、拍頭で鋭く立ち上がり減衰）
export const beatPulse = (songSec: number): number => {
  const beatDur = 60 / BPM;
  const phase = ((songSec - 77.98) % beatDur + beatDur) % beatDur;
  const norm = phase / beatDur;
  return Math.pow(1 - norm, 3.2);
};

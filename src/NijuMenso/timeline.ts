import { ENVELOPE, LOW_DROPS, LOW_HITS, SILENCES } from './envelope';

// 『二重面相』の時間の設計図。時刻はすべて「曲の秒」（music/二重面相.wav の先頭が 0）。
// 打点・低域抜けは scripts/niju_menso_audio.py の実測、歌い出しはスペクトルを見て lyrics/二重面相.lrc を補正した値。

export const FPS = 30;
export const SONG_LEN = 258.04;

// BPM 95.0（実測）。サビ頭 0:58.462 を 0 拍目とする
export const BPM = 95;
export const BEAT = 60 / BPM;
export const GRID0 = 58.462;
export const beat = (n: number) => GRID0 + n * BEAT;

export const SECTIONS = [
  { id: 'intro', from: 0, to: 20.5 },
  { id: 'verse1', from: 20.5, to: 45.66 },
  { id: 'pre1', from: 45.66, to: 58.15 },
  { id: 'chorus1', from: 58.15, to: 78.68 },
  { id: 'post', from: 78.68, to: 88.1 },
  { id: 'verse2', from: 88.1, to: 113.7 },
  { id: 'pre2', from: 113.7, to: 126.4 },
  { id: 'chorus2', from: 126.4, to: 148.7 },
  { id: 'breakdown', from: 148.7, to: 172 },
  { id: 'bridge', from: 172, to: 204.8 },
  { id: 'final', from: 204.8, to: 245.9 },
  { id: 'outro', from: 245.9, to: SONG_LEN },
] as const;

// 低音の打点・低域抜け・無音は scripts/niju_menso_audio.py が曲全体を測って envelope.ts に書き出す
export { LOW_DROPS, LOW_HITS, SILENCES };

// ---- 歌の言葉（1語ずつの出の時刻） ----
export const W = {
  correct: 45.66, reject: 46.36, erase: 47.02, replace: 47.68,
  aimo: 48.38, seigimo: 48.99, osuki: 49.62,
  perfect: [50.88, 51.51, 52.15], lie: 52.8,
  dareno: 53.47, paradise: 54.66, tell1: 55.8, tell2: 56.53, who: 57.51,
  white: 58.46, black: 58.78, right: 59.09, wrong: 59.41,
  pick: [59.65, 59.9, 60.08, 60.26, 60.44],
  saint: 61.0, sin: 61.32, fake: 61.63, real: 61.95,
  whoGets: 62.15, tellMe: 62.6, whatToFeel: 62.97,
  imTheColor: 63.65, define: 64.66,
  aLittle: 65.42, misprint: 66.04, grandDesign: 67.18,
  ifIm: 68.0, theFlaw: 68.59, masterpiece: 69.2,
  dontFix1: 70.62, burst1: 71.43, dontFix2: 71.96, burst2: 72.26,
  letMeBe: beat(23), // 72.988
  oh1: [73.63, 73.96, 74.24], beautifully: 74.79, wrong2: 75.5,
  oh2: [76.17, 76.49, 76.78], thatsWhere: 77.02, post: 78.68,
} as const;

// サビ・プレの繰り返しは波形の相互相関で測った差（どちらも拍の整数倍とも一致する）
/** Pre-Chorus 1 / Chorus 1 → 2 番 */
export const TO_2ND = 68.21;
/** Chorus 1 → Final Chorus */
export const TO_FINAL = 146.53;

// 歌い出しの補正：lrc と実測がずれていた所（スペクトルで確認）
//   Breakdown「不良品〜例外」… lrc 2:28.7 → 実際は 2:32.25 から1語1拍。2:28.8〜2:32.2 はギターの伸ばしだけ
//   Outro「Don't fix me.」 … lrc 4:15.1 → 実際は 4:16.43。4:15.14〜15.63 は4連の打撃、4:15.80 が一撃
export const V = {
  hit: [7.97, 8.2, 8.41], dear: 11.08, didYou: 12.62, toMake: 13.3, thisWay: 14.25, never: 16.2, keep: 17.42, anyway: 18.38,
  furyo: [152.25, 152.88, 153.51, 154.15, 154.78, 155.42], so: 156.35, fucking: 156.68, what: 156.99,
  pairs: [157.31, 157.93, 158.56, 159.2, 159.83, 160.3], twoFaced: 160.78, damn: 161.41, right: 161.72,
  real: 162.04, fake: 162.67, both: 163.31, mine: 163.62, mistake: 163.93, no: [164.57, 165.2, 165.83, 166.46],
  imNot: [167.1, 167.72, 168.36], own: [169.3, 169.62, 169.93, 170.88],
  crack: 203.74, smash: 204.99, stet: 208.78, bleed: 220.3, alive: 222.8, rather: 225.3, than: 229.8, flood: 230.15,
  converge: 235.3, unified: 236.25, belong: 239.1, stop: 245.42,
  outro: 246.06, your: 247.6, incomplete: 249.26, typo: 251.2, art: 253.17, lands: 254.46,
  penStop: 254.87, jolts: [255.14, 255.31, 255.47, 255.63], press: 255.8, dont: 256.43, fix: 256.77, me: 257.25,
} as const;

// ---- カット表（検証プロトタイプ 0:45.0〜1:19.0） ----
export const PROTO_FROM = 45;
export const PROTO_TO = 79;
export const PROTO_FRAMES = Math.round((PROTO_TO - PROTO_FROM) * FPS);

export const CUTS = [
  { id: 'wait', from: 45.0 }, // 0:41〜0:45 の冷笑的な余白の尻尾
  { id: 'proof', from: 45.66 }, // トル・×・消しゴム・貼り替え
  { id: 'pose', from: 48.38 }, // お好きなように
  { id: 'perfect', from: 50.86 }, // 重ね刷り
  { id: 'peel', from: 53.47 }, // 1枚ずつ剥がす
  { id: 'boxes', from: 58.15 }, // White / black / right / wrong
  { id: 'relabel', from: 61.0 }, // Saint / sin / fake / real
  { id: 'split', from: 62.15 }, // 1つの顔を4つに割る
  { id: 'color', from: 63.65 }, // 溝からピンク → 64.66 で枠を突破
  { id: 'misprint', from: 65.42 }, // 版ズレ
  { id: 'flaw', from: 68.0 },
  { id: 'dontfix', from: 70.62 }, // 修正液 × ピンク、72.99 で完全静止
  { id: 'halo', from: 73.62 },
  { id: 'beautiful', from: 74.79 },
  { id: 'halo2', from: 76.17 },
  { id: 'acapella', from: 77.63 }, // 低域抜けのアカペラ
  { id: 'slam', from: 78.68 },
] as const;
export type CutId = (typeof CUTS)[number]['id'];

export const cutAt = (t: number) => {
  let c: (typeof CUTS)[number] = CUTS[0];
  for (const k of CUTS) if (t >= k.from - 1e-6) c = k;
  return c;
};

// ---- 完全静止 ----
// この区間は紙の粒子まで含めて同じ絵を出す（Proto が全部品にこの時刻を渡すので、1か所で全部止まる）
export const FREEZES: [number, number][] = [[W.letMeBe, beat(24)], [V.penStop, V.jolts[0]]];
export const visualTime = (t: number) => {
  for (const [a, b] of FREEZES) if (t >= a - 0.5 / FPS && t < b - 0.5 / FPS) return a + 0.012;
  return t;
};

// ---- 音から値を取る ----
export const level = (t: number, band: 'low' | 'high' | 'all' = 'low') => {
  const e = ENVELOPE[band];
  const p = Math.min(e.length - 1.001, Math.max(0, t * 30));
  const i = Math.floor(p);
  return (e[i] + (e[i + 1] - e[i]) * (p - i)) / 99;
};

/** 直前の打点からの減衰（打った瞬間 1 → 0） */
export const punch = (t: number, hits: readonly number[] = LOW_HITS, tau = 0.12) => {
  let v = 0;
  for (const h of hits) if (t >= h - 0.017) v = Math.exp(-Math.max(0, t - h) / tau);
  return v;
};

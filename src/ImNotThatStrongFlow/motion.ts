import { getBrightBgAt } from "../ImNotThatStrong";
import { audioData } from "../ImNotThatStrong/audioData";
import { IMPACT_TIMES } from "../ImNotThatStrong/timeline";

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (u: number) => {
  const c = clamp01(u);
  return c * c * c * (c * (c * 6 - 15) + 10);
};

/** 速度がつながる補間（キーの所で動きが折れない） */
export function spline(keys: number[][], t: number): number[] {
  if (t <= keys[0][0]) return keys[0].slice(1);
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last.slice(1);
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const span = b[0] - a[0];
  const u = (t - a[0]) / span;
  const slope = (k: number, c: number) => {
    if (k === 0 || k === keys.length - 1) return 0;
    const l = (keys[k][c] - keys[k - 1][c]) / (keys[k][0] - keys[k - 1][0]);
    const r = (keys[k + 1][c] - keys[k][c]) / (keys[k + 1][0] - keys[k][0]);
    // 山と谷では止め、途中では緩い方に合わせる（行き過ぎ防止）
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  };
  return a.slice(1).map((v0, n) => {
    const c = n + 1;
    const v1 = b[c];
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * v0 +
      (u3 - 2 * u2 + u) * span * slope(i, c) +
      (-2 * u3 + 3 * u2) * v1 +
      (u3 - u2) * span * slope(i + 1, c)
    );
  });
}

/** サビの頭（翼が開く瞬間）と、サビの途中で羽ばたく瞬間 */
const DROPS = [
  { at: 36.62, beat: 50.51, end: 63.8 },
  { at: 90.5, beat: 104.43, end: 119.6 },
  { at: 135.78, beat: 149.59, end: 167.2 },
];

/** 翼の開き。STRONG で大きく開いた所から、ばねのように広がりきって落ち着く */
export function wingOpenAt(t: number, lag: number): number {
  const d = DROPS.find((x) => t >= x.at - 0.02 && t <= x.end);
  if (!d) return 0.15;
  const s = Math.max(d.at, t - lag);
  const x = s - d.at;
  let v = 1 - 0.34 * Math.exp(-3.1 * x) * Math.cos(4.8 * x);
  // 途中の羽ばたき：打点の手前でゆっくりすぼめ、打点で広げ直す
  const b = s - d.beat;
  if (b < 0) v -= 0.13 * smooth((b + 0.9) / 0.9);
  else v -= 0.13 * Math.exp(-3.4 * b) * Math.cos(4.6 * b);
  // 終わりは少しすぼめながら霧に溶ける
  return v - 0.2 * smooth((s - (d.end - 2.6)) / 2.6);
}

/** 打点の押し出し。1コマで跳ばず、ごく短い立ち上がりをつける */
export function softImpact(t: number): number {
  let v = 0;
  for (const at of IMPACT_TIMES) {
    const d = t - at;
    if (d > 0 && d < 1.6) v = Math.max(v, 1.25 * (1 - Math.exp(-d * 32)) * Math.exp(-d * 5));
  }
  return v;
}

export function rmsAt(t: number): number {
  const f = t * audioData.fps;
  let sum = 0;
  let weight = 0;
  for (let i = Math.floor(f) - 9; i <= Math.floor(f) + 10; i++) {
    const w = Math.max(0, 1 - Math.abs(i - f) / 10);
    sum += w * (audioData.rms[Math.max(0, Math.min(audioData.totalFrames - 1, i))] ?? 0);
    weight += w;
  }
  return sum / weight / 100;
}

/**
 * 「君」の光。2番の「君が 笑ってくれると」で差し、「目をそらして」で逃げていく。
 * ラスサビの「君が 笑ってくれた」では同じ光がまた差して、今度は最後まで残る。
 */
export function lightAt(t: number): number {
  const first = smooth((t - 105.4) / 2.2) * (1 - smooth((t - 110.5) / 2.2)) * 0.8;
  const stay = smooth((t - 142.4) / 3.2) * (1 - smooth((t - 164.4) / 3));
  return first + stay;
}

/** 背景の羽根が落ちた量。サビで速くなっても位置が跳ばないよう、速さを積み上げておく */
const FALL_STEP = 1 / 30;
const FALL = [0];
for (let i = 1; i <= 5200; i++) FALL.push(FALL[i - 1] + FALL_STEP * (0.75 + 0.55 * getBrightBgAt(i * FALL_STEP)));
export function fallAt(t: number): number {
  const f = Math.max(0, Math.min(FALL.length - 1.001, t / FALL_STEP));
  const i = Math.floor(f);
  return FALL[i] + (FALL[i + 1] - FALL[i]) * (f - i);
}

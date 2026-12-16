import React from "react";
import { AbsoluteFill, random } from "remotion";

/**
 * イラスト切替のグリッチ（I close my mind の「上から下へ流れる帯」と同じ系統）。
 * 細い横線の束でできた帯が画面を上から下へ流れ、帯の中の線は1本ずつ横にずれてRGBが割れる。
 * 帯の上側（もう通り過ぎた側）には次の絵、下側には前の絵が混ざる。
 * サビ（STRONG 降臨・サビ後半）には入れない。そこは円のエフェクト（StageEffects）だけにする。
 */

const W = 1920;
const H = 1080;

export interface GlitchHit {
  /** 開始秒（帯が画面上端に入る時刻） */
  start: number;
  /** 帯が上から下まで流れきる秒数 */
  dur: number;
  /** 強さ 0..1 */
  s: number;
  /** 帯の下側に混ぜる「前の絵」の時刻（省略時は今の時刻） */
  from?: number;
  /** 帯の上側に混ぜる「次の絵」の時刻（省略時は今の時刻） */
  to?: number;
}

export const GLITCH_HITS: GlitchHit[] = [
  // イントロ：重厚リフ突入（同じ絵のまま流す）
  { start: 11.66, dur: 0.75, s: 0.6 },
  // 後ろ姿 → 左向き横顔（Verse 1 頭）
  { start: 14.6, dur: 0.95, s: 0.9, from: 13.6, to: 16.2 },
  // 左向き横顔 → 盾の翼（平気なふりが…）
  { start: 31.95, dur: 0.9, s: 0.85, from: 31.5, to: 33.4 },
  // 正面 → 後ろ姿（間奏リフ）
  { start: 62.6, dur: 1.0, s: 1.0, from: 62.1, to: 64.3 },
  // 後ろ姿 → 右向き横顔（Verse 2 頭）
  { start: 69.45, dur: 0.9, s: 0.85, from: 68.8, to: 71.2 },
  // 右向き横顔 → 盾の翼（君の前だと…）
  { start: 85.85, dur: 0.9, s: 0.85, from: 85.4, to: 87.3 },
  // 正面 → 黒から白へ変わる後ろ姿（Bridge）
  { start: 118.5, dur: 0.95, s: 0.9, from: 118.0, to: 120.3 },
  // 暗幕 → 牙のクローズアップ
  { start: 133.05, dur: 0.7, s: 0.75 }, // 高解像度の顔は重いので今の絵だけで流す
  // アウトロリフ
  { start: 164.15, dur: 0.75, s: 0.65 },
  // 正面 → 後ろ姿（余韻へ）
  { start: 165.75, dur: 0.9, s: 0.75, from: 165.0, to: 167.8 },
];

export interface GlitchState {
  hit: GlitchHit;
  idx: number;
  /** 0..1 の進行 */
  p: number;
  /** 今の強さ（歌詞の揺れなどに使う） */
  amt: number;
}

export function getGlitchAt(t: number): GlitchState | null {
  for (let idx = 0; idx < GLITCH_HITS.length; idx++) {
    const hit = GLITCH_HITS[idx];
    if (t < hit.start || t >= hit.start + hit.dur) continue;
    const p = (t - hit.start) / hit.dur;
    return { hit, idx, p, amt: hit.s * Math.sin(Math.PI * p) };
  }
  return null;
}

const easeInOutQuad = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/** 線の束を1つの clip-path にまとめる（線ごとに全体を描き直すと重すぎるので、ずれ量ごとにまとめる） */
const rectsToPath = (rects: Array<[number, number]>) =>
  `path('${rects.map(([y, h]) => `M-400 ${y} H${W + 400} V${y + h} H-400 Z`).join(" ")}')`;

/** 線のグループの数（ずれ量の種類）。前後の絵それぞれにこの数だけ描く */
const GROUPS = 3;
/** RGBが割れるグループ（それ以外は明るく光るだけ） */
const RGB_GROUPS = 1;

export const GlitchScene: React.FC<{
  t: number;
  frame: number;
  render: (t: number) => React.ReactNode;
}> = ({ t, frame, render }) => {
  const g = getGlitchAt(t);
  if (!g) return <>{render(t)}</>;

  const { hit, idx, p } = g;
  const s = hit.s;
  const bandH = 140 + s * 220;
  const center = -bandH * 0.6 + (H + bandH * 1.2) * easeInOutQuad(p);
  const top = center - bandH / 2;
  // 線の並びは2フレームごとに組み替える（ザザッと動いて見える）
  const k = Math.floor(frame / 2);
  const seed = `${idx}-${k}`;

  // 帯の中を細い線に切って、グループと「前／次の絵」を割り当てる
  const hasTwo = hit.from !== undefined && hit.to !== undefined;
  const buckets: Array<Array<[number, number]>> = Array.from({ length: GROUPS * 2 }, () => []);
  const dashes: React.ReactNode[] = [];
  let y = Math.max(0, Math.floor(top));
  const bottom = Math.min(H, Math.ceil(top + bandH));
  let i = 0;
  while (y < bottom) {
    const r = (n: string) => random(`ints-${n}-${seed}-${i}`);
    const thick = r("thick") > 0.9;
    const h = Math.round(thick ? 10 + r("h") * 14 : 2 + r("h") * 7);
    const rel = (y + h / 2 - top) / bandH; // 0=帯の上端 1=下端
    const fall = Math.max(0, 1 - Math.abs(rel - 0.5) * 2); // 帯の中心ほど強い
    if (r("on") < 0.35 + fall * 0.6) {
      const group = Math.floor(r("grp") * GROUPS);
      // 帯の上側ほど次の絵、下側ほど前の絵
      const useNew = hasTwo && r("src") > rel;
      buckets[group + (useNew ? GROUPS : 0)].push([y, h]);
    }
    // ところどころに細い色の線（1〜2px）
    if (r("dash") > 0.86) {
      const dw = 60 + r("dw") * 420;
      const c = r("dc");
      dashes.push(
        <div
          key={`d${i}`}
          style={{
            position: "absolute",
            left: r("dx") * (W - dw),
            top: y,
            width: dw,
            height: 1 + Math.round(r("dh")),
            background: c < 0.4 ? "#ff2e93" : c < 0.8 ? "#52e8ff" : "#f4f6ff",
            opacity: 0.5 + r("do") * 0.4,
            mixBlendMode: "screen",
          }}
        />
      );
    }
    y += h;
    i++;
  }

  const layers: React.ReactNode[] = [];
  buckets.forEach((rects, b) => {
    if (rects.length === 0) return;
    const group = b % GROUPS;
    const srcT = b >= GROUPS ? hit.to ?? t : hasTwo ? hit.from ?? t : t;
    const gr = (n: string) => random(`ints-g${n}-${seed}-${group}`);
    const big = gr("big") > 0.7;
    const dx = (gr("dx") - 0.5) * 2 * (big ? 150 : 50) * s;
    const clip = rectsToPath(rects);
    if (group < RGB_GROUPS) {
      const split = (8 + gr("split") * 16) * s;
      layers.push(
        <AbsoluteFill key={`l${b}`} style={{ clipPath: clip, backgroundColor: "#000" }}>
          <AbsoluteFill style={{ isolation: "isolate", transform: `translateX(${(dx + split).toFixed(1)}px)` }}>
            {render(srcT)}
            <AbsoluteFill style={{ background: "#ff0000", mixBlendMode: "multiply" }} />
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              isolation: "isolate",
              mixBlendMode: "screen",
              transform: `translateX(${(dx - split).toFixed(1)}px)`,
            }}
          >
            {render(srcT)}
            <AbsoluteFill style={{ background: "#00ffff", mixBlendMode: "multiply" }} />
          </AbsoluteFill>
        </AbsoluteFill>
      );
    } else {
      layers.push(
        <AbsoluteFill key={`l${b}`} style={{ clipPath: clip, backgroundColor: "#000" }}>
          <AbsoluteFill
            style={{
              transform: `translateX(${dx.toFixed(1)}px)`,
              filter: `brightness(${(1.15 + 0.3 * s).toFixed(2)})`,
            }}
          >
            {render(srcT)}
          </AbsoluteFill>
        </AbsoluteFill>
      );
    }
  });

  return (
    <AbsoluteFill>
      {render(t)}
      {layers}
      {dashes}
      {/* 走査線（帯の中だけ） */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top,
          width: W,
          height: bandH,
          opacity: 0.35 + 0.25 * s,
          background:
            "repeating-linear-gradient(180deg, rgba(255,255,255,0.10) 0px, rgba(255,255,255,0.10) 1px, rgba(0,0,0,0.35) 2px, rgba(0,0,0,0) 4px)",
          mixBlendMode: "overlay",
        }}
      />
      {/* 帯の先頭の光る細いライン */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: top + bandH - 1,
          width: W,
          height: 1.5,
          background: "rgba(235,250,255,0.95)",
          boxShadow: `0 0 ${8 + 14 * s}px rgba(82,232,255,0.9), 0 0 ${24 + 24 * s}px rgba(255,46,147,0.5)`,
          opacity: 0.55 + 0.45 * s,
        }}
      />
    </AbsoluteFill>
  );
};

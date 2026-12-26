// ポップ路線の色・フォント（src/Pyramid2/POP_STYLE.md と同じルール）。
// 前作のファイルは変えず、ここにコピーして使う。

import { loadFont as loadDela } from "@remotion/google-fonts/DelaGothicOne";
import { loadFont as loadRounded } from "@remotion/google-fonts/MPLUSRounded1c";
import type { CSSProperties } from "react";
import { interpolate, interpolateColors } from "remotion";

const dela = loadDela("normal", {
  weights: ["400"],
  ignoreTooManyRequestsWarning: true,
});
const rounded = loadRounded("normal", {
  weights: ["800"],
  ignoreTooManyRequestsWarning: true,
});
export const POP_HEADING = dela.fontFamily;
export const POP_BODY = rounded.fontFamily;
export const waitForPopFonts = () =>
  Promise.all([dela.waitUntilDone(), rounded.waitUntilDone()]);

export const POP = {
  ink: "#2B2B33",
  white: "#FFFFFF",
  yellow: "#FFE14D",
  cyan: "#3CC8F0",
  pink: "#FF4F8B",
  brown: "#9A6A3A",
  cream: "#FFF6E0",
  green: "#47C27A",
  red: "#F25C54",
} as const;

/** 図の補助色（パネル・霜・灰色など） */
export const AIR = {
  room: "#DDF3FB",
  outside: "#FFE7CC",
  coldDeep: "#1E8FD0",
  frost: "#F4FBFF",
  gray: "#B8B8C0",
  grayLight: "#E4E4EA",
  steel: "#D9DEE6",
  water: "#7FD6F5",
} as const;

/** 冷媒の温度 → 色：≤10℃ cyan、50℃ yellow、≥80℃ red（間はなめらか）。氷点下は濃い水色 */
export const tempColor = (t: number) =>
  interpolateColors(
    t,
    [-15, 10, 50, 80],
    [AIR.coldDeep, POP.cyan, POP.yellow, POP.red],
  );

/** 疑似乱数（seed 固定） */
export const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export type PopTone = "term" | "meaning" | "place" | "note" | "card" | "miss" | "ok" | "ng" | "white";
export const TONE_COLOR: Record<PopTone, string> = {
  term: POP.cyan,
  meaning: POP.yellow,
  place: POP.brown,
  note: POP.pink,
  card: POP.cream,
  miss: AIR.gray,
  ok: POP.green,
  ng: POP.red,
  white: POP.white,
};
export const TONE_TEXT: Record<PopTone, string> = {
  term: POP.ink,
  meaning: POP.ink,
  place: POP.white,
  note: POP.white,
  card: POP.ink,
  miss: POP.ink,
  ok: POP.white,
  ng: POP.white,
  white: POP.ink,
};

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** 札のバネ：0.6倍 → 1.08倍 → 1倍（約10フレーム） */
export const popScale = (frame: number, delay = 0) =>
  interpolate(frame - delay, [0, 6, 10], [0.6, 1.08, 1], clamp);

/** 白文字＋ink縁取り＋pinkの影（サムネと同じ） */
export const popOutline = (size = 110): CSSProperties => ({
  fontFamily: POP_HEADING,
  fontWeight: 400,
  fontSize: size,
  lineHeight: 1.4,
  color: POP.white,
  WebkitTextStroke: "12px " + POP.ink,
  paintOrder: "stroke",
  textShadow: "8px 8px 0 " + POP.pink,
});

export const FRAME_W = 1920;
export const FRAME_H = 1080;

// 章ファイルで使う道具。行IDで画面を置く場所を決める。
import React from "react";
import { AbsoluteFill, interpolate, Sequence } from "remotion";
import type { TimedChapter } from "../Aircon/data/timeline";
import { clamp } from "./theme";

export type ChapterProps = { chapter: TimedChapter };

const findLine = (chapter: TimedChapter, id: string) => {
  const line = chapter.lines.find((l) => l.id === id);
  if (!line) throw new Error(`章${chapter.id}に行${id}がありません`);
  return line;
};

/** 行 id が始まるフレーム（章の頭から） */
export const startOf = (chapter: TimedChapter, id: string) =>
  findLine(chapter, id).from - chapter.from;

/** 行 id の声が終わるフレーム（章の頭から） */
export const endOf = (chapter: TimedChapter, id: string) => {
  const l = findLine(chapter, id);
  return l.from - chapter.from + l.durationInFrames;
};

/** 行 id の長さ（フレーム） */
export const lenOf = (chapter: TimedChapter, id: string) =>
  findLine(chapter, id).durationInFrames;

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** frame が a〜b の間で 0→1 */
export const ramp = (frame: number, a: number, b: number) =>
  interpolate(frame, [a, b], [0, 1], clamp);

/** frame が a〜b の間だけ true */
export const within = (frame: number, a: number, b: number) =>
  frame >= a && frame < b;

/** 先生の置き方：大きく左／小さく左下 */
export type TeacherLayout = { x: number; footY: number; height: number };
// 立ち絵は太もも下で切れているので、下端を字幕の上（y860）にそろえる
export const BIG: TeacherLayout = { x: 330, footY: 862, height: 820 };
export const SMALL: TeacherLayout = { x: 190, footY: 860, height: 440 };
export const mixLayout = (a: TeacherLayout, b: TeacherLayout, k: number): TeacherLayout => ({
  x: a.x + (b.x - a.x) * k,
  footY: a.footY + (b.footY - a.footY) * k,
  height: a.height + (b.height - a.height) * k,
});
/** frame が小さい先生の区間に入っているかを、なめらかに 0〜1 で返す */
export const smallness = (
  frame: number,
  windows: [number, number][],
  blend = 12,
) => {
  let k = 0;
  for (const [a, b] of windows) {
    const v = Math.min(
      interpolate(frame, [a, a + blend], [0, 1], clamp),
      interpolate(frame, [b - blend, b], [1, 0], clamp),
    );
    k = Math.max(k, v);
  }
  return k;
};

/**
 * from〜to の間だけ中身を出す。中身の useCurrentFrame は from で 0 に戻る。
 * to の手前 out フレームでフェードアウト。
 */
export const Show: React.FC<{
  frame: number;
  from: number;
  to?: number;
  out?: number;
  children: React.ReactNode;
}> = ({ frame, from, to = Infinity, out = 8, children }) => {
  if (frame < from || frame >= to) return null;
  const op = Number.isFinite(to) ? interpolate(frame, [to - out, to], [1, 0], clamp) : 1;
  return (
    <Sequence from={from} layout="none">
      <AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill>
    </Sequence>
  );
};

/** 行番号のリストから、ガイドを小さくする区間 [開始, 終了] を作る（続く行はつなげる） */
export const smallWindows = (chapter: TimedChapter, nums: number[], extra: Record<number, number> = {}) => {
  const out: [number, number][] = [];
  chapter.lines.forEach((line, i) => {
    const n = Number(line.id.slice(3));
    if (!nums.includes(n)) return;
    const a = line.from - chapter.from;
    const next = chapter.lines[i + 1];
    const b = (next ? next.from : chapter.from + chapter.durationInFrames) - chapter.from + (extra[n] ?? 0);
    const last = out[out.length - 1];
    if (last && last[1] === a) last[1] = b;
    else out.push([a, b]);
  });
  return out;
};

/** 章の行 id の開始・次の行の開始を返す道具 */
export const makeTimes = (chapter: TimedChapter) => {
  const s = (id: string) => startOf(chapter, id);
  const next = (id: string) => {
    const i = chapter.lines.findIndex((l) => l.id === id);
    const n = chapter.lines[i + 1];
    return (n ? n.from : chapter.from + chapter.durationInFrames) - chapter.from;
  };
  return { s, next, end: chapter.durationInFrames };
};

/** from〜to の間だけ中身を出す（フレームは章のまま）。前後を fade フレームでフェード */
export const Gate: React.FC<{
  frame: number;
  from: number;
  to?: number;
  fade?: number;
  children: React.ReactNode;
}> = ({ frame, from, to = Infinity, fade = 8, children }) => {
  if (frame < from || frame >= to) return null;
  const op = Math.min(
    interpolate(frame, [from, from + fade], [0, 1], clamp),
    Number.isFinite(to) ? interpolate(frame, [to - fade, to], [1, 0], clamp) : 1,
  );
  return <AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill>;
};

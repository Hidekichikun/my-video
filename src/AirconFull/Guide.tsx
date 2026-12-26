import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { speechEnergy } from "../Aircon/data/speech-energy";
import type { TimedChapter } from "../Aircon/data/timeline";
import { clamp } from "./theme";

/**
 * 立ち絵（public/photo/pyramid-guide/、1024×1536、太もも下で切れたバストアップ）。
 * PIL で不透明部分を測った値（2026-12-21）：
 *   neutral bbox x 42〜988 / y 24〜1535、下端の中心x 531
 *   talk    bbox x 41〜989 / y 24〜1535、下端の中心x 531
 *   blink   bbox x 41〜989 / y 24〜1535、下端の中心x 531
 *   point   bbox x 68〜990 / y 24〜1535、下端の中心x 532
 *   wonder  bbox x 196〜1007 / y 24〜1535、下端の中心x 532
 * 5枚とも頭の上端 y24・下端 y1535・頭の中心x 486〜487 でそろっているので、
 * 「下端の中心x」と「下端y」で合わせればポーズを替えても体がずれない。
 */
const IMG_W = 1024;
const IMG_H = 1536;
const POSES = {
  neutral: { file: "neutral", cx: 531, bottom: 1535, lip: true },
  talk: { file: "neutral", cx: 531, bottom: 1535, lip: true },
  point: { file: "point", cx: 532, bottom: 1535, lip: false },
  wonder: { file: "wonder", cx: 532, bottom: 1535, lip: false },
} as const;
export type PoseName = keyof typeof POSES;

const img = (name: string) => staticFile(`photo/pyramid-guide/${name}.png`);
/** talk.png の口だけを切り抜く範囲（Pyramid2 で確認済み：口の中心 x497・y379） */
const MOUTH_CLIP = "ellipse(6% 2.7% at 48.5% 24.7%)";
/** blink.png の目だけを切り抜く範囲 */
const EYE_CLIP = "polygon(34% 16%, 59% 14%, 60% 22%, 34% 24%)";

/** 行番号→ポーズの表（指定のない行は直前を続ける）から、いまのポーズと切り替わりを返す */
export const usePoseTrack = (
  chapter: TimedChapter,
  table: Record<number, PoseName>,
) => {
  const frame = useCurrentFrame();
  let pose: PoseName = table[Number(chapter.lines[0].id.slice(3))] ?? "talk";
  let since = 0;
  for (const line of chapter.lines) {
    const rel = line.from - chapter.from;
    if (rel > frame) break;
    const n = Number(line.id.slice(3));
    if (table[n] && table[n] !== pose) {
      pose = table[n];
      since = rel;
    } else if (table[n]) {
      pose = table[n];
    }
  }
  return { pose, since };
};

/** 章の中のいまのフレームで鳴っている声の音量（0〜1）。無音は0 */
export const useVolume = (chapter: TimedChapter) => {
  const frame = useCurrentFrame() + chapter.from;
  const line = chapter.lines.find(
    (l) => frame >= l.from && frame < l.from + l.durationInFrames,
  );
  return line ? (speechEnergy[line.id]?.[frame - line.from] ?? 0) : 0;
};

export type GuideProps = {
  chapter: TimedChapter;
  pose: PoseName;
  /** ポーズが切り替わった章内フレーム（切り替わりに小さく弾ませる） */
  since?: number;
  /** 下端の中心x・下端y・立ち絵の画像の高さ（px） */
  x: number;
  footY: number;
  height: number;
  opacity?: number;
  /** 下へ退場させる量（0〜1） */
  exit?: number;
};

/**
 * ガイド（2D）。
 * ・talk：neutral に talk.png の口を声の大きさで重ねる＋声に合わせて弾む
 * ・neutral：まばたきだけ
 * ・point / wonder：1枚絵のまま、声に合わせて小さく弾む・揺れる
 * 下端は切れているので、下 7% をふわっと透明にして「切り口」を見せない。
 */
export const Guide: React.FC<GuideProps> = ({
  chapter,
  pose,
  since = 0,
  x,
  footY,
  height,
  opacity = 1,
  exit = 0,
}) => {
  const frame = useCurrentFrame();
  const abs = frame + chapter.from;
  const volume = useVolume(chapter);
  const def = POSES[pose];
  const k = height / IMG_H;
  const width = IMG_W * k;
  const left = x - def.cx * k;
  const top = footY - def.bottom * k;
  const speaking = pose === "talk" || pose === "point" || pose === "wonder";

  const mouthOpen = pose === "talk" && volume > 0.13 && (abs % 7 < 5 || volume > 0.7);
  const blink = def.lip && (abs + 31) % 127 < 4;

  // ポーズ切り替えのポップ
  const pop = interpolate(frame - since, [0, 5, 10], [1.04, 0.99, 1], clamp);
  // 声で弾む（talk はいちばん大きく）
  const amp = pose === "talk" ? 9 : speaking ? 6 : 0;
  const bob = -Math.abs(volume * Math.sin(abs * 0.9)) * amp;
  const sway = speaking ? volume * Math.sin(abs * 0.55) * 1.1 : 0;
  const breathe = Math.sin(abs / 26) * 1.6;
  const imgStyle: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
  };
  const fade = "linear-gradient(to bottom, black 92%, transparent 100%)";
  return (
    <div
      data-guide={pose}
      style={{
        position: "absolute",
        left,
        top: top + exit * (height + 120),
        width,
        height,
        opacity,
        transformOrigin: `${(def.cx / IMG_W) * 100}% 100%`,
        transform: `translateY(${bob + breathe * 0.4}px) rotate(${sway}deg) scale(${pop})`,
        filter: "drop-shadow(0 4px 4px rgba(43,43,51,0.22))",
        pointerEvents: "none",
        WebkitMaskImage: fade,
        maskImage: fade,
      }}
    >
      <Img src={img(def.file)} style={imgStyle} />
      {mouthOpen ? (
        <Img src={img("talk")} style={{ ...imgStyle, clipPath: MOUTH_CLIP }} />
      ) : null}
      {blink ? <Img src={img("blink")} style={{ ...imgStyle, clipPath: EYE_CLIP }} /> : null}
    </div>
  );
};

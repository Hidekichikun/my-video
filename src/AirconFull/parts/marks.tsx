// 注記バッジ・ハンコ・熱の矢印・章タイトル・温度計の札
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { POP, POP_BODY, POP_HEADING, clamp, popOutline, popScale } from "../theme";
import { PopBackground } from "./base";

/** pink 36px の注記（「※一例」「※模式図」など）。x,y は右上角（corner=tr）か左上角 */
export const NoteBadge: React.FC<{
  text: string;
  x: number;
  y: number;
  corner?: "tr" | "tl";
  delay?: number;
  size?: number;
}> = ({ text, x, y, corner = "tr", delay = 0, size = 36 }) => {
  const f = useCurrentFrame() - delay;
  return (
    <div
      data-overlay
      style={{
        position: "absolute",
        top: y,
        ...(corner === "tr" ? { right: 1920 - x } : { left: x }),
        padding: "8px 18px",
        background: POP.pink,
        color: POP.white,
        border: `5px solid ${POP.ink}`,
        borderRadius: 16,
        boxShadow: `6px 6px 0 ${POP.ink}`,
        fontFamily: POP_BODY,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.25,
        whiteSpace: "nowrap",
        opacity: f < 0 ? 0 : 1,
        transform: `rotate(${corner === "tr" ? 1.5 : -1.5}deg) scale(${popScale(f)})`,
        transformOrigin: corner === "tr" ? "100% 0%" : "0% 0%",
      }}
    >
      {text}
    </div>
  );
};

/** 赤い×／緑の○を「ポン」と押す（0.6→1.15→1倍、8f） */
export const Stamp: React.FC<{
  kind: "x" | "o";
  x: number;
  y: number;
  size?: number;
  delay?: number;
}> = ({ kind, x, y, size = 160, delay = 0 }) => {
  const f = useCurrentFrame() - delay;
  if (f < 0) return null;
  const s = interpolate(f, [0, 5, 8], [0.6, 1.15, 1], clamp);
  const rot = kind === "x" ? -8 : 6;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        overflow: "visible",
        transform: `rotate(${rot}deg) scale(${s})`,
        opacity: interpolate(f, [0, 2], [0, 1], clamp),
      }}
    >
      {kind === "o" ? (
        <>
          <circle cx={50} cy={50} r={38} fill="none" stroke={POP.ink} strokeWidth={24} />
          <circle cx={50} cy={50} r={38} fill="none" stroke={POP.green} strokeWidth={14} />
        </>
      ) : (
        <>
          <path d="M 18 18 L 82 82 M 82 18 L 18 82" stroke={POP.ink} strokeWidth={28} strokeLinecap="round" />
          <path d="M 18 18 L 82 82 M 82 18 L 18 82" stroke={POP.red} strokeWidth={17} strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

/** 熱の矢印の形（SVG の <g>）。from→to の向き、progress で伸びる */
export const HeatArrowShape: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width?: number;
  progress?: number;
  color?: string;
  strokeWidth?: number;
  opacity?: number;
}> = ({ x1, y1, x2, y2, width = 34, progress = 1, color = POP.yellow, strokeWidth = 6, opacity = 1 }) => {
  if (progress <= 0.001) return null;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const full = Math.hypot(dx, dy);
  const len = full * progress;
  const ux = dx / full;
  const uy = dy / full;
  const nx = -uy;
  const ny = ux;
  const head = Math.min(width * 1.35, len * 0.6);
  const hw = width * 1.05;
  const sw = width / 2;
  const bx = x1 + ux * (len - head);
  const by = y1 + uy * (len - head);
  const tx = x1 + ux * len;
  const ty = y1 + uy * len;
  const pts = [
    [x1 + nx * sw, y1 + ny * sw],
    [bx + nx * sw, by + ny * sw],
    [bx + nx * hw, by + ny * hw],
    [tx, ty],
    [bx - nx * hw, by - ny * hw],
    [bx - nx * sw, by - ny * sw],
    [x1 - nx * sw, y1 - ny * sw],
  ];
  return (
    <polygon
      points={pts.map((p) => p.join(",")).join(" ")}
      fill={color}
      stroke={POP.ink}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
};

/** 画面全体の座標で描く熱の矢印 */
export const HeatArrow: React.FC<
  React.ComponentProps<typeof HeatArrowShape> & { wrong?: boolean }
> = ({ wrong, color, ...rest }) => (
  <svg
    width={1920}
    height={1080}
    style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}
  >
    <HeatArrowShape {...rest} color={color ?? (wrong ? POP.red : POP.yellow)} />
  </svg>
);

/** 温度計のアイコン */
export const ThermoArt: React.FC<{ level: number; color: string; size?: number }> = ({
  level,
  color,
  size = 120,
}) => (
  <svg width={size * 0.45} height={size} viewBox="0 0 45 100" style={{ overflow: "visible" }}>
    <rect x={12} y={4} width={21} height={70} rx={10.5} fill={POP.white} stroke={POP.ink} strokeWidth={5} />
    <rect x={17} y={10 + 60 * (1 - level)} width={11} height={64 - 60 * (1 - level)} rx={5.5} fill={color} />
    <circle cx={22.5} cy={80} r={15} fill={color} stroke={POP.ink} strokeWidth={5} />
  </svg>
);

/** 各章の頭に重ねる章タイトル（約1.6秒） */
export const ChapterTitleCard: React.FC<{
  id: string;
  title: string;
  duration?: number;
}> = ({ id, title, duration = 50 }) => {
  const f = useCurrentFrame();
  if (f >= duration) return null;
  const out = interpolate(f, [duration - 10, duration], [0, 1], clamp);
  const inY = interpolate(f, [0, 8, 13], [60, -10, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        opacity: 1 - out,
        transform: `translateY(${-out * 40}px)`,
      }}
    >
      <PopBackground />
      <AbsoluteFill
        style={{
          background: `repeating-linear-gradient(-45deg, ${POP.yellow}22 0 26px, transparent 26px 52px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 200,
          top: 250,
          width: 190,
          height: 190,
          borderRadius: "50%",
          background: POP.cyan,
          border: `8px solid ${POP.ink}`,
          boxShadow: `10px 10px 0 ${POP.ink}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: POP_HEADING,
          fontSize: 96,
          color: POP.ink,
          transform: `scale(${popScale(f)}) rotate(-6deg)`,
        }}
      >
        {id}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          width: 1920,
          top: 470,
          textAlign: "center",
          ...popOutline(title.length > 13 ? 96 : 110),
          opacity: interpolate(f, [2, 7], [0, 1], clamp),
          transform: `translateY(${inY}px)`,
        }}
      >
        {title}
      </div>
    </AbsoluteFill>
  );
};

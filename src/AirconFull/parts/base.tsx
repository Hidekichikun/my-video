// 札・矢印・大見出し・いまどこ？・白いカードなどの基本部品（MathGachaFull の parts.tsx をもとにエアコン用に整理）。
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  POP,
  POP_BODY,
  POP_HEADING,
  TONE_COLOR,
  TONE_TEXT,
  clamp,
  popOutline,
  popScale,
  type PopTone,
} from "../theme";

/** クリーム＋うすい水玉。暗い背景は使わない。 */
export const PopBackground: React.FC = () => (
  <AbsoluteFill style={{ background: POP.cream }}>
    <AbsoluteFill
      style={{
        opacity: 0.06,
        backgroundImage: `radial-gradient(${POP.ink} 3px, transparent 3px)`,
        backgroundSize: "38px 38px",
      }}
    />
  </AbsoluteFill>
);

/** 札：角丸22・枠ink6・ぼかし無しの影・少し傾ける・バネで出る */
export const PopBadge: React.FC<{
  children: React.ReactNode;
  tone?: PopTone;
  size?: number;
  angle?: number;
  delay?: number;
  /** バネを使わず出しっぱなしにする */
  still?: boolean;
  style?: React.CSSProperties;
}> = ({ children, tone = "term", size = 56, angle = -2, delay = 0, still = false, style }) => {
  const f = useCurrentFrame() - delay;
  return (
    <div
      data-overlay
      style={{
        display: "inline-flex",
        justifyContent: "center",
        alignItems: "center",
        boxSizing: "border-box",
        padding: `${Math.round(size * 0.3)}px ${Math.round(size * 0.48)}px`,
        background: TONE_COLOR[tone],
        color: TONE_TEXT[tone],
        border: `6px solid ${POP.ink}`,
        borderRadius: 22,
        boxShadow: `8px 8px 0 ${POP.ink}`,
        fontFamily: POP_HEADING,
        fontWeight: 400,
        fontSize: size,
        lineHeight: 1.25,
        textAlign: "center",
        whiteSpace: "nowrap",
        opacity: still ? 1 : f < 0 ? 0 : 1,
        transform: `rotate(${angle}deg) scale(${still ? 1 : popScale(f)})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** 中心 (x, y) に置く札 */
export const BadgeAt: React.FC<
  React.ComponentProps<typeof PopBadge> & { x: number; y: number }
> = ({ x, y, style, ...rest }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, -50%)",
      ...style,
    }}
  >
    <PopBadge {...rest} />
  </div>
);

/** pink の太い矢印（サムネと同じ形） */
export const PopArrow: React.FC<{
  width?: number;
  height?: number;
  color?: string;
  rotate?: number;
}> = ({ width = 110, height = 90, color = POP.pink, rotate = 0 }) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 120 100"
    style={{ flexShrink: 0, overflow: "visible", transform: `rotate(${rotate}deg)` }}
  >
    <path
      d="M 5 30 H 66 V 7 L 114 50 L 66 93 V 70 H 5 Z"
      fill={color}
      stroke={POP.ink}
      strokeWidth={6}
      strokeLinejoin="round"
    />
  </svg>
);

/** 「A → B」の札（用語 cyan → 意味 yellow） */
export const TermPair: React.FC<{
  term: React.ReactNode;
  meaning: React.ReactNode;
  x: number;
  y: number;
  size?: number;
  meaningDelay?: number;
  termTone?: PopTone;
  meaningTone?: PopTone;
}> = ({ term, meaning, x, y, size = 60, meaningDelay = 10, termTone = "term", meaningTone = "meaning" }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        display: "flex",
        alignItems: "center",
        gap: 26,
      }}
    >
      <PopBadge tone={termTone} size={size} angle={-2}>
        {term}
      </PopBadge>
      <div style={{ opacity: f >= meaningDelay - 4 ? 1 : 0, transform: `scale(${popScale(f, meaningDelay - 4)})` }}>
        <PopArrow width={size * 1.6} height={size * 1.3} />
      </div>
      <PopBadge tone={meaningTone} size={size} angle={2} delay={meaningDelay}>
        {meaning}
      </PopBadge>
    </div>
  );
};

/** 中央に出す大きな文字（タイトル・問い） */
export const PopTitle: React.FC<{
  children: React.ReactNode;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, size = 110, style }) => {
  const f = useCurrentFrame();
  return (
    <div
      data-overlay
      style={{
        position: "absolute",
        textAlign: "center",
        whiteSpace: "nowrap",
        ...popOutline(size),
        opacity: Math.min(1, f / 4),
        transform: `translateY(${interpolate(f, [0, 6, 12], [35, -8, 0], clamp)}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** いまどこ？バッジ：「③ 冷房の1周」 */
const CIRCLED = ["⓪", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧"];
export const NowBadge: React.FC<{
  id: string;
  title: string;
  side?: "left" | "right";
}> = ({ id, title, side = "left" }) => (
  <PopBadge
    tone="term"
    size={30}
    angle={0}
    still
    style={{
      position: "absolute",
      top: 40,
      ...(side === "left" ? { left: 40 } : { right: 40 }),
      padding: "12px 22px",
    }}
  >
    {`${CIRCLED[Number(id)]} ${title}`}
  </PopBadge>
);

/** 白い角丸カード（枠 ink 6・影 10px） */
export const PopCard: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  children?: React.ReactNode;
  bg?: string;
  angle?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ x, y, w, h, children, bg = POP.white, angle = 0, delay = 0, style }) => {
  const f = useCurrentFrame() - delay;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        boxSizing: "border-box",
        background: bg,
        border: `6px solid ${POP.ink}`,
        borderRadius: 30,
        boxShadow: `10px 10px 0 ${POP.ink}`,
        opacity: f < 0 ? 0 : 1,
        transform: `rotate(${angle}deg) scale(${popScale(f)})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const bodyText = (size = 40, color: string = POP.ink): React.CSSProperties => ({
  fontFamily: POP_BODY,
  fontWeight: 800,
  fontSize: size,
  color,
});

export const headText = (size = 48, color: string = POP.ink): React.CSSProperties => ({
  fontFamily: POP_HEADING,
  fontWeight: 400,
  fontSize: size,
  color,
  lineHeight: 1.25,
});

/** SVG の中の文字（Dela Gothic One、白縁つき） */
export const SvgLabel: React.FC<{
  x: number;
  y: number;
  children: React.ReactNode;
  size?: number;
  fill?: string;
  stroke?: string;
  anchor?: "start" | "middle" | "end";
  body?: boolean;
}> = ({ x, y, children, size = 34, fill = POP.ink, stroke = POP.white, anchor = "middle", body = false }) => (
  <text
    x={x}
    y={y}
    textAnchor={anchor}
    dominantBaseline="central"
    fontFamily={body ? POP_BODY : POP_HEADING}
    fontWeight={body ? 800 : 400}
    fontSize={size}
    fill={fill}
    stroke={stroke}
    strokeWidth={size * 0.22}
    paintOrder="stroke"
    strokeLinejoin="round"
  >
    {children}
  </text>
);

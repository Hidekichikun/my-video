// キーワード・アイコン8種（すべて手描き SVG、同じ丸枠・同じ線幅）と、行の頭に出す IconCallout
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { POP, clamp, popScale } from "../theme";
import { PopBadge } from "./base";

export type IconName =
  | "heat"
  | "refrigerant"
  | "compressor"
  | "valve"
  | "fourway"
  | "drop"
  | "inverter"
  | "cop";

export const ICON_LABEL: Record<IconName, string> = {
  heat: "熱",
  refrigerant: "冷媒",
  compressor: "圧縮機",
  valve: "膨張弁",
  fourway: "四方弁",
  drop: "水滴",
  inverter: "インバーター",
  cop: "COP",
};

const INK = POP.ink;

/** 線の外側に ink の縁取りをつけた太線 */
const Stroke: React.FC<{ d: string; color: string; w?: number }> = ({ d, color, w = 6 }) => (
  <>
    <path d={d} fill="none" stroke={INK} strokeWidth={w + 5} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </>
);

/** 熱のつぶ（red の丸）。ほかの図でも使う */
export const HeatDot: React.FC<{ cx: number; cy: number; r?: number; sw?: number }> = ({ cx, cy, r = 10, sw = 3 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={POP.red} stroke={INK} strokeWidth={sw} />
    <circle cx={cx - r * 0.35} cy={cy - r * 0.35} r={r * 0.28} fill={POP.white} opacity={0.75} />
  </g>
);

/** 稲妻（電気） */
export const BoltPath: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M 14 0 L 0 22 H 10 L 4 40 L 22 14 H 12 L 18 0 Z"
    fill={POP.yellow}
    stroke={INK}
    strokeWidth={3.5 / s}
    strokeLinejoin="round"
  />
);

export const IconArt: React.FC<{ name: IconName; needle?: number; t?: number }> = ({ name, needle = 0.7, t = 0 }) => {
  switch (name) {
    case "heat":
      return (
        <g>
          {[34, 50, 66].map((x, i) => (
            <Stroke
              key={x}
              d={`M ${x} 42 C ${x - 7} 36, ${x + 7} 30, ${x} 24 S ${x - 6} 14, ${x} ${10 + i * 0}`}
              color={POP.yellow}
              w={5}
            />
          ))}
          <circle cx={50} cy={66} r={21} fill={POP.red} stroke={INK} strokeWidth={5} />
          <circle cx={42} cy={58} r={6} fill={POP.white} opacity={0.7} />
        </g>
      );
    case "refrigerant":
      return (
        <g>
          <rect x={46} y={20} width={36} height={32} rx={3} fill="#E9B76C" stroke={INK} strokeWidth={4.5} />
          <path d="M 46 30 H 82 M 64 20 V 30" stroke={INK} strokeWidth={3} />
          <rect x={20} y={32} width={40} height={56} rx={20} fill={POP.cyan} stroke={INK} strokeWidth={5} />
          <path d="M 20 60 H 60" stroke={INK} strokeWidth={3} />
          <ellipse cx={32} cy={46} rx={5} ry={9} fill={POP.white} opacity={0.75} />
          <path d="M 58 44 L 66 50" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case "compressor":
      return (
        <g>
          <path d="M 31 44 V 66 A 19 7 0 0 0 69 66 V 44" fill={POP.yellow} stroke={INK} strokeWidth={5} />
          <ellipse cx={50} cy={44} rx={19} ry={7} fill="#FFF0A0" stroke={INK} strokeWidth={5} />
          <path d="M 50 8 V 26 M 41 18 L 50 30 L 59 18" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 50 8 V 26 M 41 18 L 50 30 L 59 18" fill="none" stroke={POP.pink} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 50 94 V 80 M 41 86 L 50 76 L 59 86" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 50 94 V 80 M 41 86 L 50 76 L 59 86" fill="none" stroke={POP.pink} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "valve":
      return (
        <g>
          <path
            d="M 8 36 H 38 L 48 47 L 58 36 H 92 V 64 H 58 L 48 53 L 38 64 H 8 Z"
            fill={POP.pink}
            stroke={INK}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <rect x={10} y={42} width={26} height={16} fill={POP.cyan} opacity={0.9} />
          {[
            [70, 50, 5],
            [81, 44, 4],
            [83, 56, 3.5],
          ].map(([x, y, r]) => (
            <circle key={x + "-" + y} cx={x} cy={y} r={r} fill={POP.white} stroke={INK} strokeWidth={2.5} />
          ))}
        </g>
      );
    case "fourway":
      return (
        <g>
          <path d="M 40 10 H 60 V 40 H 90 V 60 H 60 V 90 H 40 V 60 H 10 V 40 H 40 Z" fill={POP.cyan} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <g transform={`rotate(${t * 90} 50 50)`}>
            <path d="M 30 36 A 22 22 0 0 1 70 38" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
            <path d="M 30 36 A 22 22 0 0 1 70 38" fill="none" stroke={POP.pink} strokeWidth={6} strokeLinecap="round" />
            <path d="M 64 26 L 76 40 L 60 44 Z" fill={POP.pink} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d="M 70 64 A 22 22 0 0 1 30 62" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
            <path d="M 70 64 A 22 22 0 0 1 30 62" fill="none" stroke={POP.pink} strokeWidth={6} strokeLinecap="round" />
            <path d="M 36 74 L 24 60 L 40 56 Z" fill={POP.pink} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </g>
        </g>
      );
    case "drop":
      return (
        <g>
          <path
            d="M 50 10 C 62 30, 76 46, 76 62 A 26 26 0 0 1 24 62 C 24 46, 38 30, 50 10 Z"
            fill="#2FB3E6"
            stroke={INK}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <path d="M 38 58 C 36 66, 40 74, 47 77" fill="none" stroke={POP.white} strokeWidth={6} strokeLinecap="round" />
          <circle cx={41} cy={48} r={3.5} fill={POP.white} />
        </g>
      );
    case "inverter": {
      const a = Math.PI * (1 - needle);
      return (
        <g>
          <path d="M 12 66 A 38 38 0 0 1 88 66 Z" fill={POP.white} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M 20 66 A 30 30 0 0 1 80 66" fill="none" stroke={POP.green} strokeWidth={9} />
          {[0, 0.25, 0.5, 0.75, 1].map((k) => {
            const ang = Math.PI * (1 - k);
            return (
              <path
                key={k}
                d={`M ${50 + Math.cos(ang) * 24} ${66 - Math.sin(ang) * 24} L ${50 + Math.cos(ang) * 30} ${66 - Math.sin(ang) * 30}`}
                stroke={INK}
                strokeWidth={3}
              />
            );
          })}
          <path d={`M 50 66 L ${50 + Math.cos(a) * 27} ${66 - Math.sin(a) * 27}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <circle cx={50} cy={66} r={6} fill={POP.pink} stroke={INK} strokeWidth={3} />
          <rect x={26} y={74} width={48} height={14} rx={7} fill={POP.green} stroke={INK} strokeWidth={3.5} />
        </g>
      );
    }
    case "cop":
      return (
        <g>
          <path d="M 12 70 H 88" stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <path d="M 50 70 L 42 86 H 58 Z" fill={POP.yellow} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <BoltPath x={14} y={28} s={0.95} />
          {[
            [62, 62],
            [74, 62],
            [86, 62],
            [68, 50],
            [80, 50],
          ].map(([x, y]) => (
            <HeatDot key={x + "-" + y} cx={x} cy={y} r={6} sw={2.5} />
          ))}
          <path d="M 38 46 H 50 M 45 41 L 51 46 L 45 51" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
  }
};

/** 丸枠（ink 8px、影 8px）の中にアイコン。showLabel で下に yellow 札 */
export const KeywordIcon: React.FC<{
  name: IconName;
  size?: number;
  showLabel?: boolean;
  label?: string;
  glow?: number;
  needle?: number;
  spin?: number;
  delay?: number;
  still?: boolean;
  bg?: string;
}> = ({ name, size = 200, showLabel = false, label, glow = 0, needle, spin, delay = 0, still = false, bg = POP.white }) => {
  const f = useCurrentFrame() - delay;
  const s = still ? 1 : popScale(f);
  return (
    <div
      style={{
        width: size,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: still || f >= 0 ? 1 : 0,
        transform: `scale(${s})`,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          boxSizing: "border-box",
          borderRadius: "50%",
          border: `${Math.max(5, size * 0.04)}px solid ${POP.ink}`,
          boxShadow: `${size * 0.04}px ${size * 0.04}px 0 ${POP.ink}${glow > 0 ? `, 0 0 0 ${glow * size * 0.08}px ${POP.yellow}` : ""}`,
          background: bg,
          overflow: "hidden",
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 100 100">
          <IconArt name={name} needle={needle} t={spin} />
        </svg>
      </div>
      {showLabel ? (
        <PopBadge tone="meaning" size={Math.max(22, Math.round(size * 0.17))} angle={-2} still style={{ marginTop: size * 0.09, padding: `${size * 0.04}px ${size * 0.08}px` }}>
          {label ?? ICON_LABEL[name]}
        </PopBadge>
      ) : null}
    </div>
  );
};

/** 中心 (x,y) にアイコンを置く */
export const IconAt: React.FC<React.ComponentProps<typeof KeywordIcon> & { x: number; y: number }> = ({ x, y, size = 200, ...rest }) => (
  <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2 }}>
    <KeywordIcon size={size} {...rest} />
  </div>
);

/**
 * 行の頭でアイコンをポンと出し、hold フレーム後に右上へ縮んで消える。
 * 同じ言葉はいつも同じ場所（既定：右上 x1740,y200）に出る＝再登場の合図。
 */
export const IconCallout: React.FC<{
  name: IconName;
  x?: number;
  y?: number;
  size?: number;
  hold?: number;
}> = ({ name, x = 1740, y = 200, size = 150, hold = 54 }) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [hold, hold + 12], [0, 1], clamp);
  if (out >= 1) return null;
  const glow = interpolate(f, [4, 12, 24], [0, 1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        transform: `translate(${out * 60}px, ${-out * 90}px) scale(${1 - out * 0.7})`,
        opacity: 1 - out,
      }}
    >
      <KeywordIcon name={name} size={size} showLabel glow={glow} />
    </div>
  );
};

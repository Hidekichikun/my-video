// 章の中で使う小さなイラスト（すべて SVG 手描き。AI 画像は使わない）
import React from "react";
import { POP } from "../theme";
import { AIR } from "../theme";
import { BoltPath, HeatDot } from "./icons";

const INK = POP.ink;

/** 室内機（壁掛け）。w 幅 */
export const IndoorUnitArt: React.FC<{ w?: number; blow?: number }> = ({ w = 300, blow = 0 }) => (
  <svg width={w} height={w * 0.5} viewBox="0 0 200 100" style={{ overflow: "visible" }}>
    <rect x={6} y={8} width={188} height={62} rx={18} fill={POP.white} stroke={INK} strokeWidth={6} />
    <path d="M 22 54 H 178" stroke={INK} strokeWidth={4} />
    <rect x={150} y={22} width={24} height={8} rx={4} fill={POP.green} stroke={INK} strokeWidth={2.5} />
    {[0, 1, 2].map((i) => (
      <path
        key={i}
        d={`M ${50 + i * 50} 78 q 8 ${10 + blow * 4} 0 ${20 + blow * 6}`}
        fill="none"
        stroke={POP.cyan}
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.9}
      />
    ))}
  </svg>
);

/** 室外機（ファン付き）。spin はファンの回転角 */
export const OutdoorUnitArt: React.FC<{ w?: number; spin?: number; frost?: number }> = ({ w = 300, spin = 0, frost = 0 }) => (
  <svg width={w} height={w * 0.75} viewBox="0 0 200 150" style={{ overflow: "visible" }}>
    <rect x={8} y={10} width={184} height={124} rx={14} fill={AIR.steel} stroke={INK} strokeWidth={6} />
    <circle cx={78} cy={72} r={46} fill={POP.white} stroke={INK} strokeWidth={5} />
    <g transform={`rotate(${spin} 78 72)`}>
      {[0, 120, 240].map((a) => (
        <ellipse key={a} cx={78} cy={50} rx={11} ry={21} fill={POP.cyan} stroke={INK} strokeWidth={3.5} transform={`rotate(${a} 78 72)`} />
      ))}
    </g>
    <circle cx={78} cy={72} r={7} fill={INK} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <path key={i} d={`M 140 ${30 + i * 16} H 178`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
    ))}
    {frost > 0 ? (
      <path
        d="M 14 16 l 10 8 l 8 -6 l 10 8 l 10 -7 l 9 8 l 10 -7 l 10 8 l 10 -7 l 10 8 l 9 -7 l 10 8 l 10 -7 l 10 8 l 10 -7 l 10 8 l 8 -6"
        fill="none"
        stroke={POP.white}
        strokeWidth={8}
        opacity={frost}
        strokeLinejoin="round"
      />
    ) : null}
    <rect x={20} y={134} width={22} height={10} fill={INK} />
    <rect x={158} y={134} width={22} height={10} fill={INK} />
  </svg>
);

/** 冷媒カプセル（段ボールを背負う）。carry で箱の中に熱のつぶ */
export const CapsuleCarrier: React.FC<{ size?: number; carry?: boolean; step?: number }> = ({ size = 160, carry = true, step = 0 }) => {
  const legA = Math.sin(step) * 8;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
      <path d={`M 34 86 l ${legA * 0.6} 10 M 46 86 l ${-legA * 0.6} 10`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <rect x={44} y={14} width={42} height={36} rx={3} fill="#E9B76C" stroke={INK} strokeWidth={4.5} />
      <path d="M 44 26 H 86 M 65 14 V 26" stroke={INK} strokeWidth={3} />
      {carry ? <HeatDot cx={65} cy={38} r={8} sw={2.5} /> : null}
      <rect x={18} y={28} width={44} height={62} rx={22} fill={POP.cyan} stroke={INK} strokeWidth={5} />
      <path d="M 18 60 H 62" stroke={INK} strokeWidth={3} />
      <ellipse cx={31} cy={44} rx={5} ry={10} fill={POP.white} opacity={0.75} />
    </svg>
  );
};

/** 「冷気を作る工場」（煙突から雪の結晶） */
export const FactoryArt: React.FC<{ w?: number; t?: number }> = ({ w = 420, t = 0 }) => (
  <svg width={w} height={w * 0.8} viewBox="0 0 200 160" style={{ overflow: "visible" }}>
    <rect x={124} y={20} width={26} height={70} fill={AIR.steel} stroke={INK} strokeWidth={5} />
    <path d="M 20 150 V 80 L 60 100 V 80 L 100 100 V 80 L 140 100 V 90 H 180 V 150 Z" fill={POP.white} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    {[40, 80, 120].map((x) => (
      <rect key={x} x={x} y={116} width={22} height={18} fill={POP.cyan} stroke={INK} strokeWidth={4} />
    ))}
    {[0, 1, 2].map((i) => {
      const y = 6 - ((t * 0.8 + i * 22) % 60);
      const x = 137 + Math.sin((t + i * 30) / 10) * 10 + i * 6;
      return (
        <g key={i} transform={`translate(${x} ${y})`} opacity={0.95}>
          {[0, 60, 120].map((a) => (
            <path key={a} d="M -9 0 H 9" stroke={POP.cyan} strokeWidth={4} strokeLinecap="round" transform={`rotate(${a})`} />
          ))}
        </g>
      );
    })}
  </svg>
);

/** 圧力ゲージ。v=0〜1 で針 */
export const GaugeArt: React.FC<{ size?: number; v: number; label?: string }> = ({ size = 300, v, label }) => {
  const a = Math.PI * (1.15 - v * 1.3);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
      <circle cx={50} cy={50} r={44} fill={POP.white} stroke={INK} strokeWidth={6} />
      <path d="M 18 66 A 36 36 0 1 1 82 66" fill="none" stroke={POP.cyan} strokeWidth={7} />
      <path d="M 66 21 A 36 36 0 0 1 82 66" fill="none" stroke={POP.pink} strokeWidth={7} />
      {Array.from({ length: 9 }, (_, i) => {
        const ang = Math.PI * (1.15 - (i / 8) * 1.3);
        return (
          <path
            key={i}
            d={`M ${50 + Math.cos(ang) * 28} ${50 - Math.sin(ang) * 28} L ${50 + Math.cos(ang) * 34} ${50 - Math.sin(ang) * 34}`}
            stroke={INK}
            strokeWidth={2.5}
          />
        );
      })}
      <path d={`M 50 50 L ${50 + Math.cos(a) * 30} ${50 - Math.sin(a) * 30}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle cx={50} cy={50} r={6} fill={POP.pink} stroke={INK} strokeWidth={3} />
      {label ? (
        <text x={50} y={78} textAnchor="middle" fontSize={11} fontWeight={800} fill={INK}>
          {label}
        </text>
      ) : null}
    </svg>
  );
};

/** 鍋（山の上の鍋／圧力鍋）。bubbles 0〜1 */
export const PotArt: React.FC<{ w?: number; pressure?: boolean; bubbles?: number; t?: number }> = ({ w = 300, pressure = false, bubbles = 1, t = 0 }) => (
  <svg width={w} height={w * 0.8} viewBox="0 0 150 120" style={{ overflow: "visible" }}>
    <path d="M 40 112 L 50 98 H 100 L 110 112" fill={POP.red} stroke={INK} strokeWidth={4} opacity={0.9} />
    <path d="M 22 40 H 128 V 86 A 14 14 0 0 1 114 100 H 36 A 14 14 0 0 1 22 86 Z" fill={pressure ? AIR.steel : "#E5E8EE"} stroke={INK} strokeWidth={6} />
    <path d="M 28 58 H 122" stroke={POP.cyan} strokeWidth={6} opacity={0.6} />
    {Array.from({ length: 6 }, (_, i) => {
      const y = 92 - ((t * 1.2 + i * 9) % 34);
      return bubbles > 0 ? (
        <circle key={i} cx={38 + i * 15} cy={y} r={3 + (i % 3)} fill={POP.white} stroke={INK} strokeWidth={2} opacity={bubbles} />
      ) : null;
    })}
    {pressure ? (
      <>
        <path d="M 16 40 H 134 V 30 A 6 6 0 0 0 128 24 H 22 A 6 6 0 0 0 16 30 Z" fill={POP.yellow} stroke={INK} strokeWidth={5} />
        <rect x={68} y={10} width={14} height={14} fill={POP.pink} stroke={INK} strokeWidth={4} />
        <path d="M 6 32 H 16 M 134 32 H 144" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d="M 14 44 H 22 M 128 44 H 136" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M ${55 + i * 20} 30 q -6 -8 0 -16 q 6 -8 0 -16`} fill="none" stroke={AIR.gray} strokeWidth={4} strokeLinecap="round" />
        ))}
      </>
    )}
  </svg>
);

/** 山（雪のてっぺん） */
export const MountainArt: React.FC<{ w?: number }> = ({ w = 300 }) => (
  <svg width={w} height={w * 0.5} viewBox="0 0 200 100" style={{ overflow: "visible" }}>
    <path d="M 4 96 L 70 16 L 104 56 L 130 30 L 196 96 Z" fill="#8FCB8F" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M 52 38 L 70 16 L 86 36 L 78 42 L 70 34 L 62 44 Z" fill={POP.white} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
  </svg>
);

/** 水くみポンプの比喩（低い池 → ポンプ → 高い池）。k は水滴の進み */
export const PumpArt: React.FC<{ w?: number; k: number; heat?: number }> = ({ w = 900, k, heat = 0 }) => (
  <svg width={w} height={w * 0.55} viewBox="0 0 400 220" style={{ overflow: "visible" }}>
    <path d="M 10 200 H 140 V 170 H 10 Z" fill={POP.cyan} stroke={INK} strokeWidth={5} opacity={0.85} />
    <path d="M 260 80 H 390 V 50 H 260 Z" fill={POP.red} stroke={INK} strokeWidth={5} opacity={0.85} />
    <text x={75} y={226} textAnchor="middle" fontSize={22} fontWeight={800} fill={INK}>低い温度</text>
    <text x={325} y={40} textAnchor="middle" fontSize={22} fontWeight={800} fill={INK}>高い温度</text>
    <path d="M 100 180 V 120 H 200 V 70 H 300 V 65" fill="none" stroke={INK} strokeWidth={16} strokeLinejoin="round" />
    <path d="M 100 180 V 120 H 200 V 70 H 300 V 65" fill="none" stroke={POP.white} strokeWidth={8} strokeLinejoin="round" />
    <rect x={170} y={100} width={60} height={50} rx={10} fill={POP.yellow} stroke={INK} strokeWidth={5} />
    <text x={200} y={131} textAnchor="middle" fontSize={16} fontWeight={800} fill={INK}>ポンプ</text>
    <BoltPath x={232} y={140} s={1.1} />
    {Array.from({ length: 5 }, (_, i) => {
      const p = (k + i / 5) % 1;
      const pts = [
        [100, 180],
        [100, 120],
        [200, 120],
        [200, 70],
        [300, 70],
      ];
      const seg = [60, 100, 50, 100];
      const total = 310;
      let d = p * total;
      let x = 100;
      let y = 180;
      for (let s = 0; s < 4; s++) {
        if (d <= seg[s]) {
          const a = pts[s];
          const b = pts[s + 1];
          x = a[0] + ((b[0] - a[0]) * d) / seg[s];
          y = a[1] + ((b[1] - a[1]) * d) / seg[s];
          break;
        }
        d -= seg[s];
      }
      return heat > 0.5 ? (
        <HeatDot key={i} cx={x} cy={y} r={9} sw={3} />
      ) : (
        <circle key={i} cx={x} cy={y} r={8} fill={POP.cyan} stroke={INK} strokeWidth={3} />
      );
    })}
  </svg>
);

/** 地球 */
export const GlobeArt: React.FC<{ size?: number; blanket?: boolean }> = ({ size = 260, blanket = false }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
    <circle cx={50} cy={50} r={40} fill={POP.cyan} stroke={INK} strokeWidth={5} />
    <path d="M 28 30 q 10 -6 18 2 q 6 8 -2 14 q -10 4 -14 12 q -8 -10 -2 -28 Z M 58 52 q 12 -4 18 6 q 2 12 -10 18 q -10 -4 -8 -24 Z M 60 20 q 8 0 12 6 q -6 4 -12 -6 Z" fill={POP.green} stroke={INK} strokeWidth={3} />
    {blanket ? <path d="M 8 50 A 42 42 0 0 1 92 50" fill="none" stroke={POP.red} strokeWidth={9} strokeDasharray="10 6" opacity={0.8} /> : null}
  </svg>
);

/** 回収ボンベ */
export const CylinderArt: React.FC<{ w?: number; fill?: number }> = ({ w = 200, fill = 0.5 }) => (
  <svg width={w} height={w * 1.6} viewBox="0 0 100 160" style={{ overflow: "visible" }}>
    <rect x={40} y={4} width={20} height={16} fill={AIR.steel} stroke={INK} strokeWidth={4} />
    <rect x={14} y={20} width={72} height={134} rx={30} fill={POP.white} stroke={INK} strokeWidth={6} />
    <clipPath id="cyl-clip">
      <rect x={17} y={23} width={66} height={128} rx={27} />
    </clipPath>
    <rect x={14} y={154 - 130 * fill} width={72} height={130 * fill} fill={POP.cyan} clipPath="url(#cyl-clip)" />
    <rect x={14} y={60} width={72} height={26} fill={POP.green} stroke={INK} strokeWidth={4} />
    <text x={50} y={78} textAnchor="middle" fontSize={15} fontWeight={800} fill={POP.white}>回収</text>
  </svg>
);

/** 電気メーター（円盤がくるくる回る） */
export const MeterArt: React.FC<{ size?: number; spin: number }> = ({ size = 300, spin }) => (
  <svg width={size} height={size * 1.1} viewBox="0 0 100 110" style={{ overflow: "visible" }}>
    <rect x={10} y={6} width={80} height={98} rx={14} fill={POP.white} stroke={INK} strokeWidth={6} />
    <rect x={22} y={18} width={56} height={18} rx={4} fill={INK} />
    <text x={50} y={32} textAnchor="middle" fontSize={13} fontWeight={800} fill={POP.yellow} fontFamily="monospace">
      {String(Math.floor(1234 + spin / 30)).padStart(5, "0")}
    </text>
    <ellipse cx={50} cy={66} rx={30} ry={10} fill={AIR.steel} stroke={INK} strokeWidth={4} />
    <rect x={50 + Math.cos(spin / 8) * 26 - 3} y={60} width={6} height={12} fill={POP.red} opacity={Math.sin(spin / 8) > 0 ? 1 : 0.35} />
    <BoltPath x={42} y={78} s={0.55} />
  </svg>
);

/** ドライボタン */
export const DryButtonArt: React.FC<{ size?: number; press?: number }> = ({ size = 320, press = 0 }) => (
  <svg width={size} height={size * 0.62} viewBox="0 0 160 100" style={{ overflow: "visible" }}>
    <rect x={6} y={6} width={148} height={88} rx={20} fill={AIR.grayLight} stroke={INK} strokeWidth={6} />
    <rect x={22} y={20 + press * 4} width={116} height={56} rx={16} fill={POP.cyan} stroke={INK} strokeWidth={5} />
    <text x={80} y={58 + press * 4} textAnchor="middle" fontSize={30} fontWeight={800} fill={INK}>ドライ</text>
  </svg>
);

/** 傘と雨 */
export const UmbrellaArt: React.FC<{ size?: number; t: number }> = ({ size = 240, t }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
    {Array.from({ length: 8 }, (_, i) => {
      const x = 6 + i * 12;
      const y = ((t * 2 + i * 13) % 50) - 4;
      return <path key={i} d={`M ${x} ${y} l -3 8`} stroke={POP.cyan} strokeWidth={3.5} strokeLinecap="round" />;
    })}
    <path d="M 14 52 A 36 30 0 0 1 86 52 Q 77 46 68 52 Q 59 46 50 52 Q 41 46 32 52 Q 23 46 14 52 Z" fill={POP.pink} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
    <path d="M 50 52 V 86 q 0 8 -8 8 q -6 0 -7 -6" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
  </svg>
);

/** 自転車の空気入れ（押すと温かい波線） */
export const BikePumpArt: React.FC<{ w?: number; press: number }> = ({ w = 280, press }) => (
  <svg width={w} height={w * 0.72} viewBox="0 0 140 100" style={{ overflow: "visible" }}>
    <rect x={30} y={34} width={30} height={60} rx={4} fill={POP.white} stroke={INK} strokeWidth={5} />
    <rect x={33} y={44 + press * 30} width={24} height={50 - press * 30} fill={POP.red} opacity={0.25 + press * 0.55} />
    <path d={`M 45 ${44 + press * 30} V ${10 + press * 30}`} stroke={INK} strokeWidth={6} />
    <rect x={20} y={4 + press * 30} width={50} height={10} rx={5} fill={POP.yellow} stroke={INK} strokeWidth={4} />
    <path d="M 60 84 C 80 84, 90 70, 110 76" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    {[0, 1, 2].map((i) => (
      <path
        key={i}
        d={`M ${78 + i * 16} ${46 - i * 2} q -5 -7 0 -14 q 5 -7 0 -14`}
        fill="none"
        stroke={POP.red}
        strokeWidth={4.5}
        strokeLinecap="round"
        opacity={press}
      />
    ))}
  </svg>
);

/** 車のスピードメーター（針が下がる） */
export const SpeedoArt: React.FC<{ w?: number; v: number }> = ({ w = 300, v }) => {
  const a = Math.PI * (1 - v);
  return (
    <svg width={w} height={w * 0.62} viewBox="0 0 160 100" style={{ overflow: "visible" }}>
      <path d="M 10 90 A 70 70 0 0 1 150 90 Z" fill={POP.white} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M 24 90 A 56 56 0 0 1 136 90" fill="none" stroke={POP.green} strokeWidth={10} />
      <path d="M 116 44 A 56 56 0 0 1 136 90" fill="none" stroke={POP.pink} strokeWidth={10} />
      <path d={`M 80 90 L ${80 + Math.cos(a) * 50} ${90 - Math.sin(a) * 50}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <circle cx={80} cy={90} r={9} fill={POP.yellow} stroke={INK} strokeWidth={4} />
    </svg>
  );
};

/** 荷台のトラック（熱を積む／降ろす） */
export const TruckArt: React.FC<{ w?: number; load: number; t?: number }> = ({ w = 420, load, t = 0 }) => (
  <svg width={w} height={w * 0.55} viewBox="0 0 200 110" style={{ overflow: "visible" }}>
    <rect x={8} y={30} width={118} height={52} rx={6} fill={POP.cyan} stroke={INK} strokeWidth={5} />
    <path d="M 126 46 H 166 L 190 66 V 82 H 126 Z" fill={POP.yellow} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <rect x={146} y={52} width={22} height={14} fill={POP.white} stroke={INK} strokeWidth={3} />
    {[40, 100, 164].map((x) => (
      <g key={x} transform={`rotate(${t * 6} ${x} 86)`}>
        <circle cx={x} cy={86} r={14} fill={INK} />
        <circle cx={x} cy={86} r={5} fill={AIR.steel} />
      </g>
    ))}
    {Array.from({ length: 4 }, (_, i) => (
      <g key={i} opacity={load > i / 4 ? 1 : 0.15}>
        <HeatDot cx={28 + i * 27} cy={56} r={11} sw={3} />
      </g>
    ))}
  </svg>
);

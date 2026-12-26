// 05章の図：コップの水滴・露点の目盛り・フィンの断面・ドレン（DewPointCupAndFin）と、ドライ2方式（DryModeCompare）
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { AIR, POP, POP_BODY, POP_HEADING, clamp, mulberry32, popScale } from "../theme";
import { PopBadge } from "../parts/base";

const R = (() => {
  const r = mulberry32(19);
  return Array.from({ length: 120 }, () => r());
})();

const Drop: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) =>
  s <= 0.02 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 0 -14 C 6 -6, 10 0, 10 5 A 10 10 0 0 1 -10 5 C -10 0, -6 -6, 0 -14 Z" fill="#7FD6F5" stroke={POP.ink} strokeWidth={3} />
      <circle cx={-3} cy={3} r={2.5} fill={POP.white} />
    </g>
  );

/** 氷水のコップ。水滴が育ち、空気中の水蒸気の点が寄ってくる */
export const CupScene: React.FC<{ cx?: number; cy?: number; grow?: number }> = ({ cx = 980, cy = 470, grow }) => {
  const f = useCurrentFrame();
  const g = grow ?? interpolate(f, [10, 110], [0, 1], clamp);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: `${cx}px ${cy}px` }}>
      {/* 水蒸気の点 */}
      {Array.from({ length: 26 }, (_, i) => {
        const a = R[i] * Math.PI * 2;
        const d0 = 330 + R[i + 30] * 140;
        const p = ((f * 0.8 + R[i + 60] * 100) % 100) / 100;
        const d = d0 * (1 - p * 0.6);
        return <circle key={i} cx={cx + Math.cos(a) * d} cy={cy + Math.sin(a) * d * 0.7} r={7} fill={POP.white} stroke={POP.cyan} strokeWidth={4} opacity={interpolate(p, [0, 0.2, 0.8, 1], [0, 0.9, 0.9, 0])} />;
      })}
      {/* コップ */}
      <path d={`M ${cx - 130} ${cy - 200} L ${cx - 105} ${cy + 200} H ${cx + 105} L ${cx + 130} ${cy - 200} Z`} fill="#EAF7FC" stroke={POP.ink} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M ${cx - 122} ${cy - 120} L ${cx - 106} ${cy + 194} H ${cx + 106} L ${cx + 122} ${cy - 120} Z`} fill={POP.cyan} opacity={0.4} />
      {[
        [-55, -90, 10],
        [30, -70, -14],
        [-10, 0, 6],
        [50, 40, 20],
      ].map(([dx, dy, rot], i) => (
        <rect key={i} x={cx + dx - 40} y={cy + dy - 36} width={80} height={72} rx={12} fill={POP.white} stroke={POP.ink} strokeWidth={5} transform={`rotate(${rot} ${cx + dx} ${cy + dy})`} opacity={0.95} />
      ))}
      {/* 外側の水滴 */}
      {Array.from({ length: 20 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const yy = cy - 170 + R[i + 80] * 350;
        const xx = cx + side * (128 - ((yy - (cy - 200)) / 400) * 25) + side * 4;
        return <Drop key={i} x={xx} y={yy} s={g * (0.7 + R[i + 40] * 0.6) * 1.4} />;
      })}
    </svg>
  );
};

/** 縦の温度目盛り 28℃ → 19.5℃（露点）→ 15℃（フィン）。比較で 22℃ */
export const DewScale: React.FC<{ step: number; x?: number }> = ({ step, x = 1420 }) => {
  const f = useCurrentFrame();
  const top = 150;
  const bot = 800;
  const yOf = (t: number) => top + ((30 - t) / (30 - 12)) * (bot - top);
  const dew = interpolate(step, [1, 1.3], [0, 1], clamp);
  const fin = interpolate(step, [2, 2.3], [0, 1], clamp);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: `${x}px 470px` }}>
      <rect x={x - 40} y={top - 20} width={80} height={bot - top + 40} rx={40} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
      <rect x={x - 22} y={yOf(28)} width={44} height={bot - yOf(28)} rx={22} fill={POP.red} opacity={0.5} />
      {[30, 25, 20, 15].map((t) => (
        <g key={t}>
          <path d={`M ${x - 40} ${yOf(t)} h -20`} stroke={POP.ink} strokeWidth={4} />
          <text x={x - 70} y={yOf(t)} textAnchor="end" dominantBaseline="central" fontFamily={POP_BODY} fontWeight={800} fontSize={28} fill={POP.ink} opacity={0.55}>
            {t}℃
          </text>
        </g>
      ))}
      {/* 部屋 28℃ */}
      <g>
        <rect x={x + 60} y={yOf(28) - 30} width={230} height={60} rx={16} fill={POP.red} stroke={POP.ink} strokeWidth={5} />
        <text x={x + 175} y={yOf(28)} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={34} fill={POP.white}>部屋 28℃</text>
      </g>
      {/* 露点 */}
      <g opacity={dew}>
        <path d={`M ${x - 300} ${yOf(19.5)} H ${x + 60 + 260 * dew}`} stroke={POP.cyan} strokeWidth={8} strokeDasharray="20 12" />
        <rect x={x + 60} y={yOf(19.5) - 34} width={260} height={64} rx={16} fill={POP.cyan} stroke={POP.ink} strokeWidth={5} />
        <text x={x + 190} y={yOf(19.5) - 2} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={34} fill={POP.ink}>露点 約19.5℃</text>
      </g>
      {/* 22℃（水滴なし） */}
      <g opacity={fin}>
        <rect x={x - 330} y={yOf(22) - 30} width={230} height={60} rx={16} fill={AIR.grayLight} stroke={POP.ink} strokeWidth={5} />
        <text x={x - 215} y={yOf(22)} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={30} fill={POP.ink} opacity={0.7}>22℃ 水滴なし</text>
      </g>
      {/* 15℃ のフィン */}
      <g opacity={fin}>
        <rect x={x + 60} y={yOf(15) - 34} width={250} height={68} rx={16} fill={POP.white} stroke={POP.ink} strokeWidth={5} />
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M ${x + 78 + i * 12} ${yOf(15) - 22} V ${yOf(15) + 22}`} stroke={AIR.gray} strokeWidth={4} />
        ))}
        <text x={x + 220} y={yOf(15)} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={30} fill={POP.ink}>フィン15℃</text>
        <Drop x={x + 330} y={yOf(15) + 4} s={1.8 * fin} />
      </g>
    </svg>
  );
};

/** フィンと管の断面の拡大：管の中で冷媒の泡、外で水滴 */
export const FinSection: React.FC<{ grow: number; labels: number; cx?: number; cy?: number }> = ({ grow, labels, cx = 1110, cy = 450 }) => {
  const f = useCurrentFrame();
  const r = 150;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: `${cx}px ${cy}px` }}>
      {/* フィン（縦の板） */}
      {[-300, -200, 200, 300].map((dx) => (
        <rect key={dx} x={cx + dx - 14} y={cy - 300} width={28} height={600} rx={8} fill={AIR.steel} stroke={POP.ink} strokeWidth={5} />
      ))}
      {/* 空気（外） */}
      <rect x={cx - 420} y={cy - 320} width={840} height={640} rx={40} fill="none" stroke={POP.ink} strokeWidth={4} strokeDasharray="12 10" opacity={0.35} />
      {/* 管 */}
      <circle cx={cx} cy={cy} r={r + 22} fill="#C98F55" stroke={POP.ink} strokeWidth={7} />
      <circle cx={cx} cy={cy} r={r} fill="#CFF0FB" stroke={POP.ink} strokeWidth={5} />
      {/* 中：冷媒の泡（白抜きの輪）と液 */}
      <path d={`M ${cx - r} ${cy + 20} A ${r} ${r} 0 0 0 ${cx + r} ${cy + 20} Z`} fill={POP.cyan} opacity={0.75 - grow * 0.4} />
      {Array.from({ length: 14 }, (_, i) => {
        const p = ((f * 1.1 + R[i] * 60) % 60) / 60;
        const xx = cx - 110 + R[i + 14] * 220;
        const yy = cy + 90 - p * 170;
        return <circle key={i} cx={xx} cy={yy} r={9 + R[i + 28] * 8} fill={POP.white} stroke={POP.ink} strokeWidth={3.5} opacity={grow * (1 - p * 0.6)} />;
      })}
      {/* 外：水滴が育つ */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + 0.2;
        return <Drop key={i} x={cx + Math.cos(a) * (r + 40)} y={cy + Math.sin(a) * (r + 40)} s={grow * (1 + R[i + 50] * 0.8)} />;
      })}
      {[-300, -200, 200, 300].map((dx, k) =>
        [0, 1, 2].map((j) => <Drop key={`${dx}-${j}`} x={cx + dx + (k % 2 ? 22 : -22)} y={cy - 200 + j * 170 + R[k * 3 + j] * 40} s={grow * 1.3} />),
      )}
      {/* 札 */}
      <g opacity={labels}>
        <text x={cx} y={cy - 6} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={58} fill={POP.white} stroke={POP.ink} strokeWidth={10} paintOrder="stroke">中</text>
        <text x={cx + 250} y={cy - 250} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={58} fill={POP.white} stroke={POP.ink} strokeWidth={10} paintOrder="stroke">外</text>
      </g>
    </svg>
  );
};

/** 水が受け皿 → ドレンホース → 外へ */
export const DrainScene: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame();
  const path = "M 760 600 H 1290 V 690 H 1560 Q 1620 690 1640 740 L 1700 800";
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: "1100px 500px" }}>
      {/* 室内機（フィン） */}
      <rect x={640} y={170} width={600} height={300} rx={40} fill={POP.white} stroke={POP.ink} strokeWidth={7} />
      {Array.from({ length: 18 }, (_, i) => (
        <path key={i} d={`M ${680 + i * 30} 220 V 430`} stroke={AIR.gray} strokeWidth={5} />
      ))}
      <text x={940} y={140} textAnchor="middle" fontFamily={POP_HEADING} fontSize={38} fill={POP.ink}>冷たいフィン</text>
      {/* 落ちる水滴 */}
      {Array.from({ length: 6 }, (_, i) => {
        const p = ((f * 1.4 + i * 15) % 60) / 60;
        return <Drop key={i} x={700 + i * 95} y={450 + p * 120} s={1.6} />;
      })}
      {/* 受け皿 */}
      <path d="M 620 560 H 1300 V 600 Q 1300 630 1270 630 H 650 Q 620 630 620 600 Z" fill={AIR.steel} stroke={POP.ink} strokeWidth={6} />
      <text x={760} y={680} fontFamily={POP_HEADING} fontSize={34} fill={POP.ink}>受け皿</text>
      {/* ドレンホース */}
      <path d="M 1290 610 V 690 H 1560 Q 1620 690 1640 740 L 1690 800" fill="none" stroke={POP.ink} strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 1290 610 V 690 H 1560 Q 1620 690 1640 740 L 1690 800" fill="none" stroke="#9AD7A8" strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
      <text x={1430} y={650} textAnchor="middle" fontFamily={POP_HEADING} fontSize={34} fill={POP.ink}>ドレンホース</text>
      {/* 壁 */}
      <rect x={1580} y={120} width={40} height={720} fill={AIR.grayLight} stroke={POP.ink} strokeWidth={5} />
      <text x={1740} y={160} textAnchor="middle" fontFamily={POP_HEADING} fontSize={40} fill={POP.ink}>外へ</text>
      {/* 流れる水 */}
      <path d={path} fill="none" stroke={POP.cyan} strokeWidth={12} strokeDasharray="18 22" strokeDashoffset={-f * 4} strokeLinecap="round" opacity={k} />
      {k > 0.5 ? <Drop x={1720} y={830} s={1.6} /> : null}
    </svg>
  );
};

/** ドライ2方式の比較レーン */
const Lane: React.FC<{ y: number; title: string; reheat: boolean; delay: number }> = ({ y, title, reheat, delay }) => {
  const f = useCurrentFrame() - delay;
  if (f < 0) return null;
  const h = 300;
  const flow = (x: number) => ((f * 3 + x) % 60) - 30;
  const box = (x: number, label: string, color: string, sub?: string) => (
    <g>
      <rect x={x} y={y + 90} width={200} height={130} rx={22} fill={color} stroke={POP.ink} strokeWidth={6} />
      <text x={x + 100} y={y + 140} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={36} fill={POP.ink}>{label}</text>
      {sub ? <text x={x + 100} y={y + 188} textAnchor="middle" dominantBaseline="central" fontFamily={POP_BODY} fontWeight={800} fontSize={26} fill={POP.ink}>{sub}</text> : null}
    </g>
  );
  const arrow = (x1: number, x2: number, color: string) => (
    <g>
      <path d={`M ${x1} ${y + 155} H ${x2 - 26}`} stroke={POP.ink} strokeWidth={22} />
      <path d={`M ${x1} ${y + 155} H ${x2 - 26}`} stroke={color} strokeWidth={12} strokeDasharray="14 10" strokeDashoffset={-flow(0)} />
      <path d={`M ${x2 - 30} ${y + 135} L ${x2} ${y + 155} L ${x2 - 30} ${y + 175} Z`} fill={color} stroke={POP.ink} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: `1100px ${y + 150}px` }}>
      <rect x={400} y={y} width={1440} height={h} rx={30} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
      <text x={440} y={y + 48} dominantBaseline="central" fontFamily={POP_HEADING} fontSize={44} fill={POP.ink}>{title}</text>
      {/* 空気（しめった） */}
      <g transform={`translate(440 ${y + 100})`}>
        <path d="M 20 100 Q 0 100 0 80 Q 0 54 30 54 Q 34 18 74 22 Q 104 0 130 34 Q 166 30 166 66 Q 182 76 172 100 Z" fill="#EAF7FC" stroke={POP.ink} strokeWidth={5} />
        {[30, 60, 90, 120].map((x, i) => (
          <circle key={x} cx={x + 10} cy={70 + (i % 2) * 10} r={7} fill={POP.white} stroke={POP.cyan} strokeWidth={4} />
        ))}
        <text x={86} y={126} textAnchor="middle" fontFamily={POP_BODY} fontWeight={800} fontSize={24} fill={POP.ink}>しめった空気</text>
      </g>
      {arrow(630, 700, AIR.water)}
      {box(710, "冷やす", POP.cyan, "水滴をとる")}
      {[0, 1, 2].map((i) => {
        const p = ((f * 1.2 + i * 20) % 50) / 50;
        return <path key={i} d={`M ${760 + i * 45} ${y + 228 + p * 40} q 7 11 0 17 q -7 -6 0 -17 Z`} fill="#7FD6F5" stroke={POP.ink} strokeWidth={2.5} opacity={1 - p} />;
      })}
      {reheat ? (
        <>
          {arrow(910, 990, POP.cyan)}
          {box(1000, "温め直す", POP.yellow)}
          {arrow(1200, 1300, POP.yellow)}
        </>
      ) : (
        arrow(910, 1300, POP.cyan)
      )}
      <rect x={1310} y={y + 95} width={190} height={120} rx={22} fill={reheat ? "#FFF3B8" : "#D6F2FC"} stroke={POP.ink} strokeWidth={6} />
      <text x={1405} y={y + 155} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={34} fill={POP.ink}>部屋へ</text>
    </svg>
  );
};

export const DryModeCompare: React.FC<{ second: number; tags: number }> = ({ second, tags }) => {
  const f = useCurrentFrame();
  return (
    <>
      <Lane y={130} title="弱冷房除湿" reheat={false} delay={0} />
      <Lane y={480} title="再熱除湿" reheat delay={second} />
      {f >= 0 ? (
        <div style={{ position: "absolute", left: 1540, top: 255 }}>
          <PopBadge tone="term" size={32} angle={2} delay={14}>部屋も冷える</PopBadge>
        </div>
      ) : null}
      {f >= tags ? (
        <>
          <div style={{ position: "absolute", left: 1530, top: 565 }}>
            <PopBadge tone="ok" size={32} angle={-2} delay={tags}>肌寒い日向き</PopBadge>
          </div>
          <div style={{ position: "absolute", left: 1520, top: 665 }}>
            <PopBadge tone="note" size={28} angle={2} delay={tags + 8}>条件により電気代↑</PopBadge>
          </div>
        </>
      ) : null}
    </>
  );
};

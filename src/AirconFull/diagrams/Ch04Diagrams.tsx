// 04章の図：四方弁の拡大（FourWayValveDiagram）、霜取り（FrostDefrost）、温度差のメーター
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { AIR, POP, POP_BODY, POP_HEADING, clamp, mulberry32, popScale } from "../theme";
import { PopBadge } from "../parts/base";
import { HeatArrowShape } from "../parts/marks";

type Pt = [number, number];

/**
 * 四方弁の拡大図。上＝圧縮機の吐き出し（熱い）、下＝吸い込み、左＝室内の熱交換器、右＝室外の熱交換器。
 * switchAt で「カチッ」と冷房 → 暖房のつなぎ方へ。
 */
export const FourWayValveDiagram: React.FC<{
  switchAt?: number;
  /** 最初の状態 */
  start?: "cool" | "heat";
  cx?: number;
  cy?: number;
  size?: number;
}> = ({ switchAt, start = "cool", cx = 1060, cy = 440, size = 330 }) => {
  const f = useCurrentFrame();
  const sw = switchAt === undefined ? 0 : interpolate(f, [switchAt, switchAt + 10], [0, 1], clamp);
  const heat = start === "cool" ? sw : 1 - sw;
  const h = size / 2;
  const T: Pt = [cx, cy - h];
  const B: Pt = [cx, cy + h];
  const L: Pt = [cx - h, cy];
  const R: Pt = [cx + h, cy];
  const q = (a: Pt, b: Pt, c: Pt) => `M ${a[0]} ${a[1]} Q ${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
  const C: Pt = [cx, cy];
  const coolPaths = [q(T, R, C), q(L, B, C)];
  const heatPaths = [q(T, L, C), q(R, B, C)];
  // 熱い冷媒の粒（上の口から行き先へ）
  const hotDest = heat > 0.5 ? L : R;
  const dots = Array.from({ length: 5 }, (_, i) => {
    const p = ((f / 40 + i / 5) % 1);
    const a = T;
    const b = hotDest;
    const x = (1 - p) * (1 - p) * a[0] + 2 * (1 - p) * p * C[0] + p * p * b[0];
    const y = (1 - p) * (1 - p) * a[1] + 2 * (1 - p) * p * C[1] + p * p * b[1];
    return <circle key={i} cx={x} cy={y} r={12} fill={POP.white} stroke={POP.ink} strokeWidth={4} />;
  });
  const click = switchAt !== undefined ? interpolate(f, [switchAt, switchAt + 4, switchAt + 18], [0, 1, 0], clamp) : 0;
  const pipe = (a: Pt, b: Pt, color: string) => (
    <>
      <path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} stroke={POP.ink} strokeWidth={46} />
      <path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} stroke={color} strokeWidth={32} />
    </>
  );
  const label = (x: number, y: number, text: string, anchor: "start" | "middle" | "end" = "middle") => (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontFamily={POP_HEADING} fontSize={34} fill={POP.ink} stroke={POP.white} strokeWidth={8} paintOrder="stroke">
      {text}
    </text>
  );
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: `${cx}px ${cy}px` }}>
      {pipe([cx, cy - h - 110], T, POP.red)}
      {pipe([cx, cy + h + 90], B, POP.cyan)}
      {pipe([cx - h - 190, cy], L, AIR.room)}
      {pipe([cx + h + 190, cy], R, AIR.outside)}
      {label(cx, cy - h - 140, "圧縮機から（熱い冷媒）")}
      {label(cx, cy + h + 122, "圧縮機へ")}
      {label(cx - h - 24, cy - 62, "室内の熱交換器へ", "end")}
      {label(cx + h + 24, cy - 62, "室外の熱交換器へ", "start")}
      <rect x={cx - h} y={cy - h} width={size} height={size} rx={40} fill={POP.white} stroke={POP.ink} strokeWidth={8} />
      {click > 0 ? <rect x={cx - h - 24} y={cy - h - 24} width={size + 48} height={size + 48} rx={56} fill="none" stroke={POP.yellow} strokeWidth={14} opacity={click} /> : null}
      <g opacity={1 - heat}>
        <path d={coolPaths[0]} fill="none" stroke={POP.ink} strokeWidth={50} strokeLinecap="round" />
        <path d={coolPaths[0]} fill="none" stroke={POP.pink} strokeWidth={36} strokeLinecap="round" />
        <path d={coolPaths[1]} fill="none" stroke={POP.ink} strokeWidth={50} strokeLinecap="round" />
        <path d={coolPaths[1]} fill="none" stroke={POP.cyan} strokeWidth={36} strokeLinecap="round" />
      </g>
      <g opacity={heat}>
        <path d={heatPaths[0]} fill="none" stroke={POP.ink} strokeWidth={50} strokeLinecap="round" />
        <path d={heatPaths[0]} fill="none" stroke={POP.pink} strokeWidth={36} strokeLinecap="round" />
        <path d={heatPaths[1]} fill="none" stroke={POP.ink} strokeWidth={50} strokeLinecap="round" />
        <path d={heatPaths[1]} fill="none" stroke={POP.cyan} strokeWidth={36} strokeLinecap="round" />
      </g>
      <g opacity={Math.abs(heat - 0.5) * 2}>{dots}</g>
      {click > 0 ? (
        <text x={cx + h + 30} y={cy + h + 10} fontFamily={POP_HEADING} fontSize={64} fill={POP.yellow} stroke={POP.ink} strokeWidth={10} paintOrder="stroke" opacity={click} transform={`rotate(-10 ${cx + h + 30} ${cy + h})`}>
          カチッ
        </text>
      ) : null}
      <text x={cx - 48} y={cy + h + 56} textAnchor="end" fontFamily={POP_BODY} fontWeight={800} fontSize={32} fill={heat > 0.5 ? POP.red : AIR.coldDeep} stroke={POP.white} strokeWidth={8} paintOrder="stroke">
        {heat > 0.5 ? "暖房のつなぎ方" : "冷房のつなぎ方"}
      </text>
    </svg>
  );
};

/** 霜取り：frost 0→1 で霜が育ち、defrost 0→1 で溶けて水と湯気 */
export const FrostDefrost: React.FC<{ frost: number; defrost: number; hotFrom?: number; cx?: number; cy?: number }> = ({ frost, defrost, hotFrom, cx = 1150, cy = 450 }) => {
  const f = useCurrentFrame();
  const r = mulberry32(5);
  const spikes = Array.from({ length: 26 }, (_, i) => ({ x: i * 24 + 12, h: 16 + r() * 22 }));
  const ice = frost * (1 - defrost);
  const w = 700;
  const hgt = 500;
  const x0 = cx - w / 2;
  const y0 = cy - hgt / 2;
  const hot = hotFrom !== undefined ? interpolate(f, [hotFrom, hotFrom + 14], [0, 1], clamp) : 0;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: `${cx}px ${cy}px` }}>
      {/* 室外機 */}
      <rect x={x0} y={y0} width={w} height={hgt} rx={30} fill={AIR.steel} stroke={POP.ink} strokeWidth={8} />
      <circle cx={x0 + 250} cy={cy} r={180} fill={POP.white} stroke={POP.ink} strokeWidth={7} />
      <g transform={`rotate(${f * (ice > 0.6 ? 2 : 8)} ${x0 + 250} ${cy})`}>
        {[0, 120, 240].map((a) => (
          <ellipse key={a} cx={x0 + 250} cy={cy - 85} rx={42} ry={80} fill={POP.cyan} stroke={POP.ink} strokeWidth={5} transform={`rotate(${a} ${x0 + 250} ${cy})`} />
        ))}
      </g>
      <circle cx={x0 + 250} cy={cy} r={22} fill={POP.ink} />
      {/* フィン */}
      <rect x={x0 + 470} y={y0 + 40} width={190} height={hgt - 80} rx={14} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M ${x0 + 490 + i * 17} ${y0 + 56} V ${y0 + hgt - 56}`} stroke={AIR.gray} strokeWidth={4} />
      ))}
      {/* 霜 */}
      <g opacity={ice}>
        <rect x={x0 + 474} y={y0 + 44} width={182} height={hgt - 88} rx={12} fill={AIR.frost} opacity={0.9} />
        <rect x={x0 + 8} y={y0 + 8} width={w - 16} height={hgt - 16} rx={24} fill={AIR.frost} opacity={0.35} />
        <path
          d={`M ${x0 + 10} ${y0 + 14} ` + spikes.map((s) => `L ${x0 + s.x} ${y0 + 14 + s.h * frost} L ${x0 + s.x + 12} ${y0 + 14}`).join(" ")}
          fill={POP.white}
          stroke={POP.cyan}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} transform={`translate(${x0 + 500 + (i % 2) * 90} ${y0 + 90 + i * 60}) scale(${frost})`}>
            {[0, 60, 120].map((a) => (
              <path key={a} d="M -16 0 H 16" stroke={POP.cyan} strokeWidth={5} strokeLinecap="round" transform={`rotate(${a})`} />
            ))}
          </g>
        ))}
      </g>
      {/* 熱い冷媒が入ってくる */}
      {hot > 0 ? (
        <g>
          <HeatArrowShape x1={x0 + 565} y1={y0 - 120} x2={x0 + 565} y2={y0 + 30} width={44} progress={hot} color={POP.pink} />
          <text x={x0 + 640} y={y0 - 80} fontFamily={POP_HEADING} fontSize={34} fill={POP.ink} stroke={POP.white} strokeWidth={8} paintOrder="stroke">
            熱い冷媒
          </text>
        </g>
      ) : null}
      {/* 溶けた水と湯気 */}
      {defrost > 0.05
        ? Array.from({ length: 6 }, (_, i) => {
            const p = ((f * 1.6 + i * 17) % 70) / 70;
            return <path key={i} d={`M ${x0 + 490 + i * 30} ${y0 + hgt - 30 + p * 90} q 9 14 0 22 q -9 -8 0 -22 Z`} fill={POP.cyan} stroke={POP.ink} strokeWidth={3} opacity={defrost * (1 - p)} />;
          })
        : null}
      {defrost > 0.2
        ? [0, 1, 2].map((i) => {
            const p = ((f * 0.9 + i * 20) % 60) / 60;
            return (
              <path
                key={i}
                d={`M ${x0 + 520 + i * 50} ${y0 + 20 - p * 70} q -10 -14 0 -28 q 10 -14 0 -28`}
                fill="none"
                stroke={POP.white}
                strokeWidth={9}
                strokeLinecap="round"
                opacity={(1 - p) * defrost}
              />
            );
          })
        : null}
    </svg>
  );
};

/** 温度差のメーター：外が冷えるほど「くみ上げる高さ」が増える */
export const LiftMeter: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame();
  const outT = Math.round(interpolate(k, [0, 1], [7, -10]));
  const lift = interpolate(k, [0, 1], [130, 360]);
  const base = 760;
  const roomY = 300;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: "1250px 500px" }}>
      <rect x={760} y={roomY - 60} width={340} height={120} rx={24} fill={POP.red} stroke={POP.ink} strokeWidth={6} />
      <text x={930} y={roomY} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={48} fill={POP.white}>部屋 20℃</text>
      <rect x={760} y={roomY + lift - 60} width={340} height={120} rx={24} fill={POP.cyan} stroke={POP.ink} strokeWidth={6} />
      <text x={930} y={roomY + lift} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={48} fill={POP.ink}>外 {outT}℃</text>
      <path d={`M 1200 ${roomY + lift} V ${roomY + 12}`} stroke={POP.ink} strokeWidth={30} />
      <path d={`M 1200 ${roomY + lift} V ${roomY + 12}`} stroke={POP.yellow} strokeWidth={18} />
      <path d={`M 1166 ${roomY + 40} L 1200 ${roomY - 6} L 1234 ${roomY + 40} Z`} fill={POP.yellow} stroke={POP.ink} strokeWidth={6} strokeLinejoin="round" />
      <text x={1270} y={roomY + lift / 2} dominantBaseline="central" fontFamily={POP_HEADING} fontSize={44} fill={POP.ink}>くみ上げる高さ</text>
      <text x={1270} y={roomY + lift / 2 + 56} dominantBaseline="central" fontFamily={POP_BODY} fontWeight={800} fontSize={34} fill={POP.ink} opacity={0.75}>
        寒いほど大変
      </text>
      <path d={`M 740 ${base} H 1760`} stroke="transparent" />
    </svg>
  );
};

/** 雪の室外機と暖かい部屋の2コマ（04-01） */
export const WinterPanels: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 700 + i * 590,
            top: 200,
            width: 520,
            height: 470,
            boxSizing: "border-box",
            background: i === 0 ? "#E3F2FB" : "#FFE3D2",
            border: `6px solid ${POP.ink}`,
            borderRadius: 30,
            boxShadow: `10px 10px 0 ${POP.ink}`,
            transform: `scale(${popScale(f, i * 6)}) rotate(${i ? 1.5 : -1.5}deg)`,
            overflow: "hidden",
          }}
        >
          <svg width="100%" height="100%" viewBox="0 0 520 470">
            {i === 0 ? (
              <>
                {Array.from({ length: 14 }, (_, k) => (
                  <circle key={k} cx={(k * 73 + f * 0.6) % 520} cy={(k * 47 + f * 2.2) % 470} r={6} fill={POP.white} stroke={POP.ink} strokeWidth={2} />
                ))}
                <rect x={110} y={170} width={300} height={200} rx={18} fill={AIR.steel} stroke={POP.ink} strokeWidth={6} />
                <path d="M 104 172 q 40 -30 80 -6 q 50 -30 100 0 q 60 -26 132 4 V 186 H 104 Z" fill={POP.white} stroke={POP.ink} strokeWidth={5} />
                <circle cx={220} cy={275} r={70} fill={POP.white} stroke={POP.ink} strokeWidth={5} />
                <rect x={40} y={370} width={440} height={60} fill={POP.white} stroke={POP.ink} strokeWidth={5} />
              </>
            ) : (
              <>
                <rect x={60} y={60} width={300} height={90} rx={22} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
                {[0, 1, 2].map((k) => (
                  <path key={k} d={`M ${120 + k * 70} 170 q 14 30 0 60 q -14 30 0 60`} fill="none" stroke={POP.red} strokeWidth={9} strokeLinecap="round" opacity={0.85} />
                ))}
                <rect x={300} y={250} width={170} height={150} rx={20} fill={POP.yellow} stroke={POP.ink} strokeWidth={6} />
                <text x={385} y={325} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={44} fill={POP.ink}>22℃</text>
              </>
            )}
          </svg>
          <div style={{ position: "absolute", left: 0, top: 14, width: "100%", textAlign: "center" }}>
            <PopBadge tone={i === 0 ? "term" : "note"} size={36} angle={0} still>
              {i === 0 ? "外は 0℃" : "部屋は ぽかぽか"}
            </PopBadge>
          </div>
        </div>
      ))}
    </>
  );
};

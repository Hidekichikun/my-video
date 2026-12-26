// 主役図：ヒートポンプの1周（03・04・08章）。
// 座標は STAGE_SMALL（x360〜1860, y100〜860）の左上を (0,0) とする 1500×760 の中で持つ。
// ・液＝塗りつぶしの丸、気体＝白抜きの輪、二相＝まざる（色だけに頼らない）
// ・粒の色は温度（≤10℃ cyan、50℃ yellow、≥80℃ red）
// ・showFourWay で圧縮機が下へずれ、空いた所に四方弁が入る（04章）
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { AIR, POP, POP_HEADING, clamp, mulberry32, popScale, tempColor } from "../theme";
import { HeatArrowShape } from "../parts/marks";

type Pt = [number, number];
export type LegName = "evap" | "toComp" | "comp" | "fromComp" | "cond" | "toValve" | "valve" | "toEvap";
export type Part = "evap" | "comp" | "cond" | "valve" | "fourway";

type Leg = {
  name: LegName;
  pts: Pt[];
  /** [進み 0〜1, 温度] */
  temp: [number, number][];
  /** [進み 0〜1, 液の割合 0〜1] */
  liq: [number, number][];
  /** 1px 進むのにかかる時間の重み（大きいほど粒が詰まる） */
  w: number;
  high: boolean;
};

const W = 1500;
const H = 760;

/* ---- 形 ---- */
const EVAP = { x: 150, y: 230, w: 260, h: 300 };
const COND = { x: 1110, y: 230, w: 260, h: 300 };
const ROWS = [500, 440, 380, 320, 260];
const serp = (x0: number, x1: number, rows: number[]): Pt[] => {
  const pts: Pt[] = [];
  rows.forEach((y, i) => {
    const [a, b] = i % 2 === 0 ? [x0, x1] : [x1, x0];
    pts.push([a, y], [b, y]);
  });
  return pts;
};
// 室内の熱交換器：下の行から上へ（左→右で始まり、最後の行は左→右で終わる）
const EVAP_SERP = serp(185, 375, ROWS);
// 室外の熱交換器：上の行から下へ
const COND_SERP = serp(1145, 1335, [...ROWS].reverse());
const VALVE = { x: 840, y: 650 };
const COMP_TOP: Pt = [760, 260];
const COMP_LOW: Pt = [760, 480];
const FW: Pt = [760, 260];
const HOP_X = 960;

const arc = (from: Pt, to: Pt, center: Pt, n = 6): Pt[] => {
  const a0 = Math.atan2(from[1] - center[1], from[0] - center[0]);
  let a1 = Math.atan2(to[1] - center[1], to[0] - center[0]);
  if (a1 - a0 > Math.PI) a1 -= Math.PI * 2;
  if (a0 - a1 > Math.PI) a1 += Math.PI * 2;
  const r = Math.hypot(from[0] - center[0], from[1] - center[1]);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r] as Pt;
  });
};
// 四方弁の口
const P_D: Pt = [760, 205];
const P_S: Pt = [760, 315];
const P_I: Pt = [705, 260];
const P_O: Pt = [815, 260];
const ARC_DO = arc(P_D, P_O, [815, 205]);
const ARC_IS = arc(P_I, P_S, [705, 315]);
const ARC_DI = arc(P_D, P_I, [705, 205]);
const ARC_OS = arc(P_O, P_S, [815, 315]);
const rev = (p: Pt[]) => [...p].reverse();

/* ---- 冷房（四方弁なし）：03章 ---- */
const COOL_SIMPLE: Leg[] = [
  { name: "evap", pts: EVAP_SERP, temp: [[0, 5], [0.8, 5], [1, 10]], liq: [[0, 0.6], [0.8, 0], [1, 0]], w: 1, high: false },
  { name: "toComp", pts: [[375, 260], [685, 260]], temp: [[0, 10], [1, 10]], liq: [[0, 0], [1, 0]], w: 0.8, high: false },
  { name: "comp", pts: [[685, 260], [835, 260]], temp: [[0, 10], [1, 80]], liq: [[0, 0], [1, 0]], w: 3.2, high: true },
  { name: "fromComp", pts: [[835, 260], [1145, 260]], temp: [[0, 80], [1, 80]], liq: [[0, 0], [1, 0]], w: 0.8, high: true },
  { name: "cond", pts: COND_SERP, temp: [[0, 80], [0.2, 60], [1, 50]], liq: [[0, 0], [0.15, 0], [0.85, 1], [1, 1]], w: 1.1, high: true },
  { name: "toValve", pts: [[1335, 500], [1335, 650], [900, 650]], temp: [[0, 50], [1, 50]], liq: [[0, 1], [1, 1]], w: 1.5, high: true },
  { name: "valve", pts: [[900, 650], [780, 650]], temp: [[0, 50], [1, 5]], liq: [[0, 1], [1, 0.6]], w: 1.6, high: false },
  { name: "toEvap", pts: [[780, 650], [185, 650], [185, 500]], temp: [[0, 5], [1, 5]], liq: [[0, 0.6], [1, 0.6]], w: 1.1, high: false },
];

/* ---- 冷房（四方弁あり）：04章 ---- */
const DISCHARGE: Pt[] = [[820, 480], [HOP_X, 480], [HOP_X, 150], [760, 150], P_D];
const COMP_PATH: Pt[] = [[760, 415], [760, 480], [820, 480]];
const COOL_4W: Leg[] = [
  { name: "comp", pts: COMP_PATH, temp: [[0, 10], [1, 80]], liq: [[0, 0], [1, 0]], w: 3.2, high: true },
  { name: "fromComp", pts: [...DISCHARGE, ...ARC_DO.slice(1), [1145, 260]], temp: [[0, 80], [1, 80]], liq: [[0, 0], [1, 0]], w: 0.8, high: true },
  COOL_SIMPLE[4],
  COOL_SIMPLE[5],
  COOL_SIMPLE[6],
  COOL_SIMPLE[7],
  COOL_SIMPLE[0],
  { name: "toComp", pts: [[375, 260], ...ARC_IS, [760, 415]], temp: [[0, 10], [1, 10]], liq: [[0, 0], [1, 0]], w: 0.8, high: false },
];

/* ---- 暖房（四方弁あり）：室内が凝縮器、室外が蒸発器 ---- */
const HEAT_4W: Leg[] = [
  { name: "comp", pts: COMP_PATH, temp: [[0, -5], [1, 70]], liq: [[0, 0], [1, 0]], w: 3.2, high: true },
  { name: "fromComp", pts: [...DISCHARGE, ...ARC_DI.slice(1), [375, 260]], temp: [[0, 70], [1, 70]], liq: [[0, 0], [1, 0]], w: 0.8, high: true },
  { name: "cond", pts: rev(EVAP_SERP), temp: [[0, 70], [0.2, 50], [1, 35]], liq: [[0, 0], [0.15, 0], [0.85, 1], [1, 1]], w: 1.1, high: true },
  { name: "toValve", pts: [[185, 500], [185, 650], [780, 650]], temp: [[0, 35], [1, 35]], liq: [[0, 1], [1, 1]], w: 1.5, high: true },
  { name: "valve", pts: [[780, 650], [900, 650]], temp: [[0, 35], [1, -10]], liq: [[0, 1], [1, 0.6]], w: 1.6, high: false },
  { name: "toEvap", pts: [[900, 650], [1335, 650], [1335, 500]], temp: [[0, -10], [1, -10]], liq: [[0, 0.6], [1, 0.6]], w: 1.1, high: false },
  { name: "evap", pts: rev(COND_SERP), temp: [[0, -10], [0.8, -10], [1, -5]], liq: [[0, 0.6], [0.8, 0], [1, 0]], w: 1, high: false },
  { name: "toComp", pts: [[1145, 260], ...ARC_OS, [760, 415]], temp: [[0, -5], [1, -5]], liq: [[0, 0], [1, 0]], w: 0.8, high: false },
];

/* ---- 道のりの計算 ---- */
type Built = { legs: (Leg & { len: number; cum: number[]; time: number })[]; total: number };
const build = (legs: Leg[]): Built => {
  let total = 0;
  const out = legs.map((leg) => {
    const cum = [0];
    for (let i = 1; i < leg.pts.length; i++) {
      const [a, b] = [leg.pts[i - 1], leg.pts[i]];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const len = cum[cum.length - 1];
    const time = len * leg.w;
    total += time;
    return { ...leg, len, cum, time };
  });
  return { legs: out, total };
};
const BUILT = {
  coolSimple: build(COOL_SIMPLE),
  cool4w: build(COOL_4W),
  heat4w: build(HEAT_4W),
};
const pointAt = (leg: Built["legs"][number], d: number): Pt => {
  for (let i = 1; i < leg.cum.length; i++) {
    if (d <= leg.cum[i] || i === leg.cum.length - 1) {
      const seg = leg.cum[i] - leg.cum[i - 1] || 1;
      const k = Math.min(1, Math.max(0, (d - leg.cum[i - 1]) / seg));
      const [a, b] = [leg.pts[i - 1], leg.pts[i]];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
  }
  return leg.pts[0];
};
const key = (kf: [number, number][], p: number) =>
  interpolate(p, kf.map((k) => k[0]), kf.map((k) => k[1]), clamp);
const toD = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

const RAND = (() => {
  const r = mulberry32(7);
  return Array.from({ length: 80 }, () => r());
})();

/* ---- 部品の絵 ---- */
const HX: React.FC<{ box: typeof EVAP; glow: number; frost?: number }> = ({ box, glow, frost = 0 }) => (
  <g>
    {glow > 0 ? (
      <rect x={box.x - 18} y={box.y - 18} width={box.w + 36} height={box.h + 36} rx={34} fill={POP.yellow} opacity={0.55 * glow} />
    ) : null}
    <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={18} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
    {Array.from({ length: 12 }, (_, i) => {
      const x = box.x + 20 + (i * (box.w - 40)) / 11;
      return <path key={i} d={`M ${x} ${box.y + 12} V ${box.y + box.h - 12}`} stroke={AIR.gray} strokeWidth={4} />;
    })}
    {frost > 0 ? (
      <rect x={box.x + 6} y={box.y + 6} width={box.w - 12} height={box.h - 12} rx={14} fill={AIR.frost} opacity={0.85 * frost} />
    ) : null}
  </g>
);

const Compressor: React.FC<{ c: Pt; glow: number; spin: number; r?: number }> = ({ c, glow, spin, r = 70 }) => {
  const [x, y] = c;
  const h = r * 1.9;
  return (
    <g>
      {glow > 0 ? <circle cx={x} cy={y} r={r + 34} fill={POP.yellow} opacity={0.55 * glow} /> : null}
      <path
        d={`M ${x - r} ${y - h / 2 + 14} V ${y + h / 2 - 14} A ${r} 16 0 0 0 ${x + r} ${y + h / 2 - 14} V ${y - h / 2 + 14}`}
        fill={POP.yellow}
        stroke={POP.ink}
        strokeWidth={6}
      />
      <ellipse cx={x} cy={y - h / 2 + 14} rx={r} ry={16} fill="#FFF0A0" stroke={POP.ink} strokeWidth={6} />
      <g transform={`rotate(${spin} ${x} ${y + 10})`}>
        <path d={`M ${x - 30} ${y + 10} A 30 30 0 1 1 ${x + 10} ${y + 38}`} fill="none" stroke={POP.ink} strokeWidth={7} strokeLinecap="round" />
        <path d={`M ${x + 2} ${y + 28} L ${x + 18} ${y + 40} L ${x + 2} ${y + 50} Z`} fill={POP.ink} />
      </g>
    </g>
  );
};

const ExpansionValve: React.FC<{ glow: number }> = ({ glow }) => {
  const { x, y } = VALVE;
  return (
    <g>
      {glow > 0 ? <ellipse cx={x} cy={y} rx={100} ry={64} fill={POP.yellow} opacity={0.55 * glow} /> : null}
      <path
        d={`M ${x - 60} ${y - 30} H ${x - 22} L ${x} ${y - 8} L ${x + 22} ${y - 30} H ${x + 60} V ${y + 30} H ${x + 22} L ${x} ${y + 8} L ${x - 22} ${y + 30} H ${x - 60} Z`}
        fill={POP.pink}
        stroke={POP.ink}
        strokeWidth={6}
        strokeLinejoin="round"
      />
    </g>
  );
};

const FourWay: React.FC<{ heat: number; glow: number; s: number }> = ({ heat, glow, s }) => {
  const [x, y] = FW;
  const cool = 1 - heat;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`}>
      {glow > 0 ? <rect x={x - 85} y={y - 85} width={170} height={170} rx={30} fill={POP.yellow} opacity={0.6 * glow} /> : null}
      <rect x={x - 55} y={y - 55} width={110} height={110} rx={18} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
      <g opacity={cool}>
        <path d={toD(ARC_DO)} fill="none" stroke={POP.pink} strokeWidth={14} strokeLinecap="round" />
        <path d={toD(ARC_IS)} fill="none" stroke={POP.cyan} strokeWidth={14} strokeLinecap="round" />
      </g>
      <g opacity={heat}>
        <path d={toD(ARC_DI)} fill="none" stroke={POP.pink} strokeWidth={14} strokeLinecap="round" />
        <path d={toD(ARC_OS)} fill="none" stroke={POP.cyan} strokeWidth={14} strokeLinecap="round" />
      </g>
    </g>
  );
};

/* ---- 本体 ---- */
export type HeatPumpLoopProps = {
  mode: "cool" | "heat";
  /** heat のとき、このフレームまでは cool（四方弁がカチッと切り替わる） */
  switchAt?: number;
  /** 部品が出るフレーム（無指定は最初から） */
  appear?: Partial<Record<"evap" | "comp" | "cond" | "valve", number>>;
  focus?: Part | "all" | "hx" | null;
  focusFrom?: number;
  /** 粒が流れ始めるフレーム（null は粒を出さない） */
  flowFrom?: number | null;
  /** 粒を見せる区間（無指定は全部） */
  legs?: LegName[];
  speed?: number;
  /** 区間ごとの温度札を出すフレーム */
  tempsFrom?: number;
  /** 温度札をいくつまで出すか（冷房：5℃・10℃・80℃・50℃ の順） */
  tempCount?: number;
  pressureFrom?: number;
  heatArrowsFrom?: number;
  /** 室外側の熱の矢印だけ別のフレームで出す（無指定は heatArrowsFrom と同じ） */
  outArrowsFrom?: number;
  /** 四方弁が入るフレーム */
  fourWayFrom?: number;
  /** 熱交換器の名前札（蒸発器／凝縮器）を出すフレーム */
  namesFrom?: number;
  /** 圧縮機・膨張弁の名前札を出すフレーム */
  compNameFrom?: number;
  valveNameFrom?: number;
  /** 室外側の熱交換器の名前札だけ別のフレームで（無指定は namesFrom） */
  outNameFrom?: number;
  /** 室内・室外の空気の温度 */
  roomTemp?: string;
  outTemp?: string;
  frost?: number;
  /** 画面上の置き方 */
  x?: number;
  y?: number;
  scale?: number;
  /** 粒をこの区間で止める（静止画の説明用） */
  freeze?: number;
};

export const HeatPumpLoop: React.FC<HeatPumpLoopProps> = ({
  mode,
  switchAt,
  appear = {},
  focus = null,
  focusFrom = 0,
  flowFrom = 0,
  legs,
  speed = 150,
  tempsFrom,
  tempCount = 4,
  pressureFrom,
  heatArrowsFrom,
  outArrowsFrom,
  fourWayFrom,
  namesFrom,
  compNameFrom,
  valveNameFrom,
  outNameFrom,
  roomTemp,
  outTemp,
  frost = 0,
  x = 360,
  y = 100,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const fw = fourWayFrom === undefined ? 0 : interpolate(frame, [fourWayFrom, fourWayFrom + 16], [0, 1], clamp);
  const heatK =
    mode === "heat"
      ? switchAt === undefined
        ? 1
        : interpolate(frame, [switchAt, switchAt + 10], [0, 1], clamp)
      : 0;
  const isHeat = heatK > 0.5;
  const built = fw < 0.5 ? BUILT.coolSimple : isHeat ? BUILT.heat4w : BUILT.cool4w;
  const compC: Pt = [COMP_TOP[0], COMP_TOP[1] + (COMP_LOW[1] - COMP_TOP[1]) * fw];
  const compR = 75 - 15 * fw;
  // 切り替えの前後で粒をいったん薄くする
  const swDip =
    (fourWayFrom !== undefined ? interpolate(Math.abs(frame - (fourWayFrom + 8)), [0, 10], [0, 1], clamp) : 1) *
    (switchAt !== undefined && mode === "heat" ? interpolate(Math.abs(frame - (switchAt + 5)), [0, 9], [0, 1], clamp) : 1);

  const shown = (p: "evap" | "comp" | "cond" | "valve") => {
    const at = appear[p];
    return at === undefined ? 1 : frame < at ? 0 : popScale(frame, at);
  };
  const glowOf = (p: Part) => {
    if (focus === null || frame < focusFrom) return 0;
    if (focus === "hx" && p !== "evap" && p !== "cond") return 0;
    if (focus !== "all" && focus !== "hx" && focus !== p) return 0;
    const pulse = 0.65 + 0.35 * Math.sin((frame - focusFrom) / 5);
    return interpolate(frame, [focusFrom, focusFrom + 8], [0, 1], clamp) * pulse;
  };

  // 管（区間ごと。温度の色を薄く敷く）
  const pipeLayers = built.legs.map((leg) => {
    const mid = key(leg.temp, 0.5);
    return { d: toD(leg.pts), color: tempColor(mid), high: leg.high, name: leg.name };
  });

  // 粒
  const N = 44;
  const particles: React.ReactNode[] = [];
  if (flowFrom !== null && frame >= (flowFrom ?? 0)) {
    const t = (frame - (flowFrom ?? 0)) / speed;
    const fadeIn = interpolate(frame, [flowFrom ?? 0, (flowFrom ?? 0) + 8], [0, 1], clamp);
    for (let j = 0; j < N; j++) {
      let tau = ((j / N + t) % 1) * built.total;
      let li = 0;
      while (li < built.legs.length - 1 && tau > built.legs[li].time) {
        tau -= built.legs[li].time;
        li++;
      }
      const leg = built.legs[li];
      if (legs && !legs.includes(leg.name)) continue;
      const d = tau / leg.w;
      const p = leg.len ? d / leg.len : 0;
      const [px, py] = pointAt(leg, d);
      const temp = key(leg.temp, p);
      const liq = key(leg.liq, p);
      const col = tempColor(temp);
      const isLiq = RAND[j] < liq;
      particles.push(
        isLiq ? (
          <circle key={j} cx={px} cy={py} r={9.5} fill={col} stroke={POP.ink} strokeWidth={3} />
        ) : (
          <g key={j}>
            <circle cx={px} cy={py} r={11.5} fill={POP.white} stroke={POP.ink} strokeWidth={4} />
            <circle cx={px} cy={py} r={6} fill="none" stroke={col} strokeWidth={3.5} />
          </g>
        ),
      );
    }
    particles.unshift(<g key="fade" opacity={fadeIn} />);
  }

  const temps = tempsFrom !== undefined && frame >= tempsFrom;
  const tempOp = tempsFrom !== undefined ? interpolate(frame, [tempsFrom, tempsFrom + 8], [0, 1], clamp) : 0;
  const press = pressureFrom !== undefined ? interpolate(frame, [pressureFrom, pressureFrom + 12], [0, 1], clamp) : 0;
  const ramp = (from?: number) => (from !== undefined ? interpolate(frame, [from, from + 14], [0, 1], clamp) : 0);
  const arrowsIn = ramp(heatArrowsFrom);
  const arrowsOut = ramp(outArrowsFrom ?? heatArrowsFrom);
  const arrows = Math.max(arrowsIn, arrowsOut);
  const nameIn = ramp(namesFrom);
  const nameOut = ramp(outNameFrom ?? namesFrom);
  const nameComp = ramp(compNameFrom);
  const nameValve = ramp(valveNameFrom);
  const fanSpin = frame * 9;

  const tempTags: { x: number; y: number; t: number; text: string }[] = isHeat
    ? [
        { x: 700, y: 92, t: 70, text: "約70℃" },
        { x: 470, y: 590, t: 35, text: "約35℃" },
        { x: 1000, y: 712, t: -10, text: "約−10℃" },
      ]
    : [
        { x: 98, y: 612, t: 5, text: "5℃" },
        { x: 470, y: 212, t: 10, text: "10℃" },
        { x: 990, y: 212, t: 80, text: "80℃" },
        { x: 1430, y: 590, t: 50, text: "50℃" },
      ];

  const wrapperStyle: React.CSSProperties = {
    position: "absolute",
    left: x,
    top: y,
    width: W,
    height: H,
    transform: `scale(${scale})`,
    transformOrigin: "50% 50%",
  };

  return (
    <div style={wrapperStyle}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
        <defs>
          <pattern id="hp-wall" width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={18} height={18} fill={AIR.grayLight} />
            <path d="M 0 0 V 18" stroke={AIR.gray} strokeWidth={7} />
          </pattern>
        </defs>
        {/* 室内・室外のパネル */}
        <rect x={20} y={30} width={520} height={710} rx={26} fill={AIR.room} stroke={POP.ink} strokeWidth={5} />
        <rect x={590} y={30} width={890} height={710} rx={26} fill={AIR.outside} stroke={POP.ink} strokeWidth={5} />
        <rect x={540} y={30} width={50} height={710} fill="url(#hp-wall)" stroke={POP.ink} strokeWidth={5} />
        <text x={50} y={80} fontFamily={POP_HEADING} fontSize={38} fill={POP.ink}>
          室内{roomTemp ? `　${roomTemp}` : ""}
        </text>
        <text x={1450} y={80} textAnchor="end" fontFamily={POP_HEADING} fontSize={38} fill={POP.ink}>
          {outTemp ? `${outTemp}　` : ""}室外
        </text>
        {/* 室外機・室内機のケース */}
        <rect x={640} y={110} width={800} height={610} rx={24} fill="none" stroke={POP.ink} strokeWidth={4} strokeDasharray="14 10" opacity={0.45} />
        <rect x={110} y={175} width={340} height={395} rx={24} fill="none" stroke={POP.ink} strokeWidth={4} strokeDasharray="14 10" opacity={0.45} />
        <text x={656} y={140} fontFamily={POP_HEADING} fontSize={24} fill={POP.ink} opacity={0.6}>室外機</text>
        <text x={126} y={203} fontFamily={POP_HEADING} fontSize={24} fill={POP.ink} opacity={0.6}>室内機</text>

        {/* 圧力の帯 */}
        {press > 0
          ? pipeLayers.map((l, i) => (
              <path key={`band-${i}`} d={l.d} fill="none" stroke={l.high ? POP.pink : POP.cyan} strokeWidth={52} strokeLinejoin="round" strokeLinecap="round" opacity={0.33 * press} />
            ))
          : null}

        {/* 熱交換器（管の下に描く） */}
        <g opacity={shown("evap") > 0 ? 1 : 0} transform={`translate(${EVAP.x + EVAP.w / 2} ${EVAP.y + EVAP.h / 2}) scale(${shown("evap") || 1}) translate(${-(EVAP.x + EVAP.w / 2)} ${-(EVAP.y + EVAP.h / 2)})`}>
          <HX box={EVAP} glow={isHeat ? glowOf("cond") : glowOf("evap")} />
        </g>
        <g opacity={shown("cond") > 0 ? 1 : 0} transform={`translate(${COND.x + COND.w / 2} ${COND.y + COND.h / 2}) scale(${shown("cond") || 1}) translate(${-(COND.x + COND.w / 2)} ${-(COND.y + COND.h / 2)})`}>
          <HX box={COND} glow={isHeat ? glowOf("evap") : glowOf("cond")} frost={frost} />
        </g>

        {/* 管：ink の外側 → 白 → 温度の色を薄く */}
        {pipeLayers.map((l, i) => (
          <path key={`po-${i}`} d={l.d} fill="none" stroke={POP.ink} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {pipeLayers.map((l, i) => (
          <path key={`pi-${i}`} d={l.d} fill="none" stroke={POP.white} strokeWidth={15} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {pipeLayers.map((l, i) => (
          <path key={`pc-${i}`} d={l.d} fill="none" stroke={l.color} strokeWidth={15} strokeLinejoin="round" strokeLinecap="round" opacity={0.32} />
        ))}
        {/* 管が交わる所の「橋」 */}
        {fw > 0.5 ? (
          <g>
            <path d={`M ${HOP_X - 34} 260 H ${HOP_X + 34}`} stroke={POP.ink} strokeWidth={26} />
            <path d={`M ${HOP_X - 40} 260 H ${HOP_X + 40}`} stroke={POP.white} strokeWidth={15} />
            <path d={`M ${HOP_X - 40} 260 H ${HOP_X + 40}`} stroke={tempColor(isHeat ? -5 : 80)} strokeWidth={15} opacity={0.32} />
          </g>
        ) : null}

        {/* 熱の矢印（空気 ↔ 熱交換器）。壁は越えない */}
        {arrows > 0 ? (
          isHeat ? (
            <g>
              {[300, 400, 500].map((yy, i) => (
                <HeatArrowShape key={`h1-${i}`} x1={150} y1={yy - 20} x2={46} y2={yy - 20} width={30} progress={arrowsIn} />
              ))}
              {[300, 400, 500].map((yy, i) => (
                <HeatArrowShape key={`h2-${i}`} x1={1472} y1={yy - 20} x2={1380} y2={yy - 20} width={24} progress={arrowsOut} />
              ))}
            </g>
          ) : (
            <g>
              {[300, 400, 500].map((yy, i) => (
                <HeatArrowShape key={`c1-${i}`} x1={40} y1={yy - 20} x2={142} y2={yy - 20} width={26} progress={arrowsIn} />
              ))}
              {[300, 400, 500].map((yy, i) => (
                <HeatArrowShape key={`c2-${i}`} x1={1378} y1={yy - 20} x2={1474} y2={yy - 20} width={34} progress={arrowsOut} />
              ))}
            </g>
          )
        ) : null}

        {/* 圧縮機・膨張弁・四方弁 */}
        <g opacity={shown("valve") > 0 ? 1 : 0} transform={`translate(${VALVE.x} ${VALVE.y}) scale(${shown("valve") || 1}) translate(${-VALVE.x} ${-VALVE.y})`}>
          <ExpansionValve glow={glowOf("valve")} />
        </g>
        <g opacity={shown("comp") > 0 ? 1 : 0} transform={`translate(${compC[0]} ${compC[1]}) scale(${shown("comp") || 1}) translate(${-compC[0]} ${-compC[1]})`}>
          <Compressor c={compC} glow={glowOf("comp")} spin={flowFrom !== null && frame >= (flowFrom ?? 0) ? frame * 6 : 0} r={compR} />
        </g>
        {fw > 0 ? <FourWay heat={heatK} glow={glowOf("fourway")} s={popScale(frame, fourWayFrom ?? 0)} /> : null}

        {/* 粒 */}
        <g opacity={swDip * (flowFrom !== null ? interpolate(frame, [flowFrom ?? 0, (flowFrom ?? 0) + 8], [0, 1], clamp) : 0)}>{particles}</g>

        {/* 室外のファン */}
        <g transform={`translate(1428 692)`}>
          <circle r={34} fill={POP.white} stroke={POP.ink} strokeWidth={4} />
          <g transform={`rotate(${fanSpin})`}>
            {[0, 120, 240].map((a) => (
              <ellipse key={a} cx={0} cy={-15} rx={8} ry={15} fill={POP.cyan} stroke={POP.ink} strokeWidth={3} transform={`rotate(${a})`} />
            ))}
          </g>
          <circle r={5} fill={POP.ink} />
        </g>

        {/* 圧力の小札 */}
        {press > 0 ? (
          <g opacity={press}>
            <rect x={1000} y={540} width={112} height={50} rx={12} fill={POP.pink} stroke={POP.ink} strokeWidth={4} />
            <text x={1056} y={566} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={30} fill={POP.white}>高圧</text>
            <rect x={300} y={686} width={112} height={50} rx={12} fill={POP.cyan} stroke={POP.ink} strokeWidth={4} />
            <text x={356} y={712} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={30} fill={POP.ink}>低圧</text>
          </g>
        ) : null}

        {/* 温度札 */}
        {temps
          ? tempTags.slice(0, tempCount).map((tag) => (
              <g key={tag.text} opacity={tempOp}>
                <rect x={tag.x - 62} y={tag.y - 27} width={124} height={54} rx={14} fill={tempColor(tag.t)} stroke={POP.ink} strokeWidth={4.5} />
                <text x={tag.x} y={tag.y + 1} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={32} fill={POP.ink}>
                  {tag.text}
                </text>
              </g>
            ))
          : null}

      </svg>
      {/* 名前札（暖房で室内・室外の熱交換器の名前が入れかわる） */}
      {[
        { x: 270, y: 566, k: nameIn, label: isHeat ? "凝縮器" : "蒸発器", hot: isHeat, a: -2 },
        { x: 1222, y: 566, k: nameOut, label: isHeat ? "蒸発器" : "凝縮器", hot: !isHeat, a: 2 },
        { x: compC[0], y: compC[1] + compR * 0.95 + 44, k: nameComp, label: "圧縮機", hot: false, a: -2 },
        { x: VALVE.x, y: 712, k: nameValve, label: "膨張弁", hot: false, a: 2 },
      ].map((n) =>
        n.k > 0 ? (
          <div
            key={n.label + n.x}
            style={{
              position: "absolute",
              left: n.x,
              top: n.y,
              transform: `translate(-50%, -50%) rotate(${n.a}deg) scale(${interpolate(n.k, [0, 0.6, 1], [0.6, 1.08, 1])})`,
              opacity: Math.min(1, n.k * 3),
              padding: "4px 18px",
              background: n.hot ? POP.pink : POP.cyan,
              color: n.hot ? POP.white : POP.ink,
              border: `5px solid ${POP.ink}`,
              borderRadius: 16,
              boxShadow: `5px 5px 0 ${POP.ink}`,
              fontFamily: POP_HEADING,
              fontSize: 36,
              whiteSpace: "nowrap",
            }}
          >
            {n.label}
          </div>
        ) : null,
      )}
    </div>
  );
};

/** ループ図の中の点 → 画面座標（x,y,scale が既定のとき） */
export const loopToScreen = (px: number, py: number, x = 360, y = 100, scale = 1): Pt => [
  x + W / 2 + (px - W / 2) * scale,
  y + H / 2 + (py - H / 2) * scale,
];

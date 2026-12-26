// 02章の図：アルコール綿／打ち水（EvaporationScene）、沸騰温度エレベーター（BoilingElevator）
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { AIR, POP, POP_BODY, POP_HEADING, clamp, mulberry32, popScale, tempColor } from "../theme";
import { HeatDot } from "../parts/icons";
import { GaugeArt, MountainArt, PotArt } from "../parts/art";
import { PopBadge } from "../parts/base";

const RND = (() => {
  const r = mulberry32(21);
  return Array.from({ length: 60 }, () => r());
})();

/** 上がっていく気体の輪と、一緒に持ち去られる熱のつぶ */
const Rising: React.FC<{ x0: number; x1: number; y0: number; y1: number; f: number; n?: number }> = ({ x0, x1, y0, y1, f, n = 9 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const period = 70;
      const p = ((f + RND[i] * period) % period) / period;
      const x = x0 + (x1 - x0) * RND[i + 10] + Math.sin(p * 6 + i) * 10;
      const y = y0 + (y1 - y0) * p;
      const op = interpolate(p, [0, 0.15, 0.8, 1], [0, 1, 1, 0]);
      return (
        <g key={i} opacity={op}>
          <circle cx={x} cy={y} r={20} fill={POP.white} stroke={POP.ink} strokeWidth={5} />
          {i % 2 === 0 ? <HeatDot cx={x + 28} cy={y - 20} r={13} sw={3.5} /> : null}
        </g>
      );
    })}
  </>
);

export const EvaporationScene: React.FC<{ scene: "swab" | "uchimizu" }> = ({ scene }) => {
  const f = useCurrentFrame();
  return (
    <svg width={1100} height={700} viewBox="0 0 1100 700" style={{ position: "absolute", left: 560, top: 120, overflow: "visible", transform: `scale(${popScale(f)})` }}>
      {scene === "swab" ? (
        <>
          {/* 腕 */}
          <path d="M 40 520 C 300 470, 700 470, 1060 500 L 1060 640 C 700 610, 300 610, 40 660 Z" fill="#FFD9BF" stroke={POP.ink} strokeWidth={7} strokeLinejoin="round" />
          {/* ぬれた所 */}
          <ellipse cx={560} cy={510} rx={190} ry={26} fill={POP.cyan} opacity={interpolate(f, [0, 60], [0.55, 0.25], clamp)} />
          {/* アルコール綿 */}
          <g transform={`translate(${interpolate(f, [0, 40], [380, 760], clamp)} ${448}) rotate(-8)`}>
            <rect x={-80} y={-50} width={160} height={70} rx={16} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
            <path d="M -60 -30 h 120 M -60 -10 h 120" stroke={AIR.gray} strokeWidth={4} />
          </g>
          <Rising x0={400} x1={720} y0={480} y1={130} f={f} />
          {/* 吹き出し */}
          <g transform={`translate(190 170) scale(${popScale(f, 18)})`} opacity={f >= 18 ? 1 : 0}>
            <path d="M -120 -70 H 120 A 30 30 0 0 1 150 -40 V 30 A 30 30 0 0 1 120 60 H 0 L -40 110 L -30 60 H -120 A 30 30 0 0 1 -150 30 V -40 A 30 30 0 0 1 -120 -70 Z" fill={POP.white} stroke={POP.ink} strokeWidth={6} />
            <text x={0} y={-5} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={64} fill={POP.cyan} stroke={POP.ink} strokeWidth={3} paintOrder="stroke">
              ひやっ
            </text>
          </g>
          <text x={560} y={600} textAnchor="middle" fontFamily={POP_BODY} fontWeight={800} fontSize={40} fill={POP.ink}>
            肌の熱を持っていく
          </text>
        </>
      ) : (
        <>
          {/* 太陽 */}
          <circle cx={960} cy={110} r={60} fill={POP.yellow} stroke={POP.ink} strokeWidth={6} />
          {/* 地面 */}
          <rect x={30} y={470} width={1040} height={190} rx={24} fill="#E9C38E" stroke={POP.ink} strokeWidth={7} />
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={150 + i * 200} cy={505 + (i % 2) * 20} rx={80} ry={14} fill={POP.cyan} opacity={interpolate(f, [0, 90], [0.8, 0.35], clamp)} stroke={POP.ink} strokeWidth={3} />
          ))}
          {/* ひしゃくの水 */}
          <g transform="translate(150 250)">
            <path d="M 0 0 H 110 V 70 A 20 20 0 0 1 90 90 H 20 A 20 20 0 0 1 0 70 Z" fill="#C98F55" stroke={POP.ink} strokeWidth={6} />
            <path d="M 110 30 L 230 -40" stroke={POP.ink} strokeWidth={10} strokeLinecap="round" />
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={40 + i * 25} cy={120 + ((f * 4 + i * 30) % 110)} r={9} fill={POP.cyan} stroke={POP.ink} strokeWidth={3} />
            ))}
          </g>
          <Rising x0={300} x1={900} y0={470} y1={150} f={f} n={11} />
          <text x={560} y={600} textAnchor="middle" fontFamily={POP_BODY} fontWeight={800} fontSize={40} fill={POP.ink}>
            地面の熱を持っていく
          </text>
        </>
      )}
    </svg>
  );
};

/* ------------------------------------------------------------------ */

const LEVELS = [
  { p: "1気圧", t: -52, g: 0.05 },
  { p: "約8倍", t: 0, g: 0.42 },
  { p: "約31倍", t: 50, g: 0.92 },
];
const T_MIN = -60;
const T_MAX = 60;

/**
 * 沸騰温度エレベーター。level（0〜3、小数でなめらか）で針と泡の高さが上がる。
 * 左にゲージ、右に温度目盛り。show40 で「真夏の外 40℃」の線。
 */
export const BoilingElevator: React.FC<{ level: number; show40?: number; x?: number }> = ({ level, show40, x = 1060 }) => {
  const f = useCurrentFrame();
  const top = 150;
  const bot = 800;
  const yOf = (t: number) => bot - ((t - T_MIN) / (T_MAX - T_MIN)) * (bot - top);
  const li = Math.max(0, Math.min(2, level - 1));
  const i0 = Math.floor(li);
  const i1 = Math.min(2, i0 + 1);
  const fr = li - i0;
  const temp = level < 1 ? -52 : LEVELS[i0].t + (LEVELS[i1].t - LEVELS[i0].t) * fr;
  const gauge = level < 1 ? 0.05 : LEVELS[i0].g + (LEVELS[i1].g - LEVELS[i0].g) * fr;
  const by = yOf(temp);
  const s = popScale(f);
  const line40 = show40 !== undefined ? interpolate(f, [show40, show40 + 14], [0, 1], clamp) : 0;
  const ex = x + 430; // 目盛りの柱
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${s})`, transformOrigin: `${ex}px 470px` }}>
      {/* ゲージ */}
      <div style={{ position: "absolute", left: x, top: 260 }}>
        <GaugeArt size={260} v={gauge} />
        <div style={{ textAlign: "center", marginTop: 6 }}>
          <PopBadge tone="term" size={40} angle={-2} still>
            {level < 1 ? "1気圧" : LEVELS[Math.round(li)].p}
          </PopBadge>
        </div>
        <div style={{ textAlign: "center", marginTop: 18, fontFamily: POP_BODY, fontWeight: 800, fontSize: 30, color: POP.ink }}>圧力（大気圧の何倍）</div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {/* 柱 */}
        <rect x={ex - 70} y={top - 20} width={140} height={bot - top + 40} rx={30} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
        <rect x={ex - 52} y={by} width={104} height={bot - by + 2} rx={8} fill={tempColor(temp)} opacity={0.55} />
        {/* 目盛り */}
        {[-50, -25, 0, 25, 50].map((t) => (
          <g key={t}>
            <path d={`M ${ex - 70} ${yOf(t)} h -18`} stroke={POP.ink} strokeWidth={4} />
            <text x={ex - 94} y={yOf(t)} textAnchor="end" dominantBaseline="central" fontFamily={POP_BODY} fontWeight={800} fontSize={28} fill={POP.ink} opacity={0.6}>
              {t}℃
            </text>
          </g>
        ))}
        {/* 40℃ の線 */}
        {line40 > 0 ? (
          <g opacity={line40}>
            <path d={`M ${ex - 80} ${yOf(40)} H ${ex + 80 + 230 * line40}`} stroke={POP.red} strokeWidth={6} strokeDasharray="16 10" />
            <text x={ex + 90} y={yOf(40) + 28} dominantBaseline="central" fontFamily={POP_HEADING} fontSize={30} fill={POP.red} stroke={POP.white} strokeWidth={6} paintOrder="stroke">
              真夏の外 40℃
            </text>
          </g>
        ) : null}
        {/* 泡（沸騰しているところ） */}
        {Array.from({ length: 7 }, (_, i) => {
          const p = ((f * 1.4 + i * 13) % 40) / 40;
          return <circle key={i} cx={ex - 40 + i * 13} cy={by + 26 - p * 34} r={5 + (i % 3) * 2} fill={POP.white} stroke={POP.ink} strokeWidth={2.5} opacity={1 - p} />;
        })}
        {/* エレベーターのかご */}
        <g transform={`translate(${ex} ${by})`}>
          <path d="M -84 0 H 84" stroke={POP.ink} strokeWidth={8} strokeLinecap="round" />
          <path d="M 108 -18 L 84 0 L 108 18 Z" fill={POP.pink} stroke={POP.ink} strokeWidth={4} strokeLinejoin="round" />
        </g>
      </svg>
      {/* 沸騰温度の札 */}
      <div
        style={{
          position: "absolute",
          left: ex + 120,
          top: by - 36,
          width: 260,
          textAlign: "left",
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "6px 16px",
            background: tempColor(temp),
            border: `5px solid ${POP.ink}`,
            borderRadius: 16,
            boxShadow: `5px 5px 0 ${POP.ink}`,
            fontFamily: POP_HEADING,
            fontSize: 40,
            color: POP.ink,
          }}
        >
          {temp < -40 ? "約−52℃" : `約${Math.round(temp)}℃`}
        </span>
      </div>
      <div style={{ position: "absolute", left: ex - 130, top: 56, width: 260, textAlign: "center", fontFamily: POP_BODY, fontWeight: 800, fontSize: 30, color: POP.ink }}>
        沸騰する温度
      </div>
    </div>
  );
};

/** 山の上の鍋／圧力鍋の2コマ */
export const PotPanels: React.FC<{ showRight: number; shrink?: number }> = ({ showRight, shrink = 0 }) => {
  const f = useCurrentFrame();
  const k = 1 - shrink * 0.45;
  const panel = (left: number, title: string, sub: string, tone: string, children: React.ReactNode, delay: number) =>
    f >= delay ? (
      <div
        style={{
          position: "absolute",
          left,
          top: 150,
          width: 520,
          height: 600,
          boxSizing: "border-box",
          background: POP.white,
          border: `6px solid ${POP.ink}`,
          borderRadius: 30,
          boxShadow: `10px 10px 0 ${POP.ink}`,
          overflow: "hidden",
          transform: `scale(${popScale(f, delay)})`,
        }}
      >
        <div style={{ height: 90, background: tone, borderBottom: `6px solid ${POP.ink}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POP_HEADING, fontSize: 46, color: POP.ink }}>
          {title}
        </div>
        <div style={{ height: 380, position: "relative" }}>{children}</div>
        <div style={{ textAlign: "center", fontFamily: POP_HEADING, fontSize: 44, color: POP.ink }}>{sub}</div>
      </div>
    ) : null;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${-shrink * 20}px, ${shrink * 60}px) scale(${k})`, transformOrigin: "380px 150px" }}>
      {panel(
        380,
        "山の上の鍋",
        "100℃より低く沸騰",
        POP.cyan,
        <>
          <div style={{ position: "absolute", left: 60, top: 20 }}>
            <MountainArt w={400} />
          </div>
          <div style={{ position: "absolute", left: 120, top: 170 }}>
            <PotArt w={280} t={f} />
          </div>
        </>,
        0,
      )}
      {panel(
        940,
        "圧力鍋",
        "100℃を超えて沸騰",
        POP.pink,
        <div style={{ position: "absolute", left: 100, top: 80 }}>
          <PotArt w={320} pressure t={f} bubbles={0.8} />
        </div>,
        showRight,
      )}
    </div>
  );
};

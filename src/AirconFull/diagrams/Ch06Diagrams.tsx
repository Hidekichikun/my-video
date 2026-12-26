// 06章の図：電力のグラフ（InverterPowerGraph）、実験カード（ExperimentCard）、外出時間のスライダー（OutingSlider）
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { AIR, POP, POP_BODY, POP_HEADING, clamp, popScale } from "../theme";
import { NoteBadge } from "../parts/marks";
import { PopBadge } from "../parts/base";

const GX0 = 470;
const GX1 = 1780;
const GY0 = 200; // 上
const GY1 = 770; // 横軸
const X = (t: number) => GX0 + (GX1 - GX0) * t;
const Y = (v: number) => GY1 - (GY1 - GY0) * v;

const sample = (fn: (t: number) => number, n = 160) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [X(t), Y(fn(t))] as [number, number];
  });
const toD = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
const cut = (pts: [number, number][], p: number) => pts.slice(0, Math.max(2, Math.ceil(pts.length * p)));
const area = (pts: [number, number][]) => `${toD(pts)} L ${pts[pts.length - 1][0]} ${GY1} L ${pts[0][0]} ${GY1} Z`;

// 一定速：ON/OFF の四角い波
const onoff = (t: number) => {
  const c = (t * 5) % 1;
  return c < 0.55 ? 0.78 : 0.04;
};
// インバーター：高く始まって低く平らに
const inv = (t: number) => 0.32 + 0.55 * Math.exp(-t * 6);
// つけっぱなし：ほぼ一定（低め）
const keep = (t: number) => 0.3 + 0.04 * Math.sin(t * 30);
// 外出中 OFF → 再起動（t 0.25〜0.55 が OFF、その後に山）
const OFF_A = 0.22;
const OFF_B = 0.55;
const restart = (t: number) => {
  if (t < OFF_A) return keep(t);
  if (t < OFF_B) return 0;
  const k = t - OFF_B;
  return 0.3 + 0.55 * Math.exp(-k * 12);
};

const Axes: React.FC<{ yLabel: string }> = ({ yLabel }) => (
  <g>
    <rect x={GX0 - 70} y={GY0 - 60} width={GX1 - GX0 + 110} height={GY1 - GY0 + 130} rx={30} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
    <path d={`M ${GX0} ${GY0 - 20} V ${GY1} H ${GX1}`} fill="none" stroke={POP.ink} strokeWidth={6} />
    <path d={`M ${GX1 - 4} ${GY1 - 12} L ${GX1 + 18} ${GY1} L ${GX1 - 4} ${GY1 + 12} Z`} fill={POP.ink} />
    <path d={`M ${GX0 - 12} ${GY0 - 16} L ${GX0} ${GY0 - 38} L ${GX0 + 12} ${GY0 - 16} Z`} fill={POP.ink} />
    <text x={GX0 + 20} y={GY0 - 26} fontFamily={POP_HEADING} fontSize={32} fill={POP.ink}>{yLabel}</text>
    <text x={GX1 - 10} y={GY1 + 42} textAnchor="end" fontFamily={POP_HEADING} fontSize={32} fill={POP.ink}>時間 →</text>
  </g>
);

export const InverterPowerGraph: React.FC<{
  variant: "control" | "area";
  /** 線を描く進み（フレーム） */
  drawFrom?: number;
  secondFrom?: number;
  shadeFrom?: number;
  restartFrom?: number;
  offFrom?: number;
  arrowsFrom?: number;
}> = ({ variant, drawFrom = 0, secondFrom = 0, shadeFrom, restartFrom, offFrom, arrowsFrom }) => {
  const f = useCurrentFrame();
  const p1 = interpolate(f, [drawFrom, drawFrom + 40], [0, 1], clamp);
  const p2 = interpolate(f, [secondFrom, secondFrom + 40], [0, 1], clamp);
  const shade = shadeFrom !== undefined ? interpolate(f, [shadeFrom, shadeFrom + 20], [0, 1], clamp) : 0;
  const hl = (from?: number) => (from !== undefined ? interpolate(f, [from, from + 10], [0, 1], clamp) : 0);
  const a = variant === "control" ? sample(onoff, 400) : sample(keep);
  const b = variant === "control" ? sample(inv) : sample(restart, 300);
  const colA = variant === "control" ? POP.pink : POP.green;
  const colB = variant === "control" ? POP.green : POP.pink;
  const arrows = hl(arrowsFrom);
  const rs = hl(restartFrom);
  const off = hl(offFrom);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${popScale(f)})`, transformOrigin: "1120px 480px" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <Axes yLabel="電力" />
        {/* 面積 */}
        {shade > 0 ? (
          <g opacity={shade}>
            <path d={area(a)} fill={colA} opacity={0.35} />
            <path d={area(b)} fill={colB} opacity={0.35} />
          </g>
        ) : null}
        {off > 0 ? (
          <g opacity={off}>
            <rect x={X(OFF_A)} y={GY0} width={X(OFF_B) - X(OFF_A)} height={GY1 - GY0} fill={POP.yellow} opacity={0.35} />
            <text x={(X(OFF_A) + X(OFF_B)) / 2} y={GY1 - 50} textAnchor="middle" fontFamily={POP_HEADING} fontSize={36} fill={POP.ink}>止めている間：0</text>
          </g>
        ) : null}
        {rs > 0 ? (
          <g opacity={rs}>
            <ellipse cx={X(OFF_B + 0.04)} cy={Y(0.72)} rx={90} ry={110} fill="none" stroke={POP.pink} strokeWidth={8} strokeDasharray="14 8" />
            <text x={X(OFF_B + 0.04) + 104} y={Y(0.62)} fontFamily={POP_HEADING} fontSize={36} fill={POP.pink} stroke={POP.white} strokeWidth={8} paintOrder="stroke">冷やし直しの山</text>
          </g>
        ) : null}
        {p1 > 0.01 ? (
          <g>
            <path d={toD(cut(a, p1))} fill="none" stroke={POP.ink} strokeWidth={16} strokeLinejoin="round" />
            <path d={toD(cut(a, p1))} fill="none" stroke={colA} strokeWidth={9} strokeLinejoin="round" />
          </g>
        ) : null}
        {f >= secondFrom && p2 > 0.01 ? (
          <g>
            <path d={toD(cut(b, p2))} fill="none" stroke={POP.ink} strokeWidth={16} strokeLinejoin="round" />
            <path d={toD(cut(b, p2))} fill="none" stroke={colB} strokeWidth={9} strokeLinejoin="round" />
          </g>
        ) : null}
        {arrows > 0 ? (
          <g opacity={arrows}>
            <text x={X(0.06)} y={Y(0.96)} fontFamily={POP_HEADING} fontSize={36} fill={POP.ink} stroke={POP.white} strokeWidth={8} paintOrder="stroke">暑いうち：速く</text>
            <text x={X(0.36)} y={Y(0.5)} fontFamily={POP_HEADING} fontSize={36} fill={POP.ink} stroke={POP.white} strokeWidth={8} paintOrder="stroke">設定温度の近く：ゆっくり</text>
            <path d={`M ${X(0.5)} ${Y(0.45)} L ${X(0.5)} ${Y(0.37)}`} stroke={POP.ink} strokeWidth={6} />
          </g>
        ) : null}
      </svg>
      {/* 凡例 */}
      <div style={{ position: "absolute", left: 1290, top: 170, display: "flex", flexDirection: "column", gap: 12, opacity: p1 }}>
        {(variant === "control"
          ? [
              [POP.pink, "一定速（ON/OFF）", 0],
              [POP.green, "インバーター", secondFrom],
            ]
          : [
              [POP.green, "つけっぱなし", 0],
              [POP.pink, "外出中OFF→再起動", secondFrom],
            ]
        ).map(([c, t, at]) =>
          f >= (at as number) ? (
            <div key={t as string} style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: POP_BODY, fontWeight: 800, fontSize: 30, color: POP.ink }}>
              <span style={{ width: 46, height: 14, background: c as string, border: `4px solid ${POP.ink}`, borderRadius: 8 }} />
              {t}
            </div>
          ) : null,
        )}
      </div>
      {variant === "area" ? <NoteBadge text="模式図" x={1840} y={40} /> : null}
    </div>
  );
};

/** 大阪のマンションでの夏の実験（ダイキン調べ） */
export const ExperimentCard: React.FC<{ resultFrom?: number }> = ({ resultFrom }) => {
  const f = useCurrentFrame();
  const col = (x: number, title: string, sub: string, ans: string, delay: number) => (
    <div style={{ position: "absolute", left: x, top: 150, width: 500, height: 200, boxSizing: "border-box", border: `5px solid ${POP.ink}`, borderRadius: 24, background: POP.cream, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
      <div style={{ fontFamily: POP_HEADING, fontSize: 40, color: POP.ink }}>{title}</div>
      <div style={{ fontFamily: POP_BODY, fontWeight: 800, fontSize: 26, color: POP.ink, opacity: 0.7 }}>{sub}</div>
      {resultFrom !== undefined && f >= delay ? (
        <div style={{ transform: `scale(${popScale(f, delay)})` }}>
          <PopBadge tone="ok" size={38} angle={-2} still>{ans}</PopBadge>
        </div>
      ) : (
        <div style={{ fontFamily: POP_HEADING, fontSize: 44, color: AIR.gray }}>？</div>
      )}
    </div>
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 680,
        top: 190,
        width: 1140,
        height: 520,
        boxSizing: "border-box",
        background: POP.white,
        border: `6px solid ${POP.ink}`,
        borderRadius: 34,
        boxShadow: `10px 10px 0 ${POP.ink}`,
        transform: `scale(${popScale(f)})`,
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 36, width: "100%", textAlign: "center", fontFamily: POP_HEADING, fontSize: 52, color: POP.ink }}>大阪のマンションでの夏の実験</div>
      {col(50, "日中 9〜18時", "30分ごとの入り切り と比べて", "つけっぱなし◎", resultFrom ?? 0)}
      {col(580, "夜 18〜23時", "つけっぱなし と比べて", "入り切り◎", (resultFrom ?? 0) + 14)}
      <div style={{ position: "absolute", left: 0, top: 390, width: "100%", textAlign: "center" }}>
        <span style={{ display: "inline-block", padding: "8px 20px", background: POP.pink, color: POP.white, border: `5px solid ${POP.ink}`, borderRadius: 16, fontFamily: POP_BODY, fontWeight: 800, fontSize: 28 }}>
          ダイキン調べ・2016年8月・約14畳・冷房26℃の一例
        </span>
      </div>
    </div>
  );
};

/** 外出時間のスライダー。pos 0〜1（つまみ）、band は境目のゆれ */
export const OutingSlider: React.FC<{ pos: number; wobble?: number; x0?: number; x1?: number; y?: number; tags?: boolean }> = ({
  pos,
  wobble = 0,
  x0 = 480,
  x1 = 1760,
  y = 470,
  tags = true,
}) => {
  const f = useCurrentFrame();
  const mid = 0.5 + Math.sin(f / 9) * 0.08 * wobble;
  const left = pos < mid;
  const kx = x0 + (x1 - x0) * pos;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${popScale(f)})`, transformOrigin: `${(x0 + x1) / 2}px ${y}px` }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <defs>
          <linearGradient id="out-band" x1="0" x2="1">
            <stop offset="0" stopColor={POP.green} />
            <stop offset={Math.max(0, mid - 0.12)} stopColor={POP.green} />
            <stop offset={Math.min(1, mid + 0.12)} stopColor={POP.pink} />
            <stop offset="1" stopColor={POP.pink} />
          </linearGradient>
        </defs>
        <rect x={x0} y={y - 30} width={x1 - x0} height={60} rx={30} fill="url(#out-band)" stroke={POP.ink} strokeWidth={6} />
        <rect x={x0 + (x1 - x0) * (mid - 0.1)} y={y - 50} width={(x1 - x0) * 0.2} height={100} rx={20} fill={POP.white} opacity={0.45} />
        <text x={x0} y={y + 90} fontFamily={POP_HEADING} fontSize={36} fill={POP.ink}>外出が短い</text>
        <text x={x1} y={y + 90} textAnchor="end" fontFamily={POP_HEADING} fontSize={36} fill={POP.ink}>外出が長い</text>
        <text x={(x0 + x1) / 2} y={y + 90} textAnchor="middle" fontFamily={POP_BODY} fontWeight={800} fontSize={30} fill={POP.ink} opacity={0.6}>境目はぼんやり</text>
        <g transform={`translate(${kx} ${y})`}>
          <circle r={48} fill={POP.white} stroke={POP.ink} strokeWidth={7} />
          <circle r={18} fill={left ? POP.green : POP.pink} stroke={POP.ink} strokeWidth={4} />
        </g>
      </svg>
      {tags ? (
        <>
          <div style={{ position: "absolute", left: 520, top: 230, opacity: left ? 1 : 0.35, transform: `scale(${left ? 1.06 : 0.94})` }}>
            <PopBadge tone="ok" size={46} angle={-2} still>つけたまま有利</PopBadge>
          </div>
          <div style={{ position: "absolute", left: 1320, top: 230, opacity: left ? 0.35 : 1, transform: `scale(${left ? 0.94 : 1.06})` }}>
            <PopBadge tone="note" size={46} angle={2} still>消す方が有利</PopBadge>
          </div>
        </>
      ) : null}
    </div>
  );
};

// 07章：冷媒の比較（RefrigerantBarChart）、ODP/GWP のメーター、漏れる管
// 08章：思い出しクイズ（QuizCountdown）
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { AIR, POP, POP_BODY, POP_HEADING, clamp, popScale } from "../theme";
import { PopArrow, PopBadge } from "../parts/base";
import { NoteBadge } from "../parts/marks";
import { GlobeArt } from "../parts/art";
import { KeywordIcon, type IconName } from "../parts/icons";

const REF = [
  { name: "R22", gwp: 1810, gwpText: "1,810", odp: "ODP 0.055", odpTone: "note" as const, x: 720, note: "塩素あり" },
  { name: "R410A", gwp: 2090, gwpText: "約2,090", odp: "ODP 0", odpTone: "ok" as const, x: 1140, note: "" },
  { name: "R32", gwp: 675, gwpText: "675", odp: "ODP 0", odpTone: "ok" as const, x: 1560, note: "" },
];
const BASE = 800;
const MAXH = 380;
const hOf = (g: number) => (g / 2090) * MAXH;

export const RefrigerantBarChart: React.FC<{ s2: number; s3: number; s4: number; s5: number }> = ({ s2, s3, s4, s5 }) => {
  const f = useCurrentFrame();
  const starts = [s2, s3, s4];
  const third = interpolate(f, [s4 + 20, s4 + 34], [0, 1], clamp);
  const split = interpolate(f, [s5, s5 + 14], [0, 1], clamp);
  return (
    <>
      {/* 時系列カード */}
      {REF.map((r, i) => (
        <div
          key={r.name}
          style={{
            position: "absolute",
            left: r.x - 150,
            top: 120,
            width: 300,
            height: 150,
            boxSizing: "border-box",
            background: POP.white,
            border: `6px solid ${POP.ink}`,
            borderRadius: 26,
            boxShadow: `8px 8px 0 ${POP.ink}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            transform: `scale(${popScale(f, i * 8)}) rotate(${i % 2 ? 1.5 : -1.5}deg)`,
            opacity: f >= i * 8 ? 1 : 0,
          }}
        >
          <div style={{ fontFamily: POP_HEADING, fontSize: 54, color: POP.ink, lineHeight: 1.1 }}>{r.name}</div>
          {f >= starts[i] ? (
            <PopBadge tone={r.odpTone} size={26} angle={0} delay={starts[i]} style={{ padding: "4px 12px" }}>
              {r.odp}
            </PopBadge>
          ) : (
            <div style={{ height: 46 }} />
          )}
        </div>
      ))}
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", left: REF[i].x + 160, top: 150, opacity: f >= 6 + i * 8 ? 1 : 0, transform: `scale(${popScale(f, 6 + i * 8)})` }}>
          <PopArrow width={90} height={76} />
        </div>
      ))}
      {f >= s2 + 6 ? (
        <div style={{ position: "absolute", left: REF[0].x - 120, top: 290 }}>
          <PopBadge tone="note" size={30} angle={-3} delay={s2 + 6}>
            塩素あり
          </PopBadge>
        </div>
      ) : null}
      {/* 棒 */}
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={`M 420 ${BASE} H 1800`} stroke={POP.ink} strokeWidth={6} />
        <text x={430} y={BASE - MAXH - 10} fontFamily={POP_HEADING} fontSize={32} fill={POP.ink}>GWP</text>
        {REF.map((r, i) => {
          const g = interpolate(f, [starts[i], starts[i] + 18], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
          if (g <= 0) return null;
          const h = hOf(r.gwp) * g;
          const isMix = i === 1 && split > 0;
          return (
            <g key={r.name}>
              {isMix ? (
                <>
                  <rect x={r.x - 90} y={BASE - h} width={180} height={h / 2} fill={POP.pink} stroke={POP.ink} strokeWidth={6} />
                  <rect x={r.x - 90} y={BASE - h / 2} width={180} height={h / 2} fill={POP.cyan} stroke={POP.ink} strokeWidth={6} />
                  <g opacity={split}>
                    <text x={r.x} y={BASE - h * 0.75} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={36} fill={POP.white} stroke={POP.ink} strokeWidth={7} paintOrder="stroke">R125</text>
                    <text x={r.x} y={BASE - h * 0.25} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={36} fill={POP.ink} stroke={POP.white} strokeWidth={7} paintOrder="stroke">R32</text>
                  </g>
                </>
              ) : (
                <rect x={r.x - 90} y={BASE - h} width={180} height={h} rx={6} fill={i === 2 ? POP.cyan : i === 1 ? POP.pink : POP.red} stroke={POP.ink} strokeWidth={6} />
              )}
              <text x={r.x} y={BASE - h - 32} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={40} fill={POP.ink} stroke={POP.white} strokeWidth={8} paintOrder="stroke">
                {r.gwpText}
              </text>
            </g>
          );
        })}
        {third > 0 ? (
          <g opacity={third}>
            <path d={`M ${REF[1].x - 100} ${BASE - hOf(2090) / 3} H ${REF[2].x + 100}`} stroke={POP.ink} strokeWidth={5} strokeDasharray="14 10" />
          </g>
        ) : null}
      </svg>
      {third > 0 ? (
        <div style={{ position: "absolute", left: REF[2].x + 100, top: BASE - hOf(2090) / 3 - 150 }}>
          <PopBadge tone="meaning" size={56} angle={-4} delay={s4 + 20}>
            約1/3
          </PopBadge>
        </div>
      ) : null}
      {split > 0 ? (
        <div style={{ position: "absolute", left: REF[1].x - 360, top: BASE - hOf(2090) / 2 - 40 }}>
          <PopBadge tone="term" size={36} angle={-3} delay={s5 + 6}>
            混ぜた冷媒
          </PopBadge>
        </div>
      ) : null}
      <NoteBadge text="※GWPはAR4の100年値・同じ重さを放出した場合" x={1840} y={302} size={26} delay={s2} />
    </>
  );
};

/** ODP と GWP のメーター（07-02〜03） */
export const OdpGwpMeters: React.FC<{ labelsFrom: number }> = ({ labelsFrom }) => {
  const f = useCurrentFrame();
  const show = f >= labelsFrom;
  const card = (cx: number, title: string, meaning: string, base: string, art: React.ReactNode, delay: number) => (
    <div
      style={{
        position: "absolute",
        left: cx - 250,
        top: 170,
        width: 500,
        height: 560,
        boxSizing: "border-box",
        background: POP.white,
        border: `6px solid ${POP.ink}`,
        borderRadius: 30,
        boxShadow: `10px 10px 0 ${POP.ink}`,
        transform: `scale(${popScale(f, delay)}) rotate(${cx < 1200 ? -1.5 : 1.5}deg)`,
        opacity: f >= delay ? 1 : 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        paddingTop: 26,
      }}
    >
      <div style={{ fontFamily: POP_HEADING, fontSize: 64, color: POP.ink }}>{show ? title : "？"}</div>
      <div style={{ height: 250, display: "flex", alignItems: "center" }}>{art}</div>
      {show ? (
        <>
          <PopBadge tone="meaning" size={36} angle={-2} delay={labelsFrom + 4}>
            {meaning}
          </PopBadge>
          <div style={{ marginTop: 18, fontFamily: POP_BODY, fontWeight: 800, fontSize: 28, color: POP.ink, opacity: 0.7 }}>{base}</div>
        </>
      ) : null}
    </div>
  );
  return (
    <>
      {card(
        980,
        "ODP",
        "オゾン層を壊す力",
        "基準：CFC-11＝1",
        <svg width={260} height={220} viewBox="0 0 130 110">
          <path d="M 10 100 A 55 55 0 0 1 120 100" fill="none" stroke={POP.cyan} strokeWidth={14} />
          <path d="M 60 46 L 68 58 L 60 66 L 70 78" fill="none" stroke={POP.ink} strokeWidth={4} />
          <circle cx={65} cy={100} r={26} fill={POP.green} stroke={POP.ink} strokeWidth={4} />
          <circle cx={108} cy={22} r={13} fill={POP.yellow} stroke={POP.ink} strokeWidth={3.5} />
        </svg>,
        0,
      )}
      {card(1540, "GWP", "地球を温める力", "基準：CO₂＝1", <GlobeArt size={220} blanket />, 8)}
    </>
  );
};

/** 管から冷媒の粒が漏れる（07-02） */
export const LeakArt: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: "1250px 430px" }}>
      <path d="M 760 430 H 1740" stroke={POP.ink} strokeWidth={70} strokeLinecap="round" />
      <path d="M 760 430 H 1740" stroke={AIR.steel} strokeWidth={50} strokeLinecap="round" />
      <path d="M 1230 404 l 14 12 l -10 10 l 14 14" fill="none" stroke={POP.ink} strokeWidth={6} />
      {Array.from({ length: 9 }, (_, i) => {
        const p = ((f * 1.2 + i * 11) % 80) / 80;
        const x = 1240 + Math.sin(i * 2.1) * 140 * p;
        const y = 400 - p * 250;
        return <circle key={i} cx={x} cy={y} r={14} fill={POP.white} stroke={POP.ink} strokeWidth={4} opacity={1 - p} />;
      })}
      <text x={1250} y={560} textAnchor="middle" fontFamily={POP_HEADING} fontSize={50} fill={POP.ink}>もし漏れたら？</text>
    </svg>
  );
};

/** クイズ：アイコン → 問いカード → 3・2・1 のリング */
export const QuizCountdown: React.FC<{
  q: number;
  question: string;
  icons: IconName[];
  countFrom: number;
  countLen?: number;
}> = ({ q, question, icons, countFrom, countLen = 75 }) => {
  const f = useCurrentFrame();
  const c = f - countFrom;
  const ring = interpolate(c, [0, countLen], [0, 1], clamp);
  const num = 3 - Math.min(2, Math.floor((c / countLen) * 3));
  const R = 80;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 680,
          top: 140,
          width: 1160,
          height: 360,
          boxSizing: "border-box",
          background: POP.white,
          border: `6px solid ${POP.ink}`,
          borderRadius: 34,
          boxShadow: `10px 10px 0 ${POP.ink}`,
          transform: `scale(${popScale(f, 10)}) rotate(-1deg)`,
          opacity: f >= 10 ? 1 : 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 60px",
        }}
      >
        <div style={{ position: "absolute", left: -30, top: -40, width: 120, height: 120, borderRadius: "50%", background: POP.cyan, border: `6px solid ${POP.ink}`, boxShadow: `6px 6px 0 ${POP.ink}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POP_HEADING, fontSize: 54, color: POP.ink }}>
          Q{q}
        </div>
        <div style={{ fontFamily: POP_HEADING, fontSize: 64, color: POP.ink, lineHeight: 1.35, textAlign: "center", whiteSpace: "pre-line" }}>{question}</div>
      </div>
      <div style={{ position: "absolute", left: 720, top: 570, display: "flex", gap: 40 }}>
        {icons.map((n, i) => (
          <KeywordIcon key={n} name={n} size={190} showLabel delay={i * 6} />
        ))}
      </div>
      {c >= 0 && c < countLen + 6 ? (
        <svg width={220} height={220} viewBox="-110 -110 220 220" style={{ position: "absolute", left: 1680 - 110, top: 690 - 110, overflow: "visible", transform: `scale(${popScale(c)})` }}>
          <circle r={R} fill={POP.white} stroke={POP.ink} strokeWidth={8} />
          <circle r={R} fill="none" stroke={POP.pink} strokeWidth={18} strokeDasharray={`${2 * Math.PI * R * ring} ${2 * Math.PI * R}`} transform="rotate(-90)" strokeLinecap="round" />
          <circle r={R + 13} fill="none" stroke={POP.ink} strokeWidth={4} />
          <text y={6} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={96} fill={POP.ink} transform={`scale(${interpolate((c % (countLen / 3)) / (countLen / 3), [0, 0.2, 1], [1.3, 1, 1], clamp)})`}>
            {num}
          </text>
        </svg>
      ) : null}
    </>
  );
};

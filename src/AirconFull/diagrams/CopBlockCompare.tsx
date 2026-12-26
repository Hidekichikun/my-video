// 01章：電気ヒーター（電気1→熱1）とエアコン（電気1＋外の熱4→部屋に熱5）のブロック比較
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { POP, POP_BODY, POP_HEADING, clamp, popScale } from "../theme";
import { PopArrow } from "../parts/base";
import { BoltPath, HeatDot } from "../parts/icons";

const B = 92;

const Block: React.FC<{ kind: "bolt" | "heat"; x: number; y: number; delay?: number; fromX?: number; fromY?: number; dim?: boolean }> = ({ kind, x, y, delay = 0, fromX, fromY, dim }) => {
  const f = useCurrentFrame() - delay;
  if (f < 0) return null;
  const k = interpolate(f, [0, 14], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const px = fromX === undefined ? x : fromX + (x - fromX) * k;
  const py = fromY === undefined ? y : fromY + (y - fromY) * k - Math.sin(k * Math.PI) * 80;
  const s = fromX === undefined ? popScale(f) : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: px - B / 2,
        top: py - B / 2,
        width: B,
        height: B,
        boxSizing: "border-box",
        borderRadius: 18,
        border: `6px solid ${POP.ink}`,
        boxShadow: `5px 5px 0 ${POP.ink}`,
        background: kind === "bolt" ? POP.yellow : dim ? "#F7B5B0" : POP.red,
        transform: `scale(${s})`,
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 80 80">
        {kind === "bolt" ? (
          <BoltPath x={26} y={14} s={1.25} />
        ) : (
          <>
            {[28, 40, 52].map((x0) => (
              <path key={x0} d={`M ${x0} 34 q -4 -6 0 -12 q 4 -6 0 -12`} fill="none" stroke={POP.white} strokeWidth={4.5} strokeLinecap="round" />
            ))}
            <HeatDot cx={40} cy={54} r={13} sw={3.5} />
          </>
        )}
      </svg>
    </div>
  );
};

const RowLabel: React.FC<{ y: number; title: string; sub: string; delay?: number }> = ({ y, title, sub, delay = 0 }) => {
  const f = useCurrentFrame() - delay;
  if (f < 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 390,
        top: y - 75,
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
        transform: `scale(${popScale(f)})`,
      }}
    >
      <div style={{ fontFamily: POP_HEADING, fontSize: 44, color: POP.ink }}>{title}</div>
      <div style={{ fontFamily: POP_BODY, fontWeight: 800, fontSize: 30, color: POP.ink, opacity: 0.75 }}>{sub}</div>
    </div>
  );
};

const Caption: React.FC<{ x: number; y: number; children: React.ReactNode; delay?: number }> = ({ x, y, children, delay = 0 }) => {
  const f = useCurrentFrame() - delay;
  if (f < 0) return null;
  return (
    <div style={{ position: "absolute", left: x - 160, top: y, width: 320, textAlign: "center", fontFamily: POP_BODY, fontWeight: 800, fontSize: 30, color: POP.ink }}>
      {children}
    </div>
  );
};

/** step1：ヒーター行 / step2：エアコン行 / step3：外の熱4が飛んでくる（frames は各 step の開始フレーム） */
export const CopBlockCompare: React.FC<{ s1: number; s2: number; s3: number }> = ({ s1, s2, s3 }) => {
  const f = useCurrentFrame();
  const Y1 = 250;
  const Y2 = 570;
  const arrowAt = (x: number, y: number, delay: number) =>
    f >= delay ? (
      <div style={{ position: "absolute", left: x, top: y - 45, transform: `scale(${popScale(f, delay)})` }}>
        <PopArrow width={110} height={90} />
      </div>
    ) : null;
  const room = [
    [1530, Y2 + 46],
    [1630, Y2 + 46],
    [1730, Y2 + 46],
    [1580, Y2 - 50],
    [1680, Y2 - 50],
  ];
  return (
    <>
      {/* ヒーター行 */}
      <RowLabel y={Y1} title="電気ヒーター" sub="ふつうの暖房器具" delay={s1} />
      <Block kind="bolt" x={790} y={Y1} delay={s1 + 8} />
      <Caption x={790} y={Y1 + 58} delay={s1 + 8}>電気 1</Caption>
      {arrowAt(880, Y1, s1 + 16)}
      <Block kind="heat" x={1080} y={Y1} delay={s1 + 24} />
      <Caption x={1080} y={Y1 + 58} delay={s1 + 24}>熱 1</Caption>

      {/* エアコン行 */}
      <RowLabel y={Y2} title="エアコン" sub="効率5（COP 5）" delay={s2} />
      <Block kind="bolt" x={790} y={Y2} delay={s2 + 8} />
      <Caption x={790} y={Y2 + 58} delay={s2 + 8}>電気 1</Caption>
      {f >= s3 ? (
        <div style={{ position: "absolute", left: 856, top: Y2 - 40, fontFamily: POP_HEADING, fontSize: 70, color: POP.ink, transform: `scale(${popScale(f, s3)})` }}>＋</div>
      ) : null}
      {[0, 1, 2, 3].map((i) => (
        <Block key={i} kind="heat" x={970 + i * 98} y={Y2} delay={s3 + 6 + i * 6} fromX={1840} fromY={160} />
      ))}
      <Caption x={1117} y={Y2 + 58} delay={s3 + 30}>外の空気から 熱 4</Caption>
      {arrowAt(1340, Y2, s2 + 16)}
      {room.map(([x, y], i) => (
        <Block key={i} kind="heat" x={x} y={y} delay={s2 + 24 + i * 6} />
      ))}
      <Caption x={1630} y={Y2 + 104} delay={s2 + 40}>部屋に 熱 5</Caption>
      {f >= s3 + 36 ? (
        <div
          style={{
            position: "absolute",
            left: 1100 - 330,
            top: 742,
            width: 660,
            boxSizing: "border-box",
            padding: "10px 0",
            textAlign: "center",
            background: POP.yellow,
            border: `6px solid ${POP.ink}`,
            borderRadius: 22,
            boxShadow: `8px 8px 0 ${POP.ink}`,
            fontFamily: POP_HEADING,
            fontSize: 48,
            color: POP.ink,
            transform: `rotate(-1.5deg) scale(${popScale(f, s3 + 36)})`,
          }}
        >
          電気1 ＋ 外の熱4 ＝ 熱5
        </div>
      ) : null}
    </>
  );
};

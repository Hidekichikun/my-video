// 左右2枚の温度カード＋間の熱の矢印（00・03-05・04-07〜10・08 Q1）
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { POP, POP_BODY, POP_HEADING, clamp, popScale, tempColor } from "../theme";
import { HeatArrowShape, Stamp, ThermoArt } from "../parts/marks";

export type TempSide = {
  label: string;
  /** 数値（℃）。null で「？」 */
  value: number | null;
  /** カウントアップするフレーム数（0 は最初から） */
  countFrom?: number;
  delay?: number;
  prefix?: string;
};

export const TempCard: React.FC<{
  side: TempSide;
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  delay?: number;
}> = ({ side, cx, cy, w = 420, h = 300, delay = 0 }) => {
  const f = useCurrentFrame() - delay;
  if (f < 0) return null;
  const count = side.countFrom ?? 0;
  const v = side.value === null ? null : count > 0 ? Math.round(interpolate(f, [0, count], [side.value > 0 ? Math.max(0, side.value - 12) : 0, side.value], clamp)) : side.value;
  const col = v === null ? "#D8D8E0" : tempColor(v);
  const k = w / 420;
  return (
    <div
      style={{
        position: "absolute",
        left: cx - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
        boxSizing: "border-box",
        background: POP.white,
        border: `6px solid ${POP.ink}`,
        borderRadius: 30 * k,
        boxShadow: `10px 10px 0 ${POP.ink}`,
        transform: `scale(${popScale(f)})`,
        overflow: "hidden",
      }}
    >
      <div style={{ height: 86 * k, background: col, borderBottom: `6px solid ${POP.ink}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POP_HEADING, fontSize: 48 * k, color: POP.ink }}>
        {side.label}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18 * k, height: h - 92 * k }}>
        <ThermoArt level={v === null ? 0.3 : Math.min(1, Math.max(0.08, (v + 15) / 100))} color={col} size={150 * k} />
        <div style={{ fontFamily: POP_HEADING, fontSize: 110 * k, color: POP.ink, lineHeight: 1 }}>
          {v === null ? "？" : `${side.prefix ?? ""}${v}`}
          <span style={{ fontSize: 60 * k }}>{v === null ? "" : "℃"}</span>
        </div>
      </div>
    </div>
  );
};

export const TempCompareCard: React.FC<{
  left: TempSide;
  right: TempSide;
  /** 矢印の向き */
  arrow?: "l2r" | "r2l" | "none";
  arrowFrom?: number;
  wrong?: boolean;
  /** 矢印の位置に揺れる「？」 */
  questionFrom?: number;
  stamp?: { kind: "x" | "o"; at: number };
  leftX?: number;
  rightX?: number;
  y?: number;
  w?: number;
  h?: number;
  arrowColor?: string;
  arrowLabel?: string;
  /** 矢印を途中で止める（0〜1） */
  arrowMax?: number;
}> = ({
  left,
  right,
  arrow = "none",
  arrowFrom = 0,
  wrong = false,
  questionFrom,
  stamp,
  leftX = 930,
  rightX = 1550,
  y = 420,
  w = 420,
  h = 300,
  arrowColor,
  arrowLabel,
  arrowMax = 1,
}) => {
  const f = useCurrentFrame();
  const gapL = leftX + w / 2 + 14;
  const gapR = rightX - w / 2 - 14;
  const mid = (gapL + gapR) / 2;
  const prog = interpolate(f, [arrowFrom, arrowFrom + 14], [0, arrowMax], clamp);
  const q = questionFrom !== undefined && f >= questionFrom;
  const wob = Math.sin((f - (questionFrom ?? 0)) / 4) * 10;
  return (
    <>
      <TempCard side={left} cx={leftX} cy={y} w={w} h={h} delay={left.delay ?? 0} />
      <TempCard side={right} cx={rightX} cy={y} w={w} h={h} delay={right.delay ?? 0} />
      {arrow !== "none" && f >= arrowFrom ? (
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
          <HeatArrowShape
            x1={arrow === "l2r" ? gapL - 6 : gapR + 6}
            y1={y}
            x2={arrow === "l2r" ? gapR + 6 : gapL - 6}
            y2={y}
            width={Math.min(58, (gapR - gapL) * 0.32)}
            progress={prog}
            color={arrowColor ?? (wrong ? POP.red : POP.yellow)}
          />
        </svg>
      ) : null}
      {arrowLabel && f >= arrowFrom + 6 ? (
        <div
          style={{
            position: "absolute",
            left: mid,
            top: y + h / 2 + (stamp ? 72 : 18),
            transform: `translateX(-50%) scale(${popScale(f, arrowFrom + 6)})`,
            whiteSpace: "nowrap",
            padding: "6px 22px",
            background: POP.white,
            border: `4px solid ${POP.ink}`,
            borderRadius: 999,
            boxShadow: `4px 4px 0 ${POP.ink}`,
            fontFamily: POP_BODY,
            fontWeight: 800,
            fontSize: 34,
            color: POP.ink,
          }}
        >
          {arrowLabel}
        </div>
      ) : null}
      {q ? (
        <div
          style={{
            position: "absolute",
            left: mid - 70,
            top: y - 90,
            width: 140,
            textAlign: "center",
            fontFamily: POP_HEADING,
            fontSize: 150,
            lineHeight: 1,
            color: POP.yellow,
            WebkitTextStroke: `10px ${POP.ink}`,
            paintOrder: "stroke",
            textShadow: `6px 6px 0 ${POP.pink}`,
            transform: `rotate(${wob}deg) scale(${popScale(f, questionFrom)})`,
          }}
        >
          ？
        </div>
      ) : null}
      {stamp && f >= stamp.at ? <Stamp kind={stamp.kind} x={mid} y={y + h / 2 - 10} size={130} delay={stamp.at} /> : null}
    </>
  );
};

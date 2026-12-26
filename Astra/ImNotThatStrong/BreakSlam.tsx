import React from "react";
import { AbsoluteFill, random } from "remotion";

/**
 * ラスサビ前のブレイク（2:14〜2:16）。
 * 暗闇に低音3発（I'M / NOT / THAT）で巨大な文字を叩きつけ、そのたびに白い女神がストロボのように一瞬だけ見える。
 * 2:15.77 の STRONG で白く弾けてラスサビへ。円の衝撃波は timeline.ts の IMPACT_TIMES（StageEffects）が出す。
 */

const FONT_EN = "'INTS Cormorant', Georgia, serif";
const CYAN = "#52e8ff";
const PINK = "#ff2e93";

export const BREAK_WORDS = [
  { at: 134.24, word: "I'M" },
  { at: 134.68, word: "NOT" },
  { at: 135.11, word: "THAT" },
  { at: 135.77, word: "STRONG" },
];
const BREAK_END = 136.5;
/** ストロボで見せる白い女神の時刻（ラスサビ頭の全身） */
const GODDESS_T = 137.0;
const GLIMPSE_ZOOM = [1.5, 1.28, 1.1];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

export const BreakSlam: React.FC<{
  t: number;
  frame: number;
  render: (t: number) => React.ReactNode;
}> = ({ t, frame, render }) => {
  if (t < BREAK_WORDS[0].at || t > BREAK_END) return null;
  let idx = 0;
  for (let i = 0; i < BREAK_WORDS.length; i++) if (t >= BREAK_WORDS[i].at) idx = i;
  const { at, word } = BREAK_WORDS[idx];
  const dt = t - at;
  const flash = Math.exp(-dt * 8);
  const isStrong = idx === BREAK_WORDS.length - 1;
  const k = Math.floor(frame / 2);
  const r = (n: string) => random(`ints-brk-${n}-${idx}-${k}`);

  const fontSize = isStrong ? 330 : 300;
  const punch = 1 + (isStrong ? 0.5 : 0.35) * (1 - easeOut(dt / 0.12)) + dt * 0.05;
  const shakeX = (r("sx") - 0.5) * 2 * 22 * flash;
  const shakeY = (r("sy") - 0.5) * 2 * 12 * flash;
  const split = 5 + 42 * flash;
  const wordOpacity = isStrong ? 1 - clamp01((dt - 0.16) / 0.3) : 1;

  const wordStyle: React.CSSProperties = {
    fontFamily: FONT_EN,
    fontWeight: 700,
    fontSize,
    letterSpacing: "0.08em",
    lineHeight: 1,
    whiteSpace: "nowrap",
  };
  const wordStack = (
    <div style={{ position: "relative" }}>
      <div style={{ ...wordStyle, position: "absolute", inset: 0, color: CYAN, opacity: 0.85, transform: `translateX(${-split}px)`, mixBlendMode: "screen" }}>
        {word}
      </div>
      <div style={{ ...wordStyle, position: "absolute", inset: 0, color: PINK, opacity: 0.85, transform: `translateX(${split}px)`, mixBlendMode: "screen" }}>
        {word}
      </div>
      <div
        style={{
          ...wordStyle,
          position: "relative",
          // STRONG は白い閃光の上に出るので黒い文字にする
          color: isStrong ? "#0b0c12" : "#f6f7fb",
          textShadow: isStrong ? "0 0 30px rgba(255,255,255,0.6)" : "0 0 40px rgba(255,255,255,0.35), 0 6px 40px rgba(0,0,0,0.8)",
        }}
      >
        {word}
      </div>
    </div>
  );
  // 叩きつけ直後は横に切ってずらす
  const slices = dt < 0.2 ? 6 : 0;
  const wordBody =
    slices > 0 ? (
      <div style={{ position: "relative" }}>
        <div style={{ visibility: "hidden" }}>{wordStack}</div>
        {Array.from({ length: slices }, (_, i) => {
          const a = (i / slices) * 100;
          const b = ((i + 1) / slices) * 100;
          const dx = (r(`sl${i}`) - 0.5) * 2 * 110 * flash;
          return (
            <div key={i} style={{ position: "absolute", inset: 0, clipPath: `inset(${a}% -300px ${100 - b}% -300px)`, transform: `translateX(${dx.toFixed(1)}px)` }}>
              {wordStack}
            </div>
          );
        })}
      </div>
    ) : (
      wordStack
    );

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* ストロボ：白い女神が一瞬だけ焼き付く（NOT はネガ反転） */}
      {!isStrong && flash > 0.03 && (
        <AbsoluteFill
          style={{
            opacity: 0.92 * flash,
            transform: `scale(${GLIMPSE_ZOOM[idx]}) translate(${shakeX}px, ${shakeY}px)`,
            transformOrigin: "50% 38%",
            filter: `grayscale(1) contrast(1.55) brightness(${(1.05 + flash * 0.6).toFixed(2)})${idx === 1 ? " invert(1)" : ""}`,
          }}
        >
          {render(GODDESS_T)}
        </AbsoluteFill>
      )}
      {/* STRONG：白く弾ける */}
      {isStrong && <AbsoluteFill style={{ background: "#ffffff", opacity: 0.9 * Math.exp(-dt * 5) }} />}
      {/* 走査線 */}
      <AbsoluteFill
        style={{
          opacity: 0.3 + 0.4 * flash,
          background:
            "repeating-linear-gradient(180deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, rgba(0,0,0,0.4) 2px, rgba(0,0,0,0) 4px)",
          mixBlendMode: "overlay",
        }}
      />
      {/* 巨大な文字 */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: wordOpacity,
          transform: `translate(${shakeX.toFixed(1)}px, ${(shakeY - 30).toFixed(1)}px) scale(${punch.toFixed(4)})`,
        }}
      >
        {wordBody}
      </AbsoluteFill>
      {/* 細い横線のノイズ */}
      {Array.from({ length: Math.round(6 + 10 * flash) }, (_, i) => {
        const w = 80 + r(`lw${i}`) * 700;
        const c = r(`lc${i}`);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: r(`lx${i}`) * (1920 - w),
              top: r(`ly${i}`) * 1080,
              width: w,
              height: 1 + Math.round(r(`lh${i}`) * 2),
              background: c < 0.4 ? PINK : c < 0.8 ? CYAN : "#ffffff",
              opacity: 0.4 + 0.5 * flash,
              mixBlendMode: "screen",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

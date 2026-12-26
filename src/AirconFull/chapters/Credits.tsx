// 最後のクレジット（5秒）
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { PopBackground } from "../parts";
import { KeywordIcon, type IconName } from "../parts/icons";
import { POP, POP_BODY, POP_HEADING, clamp } from "../theme";

const LINES = [
  "ナレーション：VOICEVOX:暁記ミタマ",
  "BGM：Find You Again（Instrumental）",
  "参考：ダイキン工業、パナソニック、日本冷凍空調学会、三菱電機、環境省、経済産業省 ほか",
  "※図とアニメーションはすべて手作りの模式図です（AI生成画像は使っていません）",
  "※動画の制作には、Codex と Claude Code を使っています",
];
const ICONS: IconName[] = ["heat", "refrigerant", "compressor", "valve", "fourway", "drop", "inverter", "cop"];

export const Credits: React.FC = () => {
  const f = useCurrentFrame();
  const out = interpolate(f, [130, 150], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <PopBackground />
      <div
        style={{
          position: "absolute",
          left: 160,
          top: 110,
          width: 1600,
          textAlign: "center",
          fontFamily: POP_HEADING,
          fontSize: 76,
          color: POP.white,
          WebkitTextStroke: `10px ${POP.ink}`,
          paintOrder: "stroke",
          textShadow: `6px 6px 0 ${POP.pink}`,
          opacity: interpolate(f, [0, 8], [0, 1], clamp),
        }}
      >
        ご視聴ありがとうございました
      </div>
      <div
        style={{
          position: "absolute",
          left: 160,
          top: 300,
          width: 1600,
          boxSizing: "border-box",
          background: POP.white,
          border: `6px solid ${POP.ink}`,
          borderRadius: 30,
          boxShadow: `10px 10px 0 ${POP.ink}`,
          padding: "30px 44px",
          fontFamily: POP_BODY,
          fontWeight: 800,
          fontSize: 34,
          lineHeight: 1.8,
          color: POP.ink,
          opacity: interpolate(f, [6, 16], [0, 1], clamp),
        }}
      >
        {LINES.map((l) => (
          <div key={l}>{l}</div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, width: 1920, top: 760, display: "flex", justifyContent: "center", gap: 36 }}>
        {ICONS.map((n, i) => (
          <KeywordIcon key={n} name={n} size={110} delay={14 + i * 3} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

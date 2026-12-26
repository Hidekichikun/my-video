// December Lights — 縦ショート3本（1080×1920 / 30fps）
// フル尺と同じカット表・3Dステージ・2Dキーフレームを、縦専用の FOV／切り出し中心／大きめ縦リリックで再構成する
// intro 0:00–0:39.6 / sabi 1:16–1:38 / bridge 3:20–3:48 / outro 4:17–4:49.6
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from "remotion";
import { EN_FONT, JP_FONT, Overlay, Stage, TitleCard, ensureDLFonts } from "./FullMV";
import {
  FPS,
  SHORT_H,
  SHORT_W,
  SONG_SEC,
  type ShortDef,
  beatPulse,
  easeOut,
  isChorus,
  lyricAt,
  smoothstep,
} from "./fullData";

ensureDLFonts();

const splitLines = (text: string, english: boolean): string[] => {
  if (english) {
    const parts = text.split(/,\s*/).filter(Boolean);
    return parts.map((p, i) => (i < parts.length - 1 ? `${p},` : p));
  }
  return text.split(/\s+/).filter(Boolean);
};

const LyricsTall: React.FC<{ t: number }> = ({ t }) => {
  const cur = lyricAt(t);
  if (!cur) return null;
  const { lyric, opacity, enter } = cur;
  const chorus = isChorus(lyric.sec + 0.1);
  const pulse = chorus ? beatPulse(t) : 0;
  const lines = splitLines(lyric.text, lyric.english);
  const glow = chorus
    ? `0 0 ${20 + pulse * 16}px rgba(255,204,120,0.85), 0 4px 20px rgba(0,0,0,0.92)`
    : "0 0 18px rgba(120,170,255,0.5), 0 4px 18px rgba(0,0,0,0.92)";
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1290,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: lyric.english ? 4 : 14,
        opacity,
      }}
    >
      {lines.map((ln, i) => {
        const e = easeOut(Math.max(0, Math.min(1, (enter * 1.0 - i * 0.18) / 0.82)), 2);
        return (
          <div
            key={i}
            style={{
              fontFamily: lyric.english ? EN_FONT : JP_FONT,
              fontStyle: lyric.english ? "italic" : "normal",
              fontSize: lyric.english ? 84 : chorus ? 78 : 72,
              fontWeight: lyric.english ? 500 : 600,
              letterSpacing: lyric.english ? "0.03em" : "0.12em",
              color: lyric.english ? "#fff0cc" : "#f6f8ff",
              textShadow: glow,
              whiteSpace: "nowrap",
              opacity: e,
              transform: `translateY(${(1 - e) * 22}px)`,
            }}
          >
            {ln}
          </div>
        );
      })}
    </div>
  );
};

const Badge: React.FC<{ t: number; from: number }> = ({ t, from }) => {
  const a = smoothstep(from + 0.2, from + 1.2, t);
  return (
    <div style={{ position: "absolute", top: 110, left: 0, right: 0, textAlign: "center", opacity: a * 0.8 }}>
      <div
        style={{
          fontFamily: EN_FONT,
          fontStyle: "italic",
          fontSize: 64,
          letterSpacing: "0.12em",
          color: "#fff4d8",
          textShadow: "0 0 22px rgba(255,200,110,0.8), 0 3px 14px rgba(0,0,0,0.7)",
        }}
      >
        December Lights
      </div>
      <div
        style={{
          marginTop: 8,
          fontFamily: JP_FONT,
          fontSize: 28,
          letterSpacing: "0.6em",
          color: "rgba(240,236,255,0.85)",
          textShadow: "0 2px 10px rgba(0,0,0,0.8)",
        }}
      >
        六ツ扉
      </div>
    </div>
  );
};

export const DecemberLightsShortV: React.FC<ShortDef> = (props) => {
  const frame = useCurrentFrame();
  const total = Math.round((props.to - props.from) * FPS);
  const t = props.from + frame / FPS;
  const fadeIn = interpolate(frame, [0, 9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [total - 30, total - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const showEndTitle = props.to >= SONG_SEC - 0.01;
  // 曲頭から始まるショートはフル尺と同じ 11.5〜19.2 秒にタイトルを出し、上のバッジはその後から出す
  const showIntroTitle = props.from < 11.5 && !props.noTitle;
  const badgeFrom = showIntroTitle ? 19.0 : props.from;
  return (
    <AbsoluteFill style={{ backgroundColor: "#020308" }}>
      <Audio
        src={staticFile("december-lights/december-lights.wav")}
        startFrom={Math.round(props.from * FPS)}
        endAt={Math.round(props.to * FPS)}
        volume={(f) =>
          Math.min(
            interpolate(f, [0, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            interpolate(f, [total - 36, total - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          )
        }
      />
      <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
        <Stage t={t} W={SHORT_W} H={SHORT_H} vertical />
        <Overlay t={t} W={SHORT_W} H={SHORT_H} bars={false} />
        {showEndTitle ? (
          <TitleCard t={t} from={284.4} to={SONG_SEC + 1} scale={0.62} y="40%" />
        ) : null}
        {showIntroTitle ? <TitleCard t={t} from={11.5} to={19.2} scale={0.62} y="40%" /> : null}
        {!props.noTitle && !(showEndTitle && t > 284.2) && !(showIntroTitle && t < badgeFrom) ? <Badge t={t} from={badgeFrom} /> : null}
        <LyricsTall t={t} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export { SHORT_H, SHORT_W };

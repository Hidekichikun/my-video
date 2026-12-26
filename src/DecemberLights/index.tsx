import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from "remotion";
import {
  CHORUS_DROP_LOCAL_SEC,
  FPS,
  PROTO_DURATION_FRAMES,
  PROTO_LYRICS,
  PROTO_START_SEC,
  beatPulse,
  clamp01,
} from "./data";
import { DecemberLightsScene3D } from "./Scene3D";

export const DECEMBER_LIGHTS_PROTO_DURATION = PROTO_DURATION_FRAMES;

export const DecemberLightsProto: React.FC = () => {
  const frame = useCurrentFrame();
  const localSec = frame / FPS;
  const songSec = PROTO_START_SEC + localSec;
  const pulse = beatPulse(songSec);

  // サビ頭（7.0s）のゴールデン・フラッシュ＆アナモルフィック・レンズフレア
  const dropFlash =
    localSec >= CHORUS_DROP_LOCAL_SEC - 0.12 && localSec < CHORUS_DROP_LOCAL_SEC + 1.1
      ? Math.pow(
          clamp01(1 - Math.abs(localSec - CHORUS_DROP_LOCAL_SEC) / (localSec < CHORUS_DROP_LOCAL_SEC ? 0.12 : 1.1)),
          2.2,
        )
      : 0;

  // フェードイン／フェードアウト
  const fadeIn = interpolate(frame, [0, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [PROTO_DURATION_FRAMES - 24, PROTO_DURATION_FRAMES], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const masterOpacity = Math.min(fadeIn, fadeOut);

  // 現在表示する歌詞
  const activeLyric = PROTO_LYRICS.find((l) => songSec >= l.startSec && songSec < l.endSec);
  let lyricOpacity = 0;
  let lyricY = 12;
  if (activeLyric) {
    const enter = clamp01((songSec - activeLyric.startSec) / 0.28);
    const exit = clamp01((activeLyric.endSec - songSec) / 0.28);
    lyricOpacity = Math.min(enter, exit);
    lyricY = (1 - enter) * 14;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#040710" }}>
      {/* 実曲音源（1:11.0〜1:33.0） */}
      <Audio
        src={staticFile("december-lights/december-lights.wav")}
        startFrom={Math.round(PROTO_START_SEC * FPS)}
      />

      {/* 3D イルミネーション並木道＆立体カメラシーン */}
      <AbsoluteFill style={{ opacity: masterOpacity }}>
        <DecemberLightsScene3D localSec={localSec} />
      </AbsoluteFill>

      {/* サビ頭の横長アナモルフィック・ゴールドフレア */}
      {dropFlash > 0.005 ? (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse 90% 18% at 50% 48%, rgba(255,226,158,${0.85 * dropFlash}) 0%, rgba(120,190,255,${0.32 * dropFlash}) 45%, transparent 80%)`,
            mixBlendMode: "screen",
          }}
        />
      ) : null}

      {/* 映画的な周辺減光（ビネット）＆上下の薄いシネスコ帯 */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse 78% 72% at 50% 50%, transparent 45%, rgba(3,6,16,0.68) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 54,
          backgroundColor: "rgba(3,5,12,0.86)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 54,
          backgroundColor: "rgba(3,5,12,0.86)",
        }}
      />

      {/* 右上の控えめなプロトタイプ表示 */}
      <div
        style={{
          position: "absolute",
          top: 72,
          right: 48,
          fontFamily: '"Segoe UI", sans-serif',
          fontSize: 14,
          letterSpacing: "0.2em",
          color: "rgba(255, 232, 184, 0.55)",
          opacity: masterOpacity,
        }}
      >
        DECEMBER LIGHTS // 3D CAMERA PROTOTYPE
      </div>

      {/* 劇場版アニメ風リリック表示 */}
      {activeLyric ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: activeLyric.isEnglish ? 112 : 104,
            display: "flex",
            justifyContent: "center",
            opacity: lyricOpacity * masterOpacity,
            transform: `translateY(${lyricY}px)`,
            padding: "0 80px",
          }}
        >
          <div
            style={{
              fontFamily: activeLyric.isEnglish
                ? '"Georgia", "Times New Roman", serif'
                : '"Yu Mincho", "Hiragino Mincho ProN", serif',
              fontStyle: activeLyric.isEnglish ? "italic" : "normal",
              fontSize: activeLyric.isEnglish ? 54 : activeLyric.isChorus ? 44 : 38,
              fontWeight: activeLyric.isChorus ? 600 : 500,
              letterSpacing: activeLyric.isEnglish ? "0.06em" : "0.14em",
              color: activeLyric.isEnglish ? "#fff2cf" : "#f5f7ff",
              textAlign: "center",
              textShadow: activeLyric.isChorus
                ? `0 0 ${18 + pulse * 14}px rgba(255, 206, 118, 0.85), 0 4px 18px rgba(0, 0, 0, 0.85)`
                : "0 0 14px rgba(130, 185, 255, 0.55), 0 3px 14px rgba(0, 0, 0, 0.85)",
            }}
          >
            {activeLyric.text}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

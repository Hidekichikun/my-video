import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { audioData } from "./audioData";
import { GoddessRig, RigPose } from "./GoddessRig";
import { DynamicBackdrop, MistTransition, StageEffects } from "./StageEffects";
import { GlitchScene, getGlitchAt } from "./Glitch";
import { LYRICS, LyricLine, getImpactPulse, getSectionAt } from "./timeline";

export const IM_NOT_THAT_STRONG_DURATION = audioData.totalFrames; // 5147 frames (171.56s @ 30fps)

const FONT_GLITCH = "'INTS Glitch', 'INTS Shippori', serif";
const FONT_EN = "'INTS Cormorant', Georgia, serif";

const loadFonts = async () => {
  const faces = [
    new FontFace(
      "INTS Shippori",
      `url(${staticFile("im-not-that-strong/fonts/ShipporiMincho-SemiBold.ttf")}) format('truetype')`
    ),
    new FontFace(
      "INTS Cormorant",
      `url(${staticFile("im-not-that-strong/fonts/CormorantGaramond-VF.ttf")}) format('truetype')`
    ),
    new FontFace(
      "INTS Glitch",
      `url(${staticFile("im-not-that-strong/fonts/ToroNoGlitchMinchoH3.otf")}) format('opentype')`
    ),
  ];
  const loaded = await Promise.all(faces.map((f) => f.load()));
  loaded.forEach((f) => document.fonts.add(f));
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOut = (u: number) => {
  const c = clamp01(u);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

type CameraAngle =
  | "front"
  | "left"
  | "right"
  | "rear"
  | "rearWhiteGrad"
  | "shield1"
  | "shield2"
  | "shield3"
  | "fang";

interface SceneSlot {
  angle: CameraAngle;
  start: number;
  end: number;
  /** このシーンに入るときのフェード時間（秒） */
  fadeIn: number;
  /** このシーンから抜けるときのフェード時間（秒） */
  fadeOut: number;
  /** もやもやと霧のように消える演出を使うか */
  mistOut?: boolean;
  /** 独自のズーム範囲（例：イントロ後ろ姿のゆーっくりクローズアップ） */
  scaleStart: number;
  scaleEnd: number;
  yStart: number;
  yEnd: number;
  /** Verseの横顔イラストで羽根をゆっくり動かす演出 */
  verseWingMotion?: boolean;
}

const SCENE_SLOTS: SceneSlot[] = [
  // イントロ：後ろ姿をゆーっくりクローズアップしてからフェードアウトしつつVerse 1へ
  {
    angle: "rear",
    start: 0.0,
    end: 15.6,
    fadeIn: 0.0,
    fadeOut: 2.0,
    mistOut: true,
    scaleStart: 0.94,
    scaleEnd: 1.24,
    yStart: 0,
    yEnd: 95,
  },
  // Verse 1〜Pre-Chorus 1前半：左向き横顔（サビ直前まで羽根をゆっくり動かす）→ 霧のように消えてshield1へ
  {
    angle: "left",
    start: 14.0,
    end: 33.0,
    fadeIn: 1.8,
    fadeOut: 1.4,
    mistOut: true,
    scaleStart: 1.0,
    scaleEnd: 1.15,
    yStart: 15,
    yEnd: 62,
    verseWingMotion: true,
  },
  // 1番サビ直前：「平気なふりが やめられない」〜「I'm not that」まで暗く溜め、STRONG(36.65s)で降臨！
  {
    angle: "shield1",
    start: 31.8,
    end: 36.75,
    fadeIn: 1.2,
    fadeOut: 0.16,
    scaleStart: 1.04,
    scaleEnd: 1.18,
    yStart: 24,
    yEnd: 60,
  },
  // Chorus 1：STRONG(36.65s)ジャストで正面28レイヤー降臨！
  {
    angle: "front",
    start: 36.62,
    end: 63.8,
    fadeIn: 0.14,
    fadeOut: 1.6,
    mistOut: true,
    scaleStart: 1.06,
    scaleEnd: 1.2,
    yStart: 22,
    yEnd: 70,
  },
  // 間奏：霧の中から後ろ姿へ → ゆっくりフェードしてVerse 2へ
  {
    angle: "rear",
    start: 62.4,
    end: 70.6,
    fadeIn: 1.5,
    fadeOut: 1.6,
    mistOut: true,
    scaleStart: 1.0,
    scaleEnd: 1.14,
    yStart: 10,
    yEnd: 52,
  },
  // Verse 2〜Pre-Chorus 2前半：右向き横顔（サビ直前まで羽根をゆっくり動かす）→ 霧のように消えてshield2へ
  {
    angle: "right",
    start: 69.2,
    end: 87.0,
    fadeIn: 1.6,
    fadeOut: 1.4,
    mistOut: true,
    scaleStart: 1.02,
    scaleEnd: 1.16,
    yStart: 20,
    yEnd: 65,
    verseWingMotion: true,
  },
  // 2番サビ直前：「君の前だと 言えなくなる」〜「I'm not that」まで暗く溜め、STRONG(90.53s)で降臨！
  {
    angle: "shield2",
    start: 85.8,
    end: 90.63,
    fadeIn: 1.2,
    fadeOut: 0.16,
    scaleStart: 1.04,
    scaleEnd: 1.19,
    yStart: 26,
    yEnd: 64,
  },
  // Chorus 2：STRONG(90.53s)ジャストで降臨！
  {
    angle: "front",
    start: 90.5,
    end: 119.6,
    fadeIn: 0.14,
    fadeOut: 1.8,
    mistOut: true,
    scaleStart: 1.06,
    scaleEnd: 1.22,
    yStart: 20,
    yEnd: 76,
  },
  // Bridge：後ろ向きのままグラデーションで黒から純白へ変わっていく！ → 暗幕へ落ちる
  {
    angle: "rearWhiteGrad",
    start: 118.2,
    end: 132.45,
    fadeIn: 1.6,
    fadeOut: 0.85,
    scaleStart: 1.0,
    scaleEnd: 1.2,
    yStart: 18,
    yEnd: 82,
  },
  // Break（暗幕直後）：元絵の正面女神の顔を右寄りにエグく大拡大してどんどん迫る → STRONG(135.80s)で一気に全身の白い神へ！
  {
    angle: "fang",
    start: 133.25,
    end: 135.84,
    fadeIn: 0.22,
    fadeOut: 0.08,
    scaleStart: 1.0,
    scaleEnd: 1.0,
    yStart: 0,
    yEnd: 0,
  },
  // Last Chorus：STRONG(135.80s)ジャストで白い神（純白の翼＆ドレス＆白い肌＆マットな白い目）が降臨！
  {
    angle: "front",
    start: 135.78,
    end: 167.2,
    fadeIn: 0.14,
    fadeOut: 2.2,
    mistOut: true,
    scaleStart: 1.02,
    scaleEnd: 1.18,
    yStart: 12,
    yEnd: 56,
  },
  // アウトロ後半：霧のように後ろ姿へ溶けて余韻
  {
    angle: "rear",
    start: 165.2,
    end: 172.0,
    fadeIn: 2.0,
    fadeOut: 0.0,
    scaleStart: 1.08,
    scaleEnd: 0.98,
    yStart: 24,
    yEnd: 0,
  },
];

/** 羽根の開閉カーブ：STRONG降臨の瞬間からすでに大きく広がった状態でスタートし、ゆったり呼吸する */
function getWingOpenAt(t: number): number {
  const keys: Array<[number, number]> = [
    [0.0, 0.15],
    [36.55, 0.15],
    [36.65, 0.94],
    [37.8, 1.0],
    [63.5, 1.0],
    [64.2, 0.15],
    [90.42, 0.15],
    [90.53, 0.94],
    [91.7, 1.0],
    [119.2, 1.0],
    [120.0, 0.1],
    [135.7, 0.1],
    [135.8, 0.96],
    [137.0, 1.0],
    [164.5, 1.0],
    [167.0, 0.25],
    [172.0, 0.25],
  ];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const u = (t - t0) / Math.max(0.001, t1 - t0);
      return v0 + (v1 - v0) * easeInOut(u);
    }
  }
  return keys[keys.length - 1][1];
}

/** サビの明るいグレー光カーブ（STRONGの瞬間から明るく持ち上げる） */
function getBrightBgAt(t: number): number {
  const keys: Array<[number, number]> = [
    [0.0, 0.0],
    [36.58, 0.0],
    [36.95, 1.0],
    [62.5, 1.0],
    [63.8, 0.0],
    [90.46, 0.0],
    [90.85, 1.0],
    [118.5, 1.0],
    [119.8, 0.0],
    [135.73, 0.0],
    [136.1, 1.0],
    [164.5, 1.0],
    [168.0, 0.2],
    [172.0, 0.0],
  ];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const u = (t - t0) / Math.max(0.001, t1 - t0);
      return v0 + (v1 - v0) * easeInOut(u);
    }
  }
  return 0;
}

/**
 * 「I'm not that」ピックアップ暗幕 ＋ Break 後ろ姿黒→白後の完全暗幕（132.0s〜133.4s）！
 */
function getPreDropDarkAt(t: number): number {
  // Break の完全暗幕（後ろ姿が白に染まりきった直後に暗転 → 牙クローズアップが浮かぶ）
  if (t >= 131.9 && t < 133.75) {
    return interpolate(t, [131.9, 132.45, 133.15, 133.75], [0, 0.96, 0.96, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  const ranges: Array<[number, number]> = [
    [35.35, 36.65], // Chorus 1: I'm not that -> STRONG(36.65s)
    [89.25, 90.53], // Chorus 2: I'm not that -> STRONG(90.53s)
  ];
  for (const [s, e] of ranges) {
    if (t >= s && t < e) {
      const fadeIn = easeInOut((t - s) / 0.25);
      return fadeIn * 0.84;
    }
    if (t >= e && t < e + 0.14) {
      return (1 - easeInOut((t - e) / 0.14)) * 0.84;
    }
  }
  return 0;
}

/** ラスサビでSTRONGの瞬間に白い神へ覚醒するカーブ */
function getWhiteModeAt(t: number): number {
  if (t < 135.78) return 0;
  if (t < 136.05) return easeInOut((t - 135.78) / 0.27);
  return 1;
}

/** サビで白く開く目カーブ */
function getWhiteEyesAt(t: number): number {
  const inChorus =
    (t >= 36.62 && t < 63.8) ||
    (t >= 90.5 && t < 119.6) ||
    (t >= 135.78 && t < 167.2);
  if (!inChorus) return 0;
  const starts = [36.62, 90.5, 135.78];
  for (const s of starts) {
    if (t >= s && t < s + 0.28) {
      return easeInOut((t - s) / 0.22);
    }
  }
  return 1;
}

/** 閉じ目カーブ（サビ中はマットな白目で開眼＋自然なまばたきのみ） */
function getEyesClosedAt(t: number): number {
  const blinkCycle = t % 5.4;
  return blinkCycle > 5.24 ? Math.sin(((blinkCycle - 5.24) / 0.16) * Math.PI) : 0;
}

function getSmoothRms(frame: number): number {
  const half = 7;
  let sum = 0;
  let cnt = 0;
  for (let f = frame - half; f <= frame + half; f++) {
    const i = Math.min(audioData.totalFrames - 1, Math.max(0, f));
    sum += (audioData.rms[i] ?? 0) / 100;
    cnt++;
  }
  return cnt > 0 ? sum / cnt : 0;
}

const ANGLE_FILES: Record<Exclude<CameraAngle, "front" | "rearWhiteGrad" | "fang">, string> = {
  left: "im-not-that-strong/angles/angle_left.jpg",
  right: "im-not-that-strong/angles/angle_right.jpg",
  rear: "im-not-that-strong/angles/angle_rear.jpg",
  shield1: "im-not-that-strong/angles/shield_1.jpg",
  shield2: "im-not-that-strong/angles/shield_2.jpg",
  shield3: "im-not-that-strong/angles/shield_3.jpg",
};

/**
 * Bridge 専用：後ろ姿（黒）が下から上へグラデーションで純白へ変わっていくカット！
 */
const RearWhiteGradientCut: React.FC<{ t: number }> = ({ t }) => {
  const horizMask =
    "linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)";
  const vertMask =
    "linear-gradient(180deg, transparent 0%, black 8%, black 92%, transparent 100%)";
  // 121.5s 〜 131.5s にかけて下から上へ純白がグラデーション侵食していく
  const p = easeInOut((t - 121.5) / 10.0);
  const stopLow = -30 + p * 135; // -30% -> 105%
  const stopHigh = stopLow + 32;
  const gradMask = `linear-gradient(0deg, black ${stopLow.toFixed(1)}%, transparent ${stopHigh.toFixed(1)}%)`;

  return (
    <div
      style={{
        height: "104%",
        aspectRatio: "853 / 1280",
        WebkitMaskImage: vertMask,
        maskImage: vertMask,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          WebkitMaskImage: horizMask,
          maskImage: horizMask,
        }}
      >
        <Img
          src={staticFile("im-not-that-strong/angles/angle_rear.jpg")}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            filter: "brightness(0.92)",
          }}
        />
        {p > 0.005 && (
          <Img
            src={staticFile("im-not-that-strong/angles/angle_rear_white.jpg")}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              WebkitMaskImage: gradMask,
              maskImage: gradMask,
            }}
          />
        )}
      </div>
    </div>
  );
};

/** Break 専用：元絵の女神そのものの顔を画面右寄りいっぱいに大拡大し、どんどん迫るカット（2048px高解像度＋自然白目） */
const FaceExtremeZoomCut: React.FC<{ t: number; rigPose: RigPose }> = ({ t, rigPose }) => {
  const local = clamp01((t - 133.25) / 2.55);
  // 2048px素材の鮮明さを保ちつつ、画面右寄りいっぱいに顔を迫らせる（3.2倍 -> 4.6倍）
  const zoom = 3.2 + easeInOut(local) * 1.4;
  const rightShift = 220 + local * 38;
  const microX = Math.sin(t * 26) * (0.8 + local * 1.4);
  const microY = Math.cos(t * 29) * (0.7 + local * 1.2);
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `translate(${(rightShift + microX).toFixed(1)}px, ${microY.toFixed(
          1
        )}px) scale(${zoom.toFixed(3)})`,
        transformOrigin: "50% 50%",
      }}
    >
      {/* リグ内の顔中心(y=22.4%)を画面中央(50%)へ持ち上げる(+309px) */}
      <div style={{ transform: "translateY(309px)" }}>
        <GoddessRig
          pose={{
            ...rigPose,
            wingOpen: 0.95,
            wingShield: 0,
            eyesClosed: 0,
            whiteEyes: 1,
            whiteMode: 1,
            rimGlow: 0.45,
            hd: true,
          }}
        />
      </div>
    </div>
  );
};

/**
 * Verse の横顔イラスト用：中央の顔・体は安定させたまま、周囲の翼エリアがゆっくり呼吸して動く演出。
 * 上下左右すべてにソフトマスクをかけて矩形の境界線を完全に消す。
 */
const AngleCut: React.FC<{
  angle: Exclude<CameraAngle, "front" | "rearWhiteGrad" | "fang">;
  t: number;
  verseWingMotion?: boolean;
}> = ({ angle, t, verseWingMotion }) => {
  const src = staticFile(ANGLE_FILES[angle]);
  const horizMask =
    "linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)";
  const vertMask =
    "linear-gradient(180deg, transparent 0%, black 8%, black 92%, transparent 100%)";

  if (!verseWingMotion) {
    return (
      <div
        style={{
          height: "104%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          WebkitMaskImage: vertMask,
          maskImage: vertMask,
        }}
      >
        <Img
          src={src}
          style={{
            height: "100%",
            width: "auto",
            objectFit: "contain",
            filter: "brightness(0.92)",
            WebkitMaskImage: horizMask,
            maskImage: horizMask,
          }}
        />
      </div>
    );
  }

  // Verseの羽根をゆっくり動かす：二重ブレが出ない上品な振幅に調整
  const wingWave = Math.sin(t * 1.15);
  const wingRot = wingWave * 1.25;
  const wingScaleX = 1.0 + wingWave * 0.018;
  const wingScaleY = 1.0 + Math.cos(t * 1.15) * 0.009;
  const bodyCenterMask =
    "radial-gradient(ellipse 26% 64% at 48% 52%, black 52%, transparent 86%)";

  return (
    <div
      style={{
        position: "relative",
        height: "104%",
        aspectRatio: angle === "right" ? "1 / 1" : "853 / 1280",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        WebkitMaskImage: vertMask,
        maskImage: vertMask,
      }}
    >
      {/* 翼がゆっくり動くレイヤー */}
      <Img
        src={src}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          filter: "brightness(0.90)",
          transformOrigin: "48% 36%",
          transform: `rotate(${wingRot.toFixed(2)}deg) scale(${wingScaleX.toFixed(
            4
          )}, ${wingScaleY.toFixed(4)})`,
          WebkitMaskImage: horizMask,
          maskImage: horizMask,
        }}
      />
      {/* 中央の顔・体はブレずに安定させるソフトマスクレイヤー */}
      <Img
        src={src}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          filter: "brightness(0.90)",
          WebkitMaskImage: bodyCenterMask,
          maskImage: bodyCenterMask,
        }}
      />
    </div>
  );
};

/** カッコいいグリッチ付きリリック表示 */
const GlitchLyric: React.FC<{
  line: LyricLine;
  t: number;
  frame: number;
  brightBg: number;
  /** 切替グリッチ中の追加の揺れ 0..1 */
  extraGlitch?: number;
}> = ({ line, t, frame, brightBg, extraGlitch = 0 }) => {
  const dur = Math.max(0.4, line.end - line.start);
  const local = t - line.start;
  const fadeIn = Math.min(0.18, dur * 0.22);
  const fadeOut = Math.min(0.24, dur * 0.24);
  const opacity = interpolate(local, [0, fadeIn, dur - fadeOut, dur], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (opacity <= 0.01) return null;

  const entryGlitch = local < 0.24 ? 1 - local / 0.24 : 0;
  const beatGlitch = frame % 19 === 0 || frame % 29 === 0 ? 0.45 : 0;
  const g = Math.max(entryGlitch, beatGlitch, extraGlitch);

  const h1 = Math.sin(frame * 47.3) * 43758.5453;
  const r1 = (h1 - Math.floor(h1)) * 2 - 1;
  const h2 = Math.sin(frame * 83.1) * 43758.5453;
  const r2 = (h2 - Math.floor(h2)) * 2 - 1;

  const jitterX = g * r1 * 12;
  const split = 2.4 + g * 7.5;

  const isHook = line.emphasis === "hook";
  const isBig = line.emphasis === "big";
  const fontSize = isHook ? (line.isEnglish ? 70 : 60) : isBig ? 50 : 42;
  const fontFamily = line.isEnglish ? FONT_EN : FONT_GLITCH;

  const baseTextStyle: React.CSSProperties = {
    fontFamily,
    fontSize,
    fontWeight: 600,
    letterSpacing: line.isEnglish ? "0.12em" : "0.13em",
    textAlign: "center",
    whiteSpace: "nowrap",
    lineHeight: 1.25,
  };

  const mainShadow =
    brightBg > 0.3
      ? "0 3px 18px rgba(6,6,12,0.98), 0 0 28px rgba(6,6,12,0.92), 0 0 6px rgba(6,6,12,0.95)"
      : "0 3px 20px rgba(0,0,0,0.95), 0 0 18px rgba(255,40,140,0.35)";

  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        bottom: isHook ? 82 : 70,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity,
        transform: `translateX(${jitterX.toFixed(1)}px)`,
        pointerEvents: "none",
      }}
    >
      <div style={{ position: "relative", display: "inline-block" }}>
        <div
          style={{
            ...baseTextStyle,
            position: "absolute",
            inset: 0,
            color: "#52e8ff",
            opacity: 0.55 + g * 0.35,
            transform: `translate(${(-split).toFixed(1)}px, ${(r2 * g * 2.5).toFixed(1)}px)`,
            clipPath: g > 0.25 ? "inset(0 0 42% 0)" : undefined,
          }}
        >
          {line.text}
        </div>

        <div
          style={{
            ...baseTextStyle,
            position: "absolute",
            inset: 0,
            color: "#ff2e93",
            opacity: 0.6 + g * 0.35,
            transform: `translate(${split.toFixed(1)}px, ${(-r2 * g * 2.5).toFixed(1)}px)`,
            clipPath: g > 0.25 ? "inset(48% 0 0 0)" : undefined,
          }}
        >
          {line.text}
        </div>

        <div
          style={{
            ...baseTextStyle,
            position: "relative",
            color: "#ffffff",
            textShadow: mainShadow,
          }}
        >
          {line.text}
        </div>
      </div>

      {(isHook || g > 0.35) && (
        <div
          style={{
            marginTop: 8,
            width: isHook ? 190 : 120,
            height: 2,
            background: "linear-gradient(90deg, transparent, #52e8ff, #ffffff, #ff2e93, transparent)",
            opacity: isHook ? 0.9 : 0.6,
            transform: `translateX(${(r1 * g * 18).toFixed(1)}px)`,
          }}
        />
      )}
    </div>
  );
};


/**
 * 時刻 t のシーン（背景＋イラスト＋霧＋前景エフェクト＋暗幕）。
 * 時刻だけで決まるので、グリッチの帯に「前の絵」「次の絵」を描くときにも使う。
 */
const SceneVisual: React.FC<{ t: number }> = ({ t }) => {
  const frame = Math.round(t * 30);
  const smoothRms = getSmoothRms(frame);
  const { section } = getSectionAt(t);
  const impact = getImpactPulse(t);

  const wingOpen = getWingOpenAt(t);
  const brightBg = getBrightBgAt(t);
  const preDropDark = getPreDropDarkAt(t);
  const whiteMode = getWhiteModeAt(t);
  const whiteEyes = getWhiteEyesAt(t);
  const eyesClosed = getEyesClosedAt(t);

  const camDriftX = Math.sin(t * 0.28) * 10;
  const camDriftY = Math.cos(t * 0.24) * 5;

  const rigSize = 1120;
  const pose: RigPose = {
    size: rigSize,
    t,
    wingOpen,
    wingShield: 0,
    wind: 0.25 + wingOpen * 0.75,
    eyesClosed,
    whiteEyes,
    whiteMode,
    rimGlow: clamp01(brightBg * 0.75 + impact * 0.3),
  };

  // 現在アクティブなシーンと霧ディゾルブ強度を計算
  let mistIntensity = 0;
  const renderedSlots = SCENE_SLOTS.map((slot, idx) => {
    if (t < slot.start || t > slot.end) return null;
    const dur = Math.max(0.01, slot.end - slot.start);
    const local = t - slot.start;
    const progress = clamp01(local / dur);

    const inAlpha = slot.fadeIn > 0 ? easeInOut(local / slot.fadeIn) : 1;
    const outAlpha = slot.fadeOut > 0 ? easeInOut((slot.end - t) / slot.fadeOut) : 1;
    const alpha = Math.min(inAlpha, outAlpha);
    if (alpha <= 0.005) return null;

    // もやもやと霧のように消えるボケ＆霧強度
    let blurPx = 0;
    if (slot.mistOut && slot.fadeOut > 0 && t > slot.end - slot.fadeOut) {
      const outProgress = 1 - outAlpha; // 0 -> 1
      blurPx = outProgress * 14;
      const peakMist = Math.sin(outProgress * Math.PI);
      if (peakMist > mistIntensity) mistIntensity = peakMist;
    }
    if (slot.fadeIn >= 1.2 && local < slot.fadeIn) {
      const inRemain = 1 - inAlpha;
      blurPx = Math.max(blurPx, inRemain * 9);
    }

    const scale =
      interpolate(progress, [0, 1], [slot.scaleStart, slot.scaleEnd]) +
      (slot.angle === "front" ? impact * 0.04 : 0);
    const y = interpolate(progress, [0, 1], [slot.yStart, slot.yEnd]);

    return (
      <AbsoluteFill
        key={`${slot.angle}-${idx}`}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: alpha,
          transform: `translate(${camDriftX.toFixed(1)}px, ${(y + camDriftY).toFixed(
            1
          )}px) scale(${scale.toFixed(4)})`,
          transformOrigin: slot.angle === "front" ? "50% 42%" : "50% 38%",
          filter: blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
        }}
      >
        {slot.angle === "front" ? (
          <GoddessRig pose={pose} />
        ) : slot.angle === "rearWhiteGrad" ? (
          <RearWhiteGradientCut t={t} />
        ) : slot.angle === "fang" ? (
          <FaceExtremeZoomCut t={t} rigPose={pose} />
        ) : (
          <AngleCut
            angle={slot.angle}
            t={t}
            verseWingMotion={slot.verseWingMotion}
          />
        )}
      </AbsoluteFill>
    );
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#1d1f24" }}>
      {/* 01: お気に入りのザラザラしたグレー背景（全編を通してグレーのまま維持） */}
      <AbsoluteFill
        style={{
          transform: `translate(${(camDriftX * 0.3).toFixed(1)}px, ${(camDriftY * 0.3).toFixed(
            1
          )}px) scale(1.06)`,
        }}
      >
        <Img
          src={staticFile("im-not-that-strong/layers/01_background.jpeg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: `brightness(${(0.84 + brightBg * 0.24 + (section.id === "lastChorus" ? 0.08 : 0)).toFixed(
              2
            )}) contrast(1.08)`,
          }}
        />
      </AbsoluteFill>

      {/* 動く背景：グレーのままのザラザラ空間＋モノトーン光柱・幾何学ハロー・白い羽根 */}
      <DynamicBackdrop t={t} smoothRms={smoothRms} brightBg={brightBg} impact={impact} />

      {/* メイン被写体（ゆっくりクローズアップ＆フェード／霧ディゾルブでシームレスに遷移） */}
      {renderedSlots}

      {/* もやもやと霧のように立ち込めて晴れるトランジション層 */}
      <MistTransition t={t} mist={mistIntensity * 0.85} />

      {/* 前景エフェクト（白い羽根・サビ閃光・ビネット） */}
      <StageEffects t={t} brightBg={brightBg} impact={impact} />

      {/* 「I'm not that」ピックアップ暗幕（歌詞の下に敷くので、暗闇に歌詞だけ浮かび→STRONGで降臨！） */}
      {preDropDark > 0.01 && (
        <AbsoluteFill
          style={{
            backgroundColor: "#06070b",
            opacity: preDropDark,
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
};

const renderScene = (t: number) => <SceneVisual t={t} />;

export const ImNotThatStrong: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const [fontHandle] = useState(() => delayRender("im-not-that-strong-fonts"));
  useEffect(() => {
    loadFonts()
      .catch(() => {})
      .finally(() => continueRender(fontHandle));
  }, [fontHandle]);

  const brightBg = getBrightBgAt(t);
  const glitch = getGlitchAt(t);
  const glitchAmt = glitch?.amt ?? 0;

  const activeLyric = LYRICS.find((l) => t >= l.start && t <= l.end);
  // オープニング・エンディングのフェード
  const introFade = interpolate(t, [0, 1.4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const outroFade = interpolate(t, [169.8, 171.5], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const masterOpacity = introFade * outroFade;

  const titleOpacity =
    t >= 2.0 && t <= 11.4
      ? interpolate(t, [2.0, 3.2, 9.8, 11.4], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const endCardOpacity =
    t >= 165.0
      ? interpolate(t, [165.0, 166.4, 169.8, 171.2], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#1d1f24", overflow: "hidden" }}>
      <Audio src={staticFile("im-not-that-strong/audio.mp3")} />

      <AbsoluteFill style={{ opacity: masterOpacity }}>
        {/* 背景＋イラスト（切替の瞬間はグリッチで前後の絵が入り乱れる） */}
        <GlitchScene t={t} frame={frame} render={renderScene} />

        {/* 下部グラデーション */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 240,
            background:
              "linear-gradient(180deg, rgba(10,11,16,0) 0%, rgba(10,11,16,0.72) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* イントロタイトル */}
        {titleOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 128,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              opacity: titleOpacity,
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                fontFamily: FONT_EN,
                fontSize: 82,
                fontWeight: 600,
                letterSpacing: "0.14em",
                color: "#f6f7fb",
                textShadow:
                  "-2px 0 rgba(82,232,255,0.6), 2px 0 rgba(255,46,147,0.65), 0 4px 28px rgba(0,0,0,0.9)",
              }}
            >
              I&apos;m not that strong
            </div>
            <div
              style={{
                marginTop: 10,
                width: 110,
                height: 2,
                background: "linear-gradient(90deg, transparent, #52e8ff, #ff2e93, transparent)",
              }}
            />
            <div
              style={{
                marginTop: 12,
                fontFamily: FONT_GLITCH,
                fontSize: 24,
                letterSpacing: "0.42em",
                color: "rgba(240,242,250,0.88)",
                textShadow: "0 2px 12px rgba(0,0,0,0.9)",
              }}
            >
              六ツ扉
            </div>
          </div>
        )}

        {/* グリッチ歌詞 */}
        {activeLyric && (
          <GlitchLyric
            line={activeLyric}
            t={t}
            frame={frame}
            brightBg={brightBg}
            extraGlitch={glitchAmt * 0.9}
          />
        )}

        {/* エンドカード */}
        {endCardOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 120,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              opacity: endCardOpacity,
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                fontFamily: FONT_EN,
                fontSize: 64,
                letterSpacing: "0.16em",
                color: "#f6f7fb",
                textShadow:
                  "-2px 0 rgba(82,232,255,0.55), 2px 0 rgba(255,46,147,0.6), 0 4px 24px rgba(0,0,0,0.9)",
              }}
            >
              I&apos;m not that strong
            </div>
            <div
              style={{
                marginTop: 10,
                fontFamily: FONT_GLITCH,
                fontSize: 22,
                letterSpacing: "0.45em",
                color: "rgba(240,242,250,0.82)",
              }}
            >
              六ツ扉
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

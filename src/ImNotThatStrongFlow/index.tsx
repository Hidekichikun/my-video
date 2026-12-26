import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile } from "remotion";
import {
  IM_NOT_THAT_STRONG_DURATION,
  ImNotThatStrong,
  getBrightBgAt,
  getEyesClosedAt,
  getPreDropDarkAt,
  getWhiteEyesAt,
  getWhiteModeAt,
} from "../ImNotThatStrong";
import { DynamicBackdrop, MistTransition, StageEffects } from "../ImNotThatStrong/StageEffects";
import { getImpactPulse, getSectionAt } from "../ImNotThatStrong/timeline";
import { Angle, AngleName, Goddess, TEXTURES } from "./Figure";
import { H, loadTextures } from "./gl";
import { clamp01, fallAt, lightAt, rmsAt, smooth, softImpact, spline } from "./motion";

/**
 * I'm not that strong の「なめらか版」（60fps）。
 * 音ハメ・歌詞・グリッチ・ブレイクは元の版（src/ImNotThatStrong）をそのまま使い、絵とカメラの動きだけを作り直している。
 */
export const IM_NOT_THAT_STRONG_FLOW_DURATION = IM_NOT_THAT_STRONG_DURATION * 2;

interface Shot {
  view: AngleName | "front" | "rearToWhite";
  start: number;
  end: number;
  fadeIn: number;
  fadeOut: number;
  mist?: boolean;
  /** カメラの道筋 [秒, 倍率, 横px, 縦px] */
  path: number[][];
}

const SHOTS: Shot[] = [
  { view: "rear", start: 0, end: 15.6, fadeIn: 0, fadeOut: 2.0, mist: true, path: [[-4, 0.92, 0, -4], [6, 1.02, 0, 30], [19, 1.27, 0, 105]] },
  { view: "left", start: 14.0, end: 33.0, fadeIn: 1.8, fadeOut: 1.4, mist: true, path: [[11, 0.97, -26, 10], [23, 1.07, 0, 38], [36, 1.2, 22, 74]] },
  { view: "shield1", start: 31.8, end: 36.75, fadeIn: 1.2, fadeOut: 0.16, path: [[30, 1.0, 0, 16], [38, 1.24, 0, 74]] },
  {
    view: "front", start: 36.62, end: 63.8, fadeIn: 0.14, fadeOut: 1.6, mist: true,
    path: [[36.62, 1.2, 0, 44], [38.6, 1.05, 0, 22], [46.5, 1.15, -18, 44], [50.6, 1.09, 0, 32], [56.5, 1.36, 14, 92], [60, 1.3, 8, 80], [65, 1.08, 0, 40]],
  },
  { view: "rear", start: 62.4, end: 70.6, fadeIn: 1.5, fadeOut: 1.6, mist: true, path: [[60, 0.96, 0, 2], [73, 1.18, 0, 62]] },
  { view: "right", start: 69.2, end: 87.0, fadeIn: 1.6, fadeOut: 1.4, mist: true, path: [[66, 0.99, 26, 14], [78, 1.09, 0, 42], [90, 1.21, -22, 76]] },
  { view: "shield2", start: 85.8, end: 90.63, fadeIn: 1.2, fadeOut: 0.16, path: [[84, 1.0, 0, 18], [92, 1.25, 0, 78]] },
  {
    view: "front", start: 90.5, end: 119.6, fadeIn: 0.14, fadeOut: 1.8, mist: true,
    path: [[90.5, 1.2, 0, 44], [92.6, 1.05, 0, 20], [100.5, 1.17, 20, 48], [104.5, 1.09, 0, 32], [110.5, 1.37, -16, 94], [114, 1.31, -8, 82], [121, 1.06, 0, 36]],
  },
  { view: "rearToWhite", start: 118.2, end: 132.45, fadeIn: 1.6, fadeOut: 0.85, path: [[115, 0.96, 0, 8], [126, 1.1, 0, 50], [135, 1.24, 0, 94]] },
  {
    view: "front", start: 135.78, end: 167.2, fadeIn: 0.14, fadeOut: 2.2, mist: true,
    path: [[135.78, 1.2, 0, 40], [138.4, 1.02, 0, 12], [146, 1.18, 0, 52], [149.8, 1.06, 0, 26], [157.5, 1.33, 0, 86], [161.4, 1.27, 0, 74], [168.5, 1.0, 0, 10]],
  },
  { view: "rear", start: 165.2, end: 172.0, fadeIn: 2.0, fadeOut: 0, path: [[163, 1.12, 0, 34], [175, 0.95, 0, -6]] },
];

/** 左上から差す淡い光の筋 */
const LightBeam: React.FC<{ t: number; amount: number; front?: boolean }> = ({ t, amount, front }) => {
  if (amount < 0.004) return null;
  const sway = Math.sin(t * 0.4) * 1.5;
  const k = front ? 0.32 : 0.8;
  const beam = (deg: number, width: number, a: number) => (
    <div
      style={{
        position: "absolute", left: -260, top: -420, width: 2600, height: width, marginTop: -width / 2,
        transformOrigin: "0% 50%", transform: `rotate(${(deg + sway).toFixed(3)}deg)`,
        background: `linear-gradient(90deg, rgba(250,246,236,${a}) 0%, rgba(240,240,240,${a * 0.45}) 50%, rgba(240,240,240,0) 95%)`,
        filter: `blur(${width * 0.16}px)`,
      }}
    />
  );
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: amount * k, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 95% at 0% 0%, rgba(250,246,236,0.55) 0%, rgba(230,230,232,0.18) 45%, rgba(0,0,0,0) 75%)" }} />
      {beam(33, 300, 0.5)}
      {beam(44, 190, 0.42)}
      {beam(53, 110, 0.32)}
    </AbsoluteFill>
  );
};

/** 間奏だけ、手前を大きな羽根が一枚ゆっくり横切る（奥の羽根との速さの差で奥行きを出す） */
const BigFeather: React.FC<{ t: number }> = ({ t }) => {
  const p = (t - 63.6) / 6;
  if (p <= 0 || p >= 1) return null;
  const x = 2150 - p * 2500 + Math.sin(p * 7) * 90;
  const y = -120 + p * 1150 + Math.cos(p * 7) * 70;
  return (
    <Img
      src={staticFile("im-not-that-strong/flow/feather.png")}
      style={{
        position: "absolute", left: 0, top: 0, height: 760,
        transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) rotate(${(58 + Math.sin(p * 7 + 0.6) * 34).toFixed(3)}deg)`,
        filter: "blur(5px) brightness(0.75)", opacity: 0.94,
      }}
    />
  );
};

const FlowScene: React.FC<{ t: number }> = ({ t }) => {
  const impact = getImpactPulse(t);
  const push = softImpact(t);
  const brightBg = getBrightBgAt(t);
  const dark = getPreDropDarkAt(t);
  const light = lightAt(t);
  const last = getSectionAt(t).section.id === "lastChorus";
  const driftX = Math.sin(t * 0.28) * 10;
  const driftY = Math.cos(t * 0.24) * 5;

  let mist = 0;
  const layers = SHOTS.map((shot, i) => {
    if (t < shot.start || t > shot.end) return null;
    const inP = shot.fadeIn > 0 ? smooth((t - shot.start) / shot.fadeIn) : 1;
    const outP = shot.fadeOut > 0 ? smooth((shot.end - t) / shot.fadeOut) : 1;
    const alpha = Math.min(inP, outP);
    if (alpha <= 0.003) return null;
    if (shot.mist) mist = Math.max(mist, Math.sin((1 - outP) * Math.PI));
    const blur = Math.max(shot.mist ? (1 - outP) * 12 : 0, shot.fadeIn >= 1.2 ? (1 - inP) * 9 : 0);

    const [scale, x, y] = spline(shot.path, t);
    const front = shot.view === "front";
    const cam = {
      x: x + driftX,
      y: y + driftY,
      scale: scale + (front ? push * 0.045 : 0),
      originY: H * (front ? 0.42 : 0.38),
    };
    return (
      <AbsoluteFill key={i} style={{ opacity: alpha, filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined }}>
        {shot.view === "front" ? (
          <Goddess
            t={t}
            cam={cam}
            whiteMode={getWhiteModeAt(t)}
            whiteEyes={getWhiteEyesAt(t)}
            eyesClosed={getEyesClosedAt(t)}
            rimGlow={clamp01(brightBg * 0.75 + push * 0.3)}
            gust={push}
            light={light}
          />
        ) : shot.view === "rearToWhite" ? (
          <Angle name="rear" t={t} cam={cam} whiteWipe={smooth((t - 121.5) / 10)} />
        ) : (
          <Angle name={shot.view} t={t} cam={cam} />
        )}
      </AbsoluteFill>
    );
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#1d1f24" }}>
      <AbsoluteFill style={{ transform: `translate(${(driftX * 0.3).toFixed(2)}px, ${(driftY * 0.3).toFixed(2)}px) scale(1.06)` }}>
        <Img
          src={staticFile("im-not-that-strong/layers/01_background.jpeg")}
          style={{
            width: "100%", height: "100%", objectFit: "cover",
            filter: `brightness(${(0.84 + brightBg * 0.24 + (last ? 0.08 : 0)).toFixed(3)}) contrast(1.08)`,
          }}
        />
      </AbsoluteFill>
      <DynamicBackdrop t={t} smoothRms={rmsAt(t)} brightBg={brightBg} impact={push} fall={fallAt(t)} />
      <LightBeam t={t} amount={light} />
      {layers}
      <LightBeam t={t} amount={light} front />
      <MistTransition t={t} mist={mist * 0.85} />
      <BigFeather t={t} />
      <StageEffects t={t} brightBg={brightBg} impact={impact} />
      {dark > 0.01 && <AbsoluteFill style={{ backgroundColor: "#06070b", opacity: dark }} />}
    </AbsoluteFill>
  );
};

const renderFlow = (t: number) => <FlowScene t={t} />;

export const ImNotThatStrongFlow: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("ints-flow-textures", { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    // 失敗したら黙って進めず、レンダーを止める
    loadTextures(TEXTURES).then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return ready ? <ImNotThatStrong scene={renderFlow} /> : null;
};

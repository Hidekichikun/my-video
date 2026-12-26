// December Lights — フル尺MV 完全2Dアニメ統一版 v3（4:49.6 / 1920×1080 / 8,688f）
// 全編16:9劇場版アニメ絵（hd/*.jpg）× 白い息・キラキラ光条・二重露光・2D消灯・多層パララックス粉雪
import React from "react";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { BridgeIllumWave } from "./BridgeIllumWave";
import { DramaticLyricsWide, DramaticTitleCard } from "./DramaticLyrics";
import {
  BRIDGE_SLAM,
  DROPS,
  EYE_FRAMES,
  EYE_OPEN_SEC,
  FPS,
  FULL_H,
  FULL_W,
  KF_FACE,
  SHOTS,
  SONG_SEC,
  type BreathSpec,
  type Shot2D,
  beatPulse,
  bridgeBgDarkAt,
  bridgeDarkAt,
  bridgeGirlLevelAt,
  clamp01,
  easeOut,
  eyeBlurAt,
  eyeFrameAt,
  eyeWeightsAt,
  gradeAt,
  isChorus,
  lerp,
  lyricAt,
  mulberry32,
  sectionAt,
  shotIndexAt,
  smoothstep,
  snowClock,
  transDur,
} from "./fullData";

/* ------------------------------------------------------------------ */
/* フォント（public/fonts/ の既存フォントを明示読み込み）                 */
/* ------------------------------------------------------------------ */
export const JP_FONT = "'DLF Shippori', 'Yu Mincho', 'Noto Serif CJK JP', serif";
export const EN_FONT = "'DLF Cormorant Italic', 'DLF Shippori', Georgia, serif";
export const EN_UPRIGHT = "'DLF Cormorant', 'DLF Shippori', Georgia, serif";

let fontsRequested = false;
export const ensureDLFonts = () => {
  if (fontsRequested || typeof window === "undefined") return;
  fontsRequested = true;
  const handle = delayRender("December Lights full fonts");
  const faces = [
    new FontFace("DLF Shippori", `url(${staticFile("fonts/ShipporiMincho-SemiBold.ttf")})`),
    new FontFace("DLF Cormorant Italic", `url(${staticFile("fonts/CormorantGaramond-Italic-VF.ttf")})`),
    new FontFace("DLF Cormorant", `url(${staticFile("fonts/CormorantGaramond-VF.ttf")})`),
  ];
  Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))))
    .catch((e) => console.error("December Lights fonts", e))
    .finally(() => continueRender(handle));
};
ensureDLFonts();

/* ------------------------------------------------------------------ */
/* 2D キーフレーム                                                       */
/* ------------------------------------------------------------------ */
const IMG_W = 2560;
const IMG_H = 1440;
const kfSrc = (k: string) => staticFile(`december-lights/hd/${k}.jpg`);

// 涙の超クローズアップ（kf_bridge_cry_open）の瞳の位置（画像に対する比率）
const EYES: [number, number][] = [
  [0.35, 0.415],
  [0.662, 0.415],
];

const sineEase = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * u);

/** 口元から立ち上って冬の夜空に溶けるアニメーション白い息 */
const BreathSteam: React.FC<{ spec: BreathSpec; t: number; Wd: number; Hd: number }> = ({ spec, t, Wd, Hd }) => {
  const period = 3.6;
  const dir = spec.dir ?? 1;
  const sc = spec.scale ?? 1;
  const puffs = [0, 0.22, 0.44, 0.68];
  const baseX = spec.x * Wd;
  const baseY = spec.y * Hd;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {puffs.map((offset, idx) => {
        const cyc = ((t / period + offset) % 1 + 1) % 1;
        // 吐息フェーズ（前半0.65で広がりながら立ち上り、後半0.35は休止）
        if (cyc > 0.72) return null;
        const p = cyc / 0.72;
        const alpha = Math.sin(Math.PI * p) * (1 - p * 0.35) * 0.48;
        const dx = dir * (p * 0.065 + idx * 0.008 * p) * Wd;
        const dy = -(p * 0.045 + Math.sin(p * 3.1 + idx) * 0.006) * Hd;
        const size = (0.022 + p * 0.055) * Wd * sc;
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: baseX + dx - size / 2,
              top: baseY + dy - size / 2,
              width: size,
              height: size * 0.75,
              borderRadius: "50%",
              background: `radial-gradient(ellipse at 45% 50%, rgba(242,248,255,${alpha}) 0%, rgba(220,235,255,${alpha * 0.45}) 48%, transparent 74%)`,
              filter: `blur(${(6 + p * 12) * (Wd / 2560)}px)`,
              mixBlendMode: "screen",
            }}
          />
        );
      })}
    </div>
  );
};

/** 12月のイルミネーションと星空が実際に瞬くキラキラ光条（トゥインクル） */
const TWINKLE_PTS = (() => {
  const r = mulberry32(1224);
  return Array.from({ length: 28 }, () => ({
    x: 0.04 + r() * 0.92,
    y: 0.06 + r() * 0.78,
    size: 14 + r() * 26,
    speed: 1.6 + r() * 2.8,
    ph: r() * 6.28,
    warm: r() < 0.72,
  }));
})();

const TwinkleStars: React.FC<{ t: number; strength: number; W: number; H: number }> = ({ t, strength, W, H }) => {
  if (strength <= 0.02) return null;
  const k = W / FULL_W;
  const pulse = beatPulse(t);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {TWINKLE_PTS.map((pt, i) => {
        const wave = 0.5 + 0.5 * Math.sin(t * pt.speed + pt.ph);
        const spark = Math.pow(wave, 3.2);
        const a = strength * spark * (0.55 + pulse * 0.45);
        if (a < 0.04) return null;
        const s = pt.size * k * (0.7 + spark * 0.6);
        const col = pt.warm ? "255,232,168" : "195,225,255";
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: pt.x * W,
              top: pt.y * H,
              width: 0,
              height: 0,
              opacity: a,
            }}
          >
            {/* 中心の輝き */}
            <div
              style={{
                position: "absolute",
                left: -s * 0.32,
                top: -s * 0.32,
                width: s * 0.64,
                height: s * 0.64,
                borderRadius: "50%",
                background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(${col},0.55) 38%, transparent 72%)`,
              }}
            />
            {/* 横の光条 */}
            <div
              style={{
                position: "absolute",
                left: -s,
                top: -1 * k,
                width: s * 2,
                height: Math.max(1.5, 2 * k),
                background: `linear-gradient(90deg, transparent, rgba(${col},0.92), transparent)`,
              }}
            />
            {/* 縦の光条 */}
            <div
              style={{
                position: "absolute",
                left: -1 * k,
                top: -s * 0.72,
                width: Math.max(1.5, 2 * k),
                height: s * 1.44,
                background: `linear-gradient(180deg, transparent, rgba(${col},0.82), transparent)`,
              }}
            />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Keyframe: React.FC<{
  shot: Shot2D;
  t: number;
  opacity: number;
  W: number;
  H: number;
  vertical: boolean;
}> = ({ shot, t, opacity, W, H, vertical }) => {
  // Bridge 後半：顔拡大のあと女の子だけ残して暗く落とし、静寂ホールドへ（fullData の BRIDGE_* 参照）
  const girlLevel = shot.blink ? bridgeGirlLevelAt(t) : 1;
  const layerOpacity = opacity * girlLevel;
  if (layerOpacity <= 0.001) return null;
  const D = Math.max(0.01, shot.end - shot.start);
  const d = t - shot.start;
  const MD = shot.moveDur ?? D;
  const u = d / MD; // ディゾルブで少しはみ出しても動き続ける
  const uc = Math.max(-0.2, Math.min(1.2, u));
  // ごく滑らかなスローズーム／パン（入りと終わりをわずかに緩める）
  // moveDur 指定時は終点に着いたあと、速度を保ったまま指数的に減速してごくゆっくり寄り続ける
  const ue =
    shot.moveDur !== undefined && u > 1
      ? 1 + 0.55 * 0.35 * (1 - Math.exp(-(u - 1) / 0.35))
      : uc < 0 || uc > 1
        ? uc
        : lerp(uc, sineEase(uc), 0.45);
  const zoom = shot.zoom[0] + (shot.zoom[1] - shot.zoom[0]) * ue;
  const panX = shot.panX[0] + (shot.panX[1] - shot.panX[0]) * ue;
  const panY = shot.panY[0] + (shot.panY[1] - shot.panY[0]) * ue;
  const rot = shot.rot ? lerp(shot.rot[0], shot.rot[1], ue) : 0;

  // 自然なアニメ的カメラ呼吸・疾走微揺れ
  const sh = shot.shake ?? 0;
  const breathSwayX = Math.sin(t * 0.65 + shot.start) * 0.14 + Math.sin(t * 5.2 + shot.start) * 0.22 * sh;
  const breathSwayY = Math.cos(t * 0.52 + shot.start) * 0.12 + Math.cos(t * 7.8 + shot.start * 1.7) * 0.28 * sh;
  const effPanX = panX + breathSwayX;
  const effPanY = panY + breathSwayY;
  // 回転・揺れで端が見えないようわずかにズーム補正
  const safeZoom = zoom + (Math.abs(rot) > 0.01 || sh > 0 ? 0.025 : 0);

  const face = KF_FACE[shot.kf];

  let Wd: number;
  let Hd: number;
  let left: number;
  let top: number;
  if (vertical) {
    // 縦：顔を画面の横中央・高さ 36% 付近へ。上に空いた分は同じ絵のボカシで埋める
    Hd = H * face.vz * safeZoom;
    Wd = (Hd * IMG_W) / IMG_H;
    left = Math.min(0, Math.max(W - Wd, W / 2 - face.x * Wd + (effPanX / 100) * W));
    const target = H * 0.36 - face.y * Hd + (effPanY / 100) * H * 0.3;
    const hi = Math.max(H * 0.22, H - Hd);
    const lo = H - Hd - (Hd < H ? H * 0.22 : 0);
    top = Math.min(hi, Math.max(lo, target));
  } else {
    const base = Math.max(W / IMG_W, H / IMG_H);
    Wd = IMG_W * base * safeZoom;
    Hd = IMG_H * base * safeZoom;
    left = Math.min(0, Math.max(W - Wd, W / 2 - 0.5 * Wd + (effPanX / 100) * W));
    top = Math.min(0, Math.max(H - Hd, H / 2 - 0.5 * Hd + (effPanY / 100) * H));
  }
  const gapTop = top > 1;
  const gapBottom = top + Hd < H - 1;

  // 入り際の柔らかなピント送り（ボケ → 合焦）／ガラス越しの滲み／開眼時のしっとりボケ
  const pull = shot.focusPull ?? (shot.inT === "flash" ? 0.5 : shot.inT === "dark" ? 0 : 0.85);
  const eyeMist = shot.blink ? eyeBlurAt(t) : 0;
  let blur = 0;
  if (pull > 0) blur += 16 * (1 - easeOut(d / pull, 2.2));
  if (shot.haze) blur += 1.2 + 1.2 * (0.5 + 0.5 * Math.sin(t * 1.4));
  if (eyeMist > 0) blur += eyeMist * 7.5; // 開眼の瞬間にふわりとシネマティックに滲んで合焦
  blur *= W / FULL_W;

  // ビートに合わせた繊細な輝度呼吸
  const chorus = isChorus(t);
  const pulse = beatPulse(t);
  let breathe = 1 + 0.018 * Math.sin(t * 1.1) + (chorus ? 0.038 * pulse : 0.012 * pulse);

  // Intro前半の静寂トーン／Intro後半のイルミネーション覚醒
  if (shot.introQuiet) {
    breathe *= lerp(0.84, 0.96, smoothstep(0, 11.0, t));
  } else if (shot.introBurst) {
    breathe *= 1.06 + 0.14 * Math.exp(-Math.max(0, t - 11.2) * 1.4);
  }

  const filters: string[] = [];
  if (blur > 0.05) filters.push(`blur(${blur.toFixed(2)}px)`);
  filters.push(`brightness(${breathe.toFixed(3)})`);
  if (shot.memory) {
    const flicker = 1 + Math.sin(t * 37.0) * 0.012 + Math.sin(t * 13.0) * 0.01;
    filters.push(`sepia(0.28) saturate(1.18) contrast(0.93) brightness(${(1.05 * flicker).toFixed(3)})`);
  }
  let goldOut = 0;
  if (shot.dissolveToGold) {
    goldOut = smoothstep(shot.end - 2.0, shot.end, t);
    filters.push(`brightness(${(1 + goldOut * 0.9).toFixed(3)}) saturate(${(1 - goldOut * 0.3).toFixed(3)})`);
  }

  // 涙の3コマ（closed → half → open）は画素一致なので重ねてクロスディゾルブ
  const eyeW = shot.blink ? eyeWeightsAt(t) : null;
  const imgs: { key: string; a: number }[] = eyeW
    ? EYE_FRAMES.map((f) => ({ key: `kf_bridge_cry_${f}`, a: eyeW[f] }))
    : [{ key: shot.kf, a: 1 }];
  const onKey = eyeW ? `kf_bridge_cry_${eyeFrameAt(t)}` : shot.kf;

  // 瞳の温かな光（開いた瞬間のきらめき＋点灯直前にじわっと高まる）
  const glint = eyeW
    ? eyeW.open *
      Math.max(
        t >= EYE_OPEN_SEC ? 0.85 * Math.exp(-(t - EYE_OPEN_SEC - 0.2) * 1.6) * smoothstep(EYE_OPEN_SEC - 0.1, EYE_OPEN_SEC + 0.2, t) : 0,
        0.18 + 0.82 * Math.pow(smoothstep(206.0, 209.4, t), 1.4),
      ) *
      (t >= EYE_OPEN_SEC - 0.3 ? 1 : 0)
    : 0;

  // 柔らかな光のにじみ（ハレーション）— Bridge開眼時はしっとりソフトフォーカスを強める
  const bloom =
    0.2 + 0.05 * Math.sin(t * 0.8) + (chorus ? 0.1 * pulse : 0.03 * pulse) +
    (shot.blink ? 0.14 + eyeMist * 0.28 : 0);
  const mask =
    gapTop || gapBottom
      ? `linear-gradient(180deg, ${gapTop ? "transparent 0%, #000 9%" : "#000 0%"}, ${gapBottom ? "#000 91%, transparent 100%" : "#000 100%"})`
      : undefined;

  // 二重露光（Final Chorus「あの頃の光 重なっていく」など）
  const de = shot.doubleExpose;
  const deAlpha = de ? de.opacity * Math.sin(Math.PI * clamp01((t - shot.start) / D)) : 0;
  const deZoom = de && de.zoom ? lerp(de.zoom[0], de.zoom[1], ue) : 1.06;

  // 女の子のまわりを黒く沈めるスポット（顔の中心を残し、外側の玉ボケ・髪先から暗くなる）
  const bgDark = shot.blink ? bridgeBgDarkAt(t) : 0;
  const spotCx = left + face.x * Wd;
  const spotCy = top + face.y * Hd;
  const spotRx = lerp(W * 1.15, W * 0.4, bgDark);
  const spotRy = lerp(H * 1.25, H * 0.62, bgDark);

  return (
    <AbsoluteFill style={{ opacity: layerOpacity, overflow: "hidden" }}>
      {/* 縦の余白：絵の端 1.5% の空／地面の色だけを鏡像で引き伸ばし、強くぼかして自然に延長 */}
      {gapTop ? (
        <div
          style={{
            position: "absolute",
            left,
            top: -20,
            width: Wd,
            height: top + 20,
            backgroundImage: `url(${kfSrc(onKey)})`,
            backgroundSize: `${Wd}px ${(top + 20) / 0.015}px`,
            backgroundPosition: "0 0",
            transform: "scaleY(-1)",
            filter: `blur(${(36 * W) / 1080}px) brightness(${(0.92 * breathe).toFixed(3)})`,
          }}
        />
      ) : null}
      {gapBottom ? (
        <div
          style={{
            position: "absolute",
            left,
            top: top + Hd,
            width: Wd,
            height: H - top - Hd + 20,
            backgroundImage: `url(${kfSrc(onKey)})`,
            backgroundSize: `${Wd}px ${(H - top - Hd + 20) / 0.015}px`,
            backgroundPosition: "0 100%",
            transform: "scaleY(-1)",
            filter: `blur(${(36 * W) / 1080}px) brightness(${(0.55 * breathe).toFixed(3)})`,
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          left,
          top,
          width: Wd,
          height: Hd,
          transform: Math.abs(rot) > 0.005 ? `rotate(${rot.toFixed(3)}deg)` : undefined,
          transformOrigin: "50% 50%",
          filter: filters.join(" "),
          WebkitMaskImage: mask,
          maskImage: mask,
        }}
      >
        {imgs.map((im, i) => (
          <Img
            key={im.key}
            src={kfSrc(im.key)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              // 重ね合わせ後に各コマが重み通りになる不透明度（w_i / Σ_{j≤i} w_j）＝暗くならないクロスディゾルブ
              opacity: eyeW ? (() => {
                const acc = imgs.slice(0, i + 1).reduce((v, x) => v + x.a, 0);
                return acc > 0 ? im.a / acc : 0;
              })() : 1,
            }}
          />
        ))}
        {/* 二重露光：あの頃の光が今に重なる */}
        {de && deAlpha > 0.01 ? (
          <Img
            src={kfSrc(de.kf)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              transform: `scale(${deZoom.toFixed(4)})`,
              transformOrigin: "50% 42%",
              filter: "sepia(0.32) saturate(1.25) brightness(1.12)",
              mixBlendMode: "screen",
              opacity: deAlpha,
            }}
          />
        ) : null}
        <Img
          src={kfSrc(onKey)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            filter: `blur(${(22 * W) / FULL_W}px) brightness(1.15) saturate(1.15)`,
            mixBlendMode: "screen",
            opacity: bloom,
          }}
        />
        {/* 口元から立ち上るアニメーション白い息 */}
        {shot.breath ? <BreathSteam spec={shot.breath} t={t} Wd={Wd} Hd={Hd} /> : null}
        {glint > 0.01
          ? EYES.map(([ex, ey], i) => (
              <div key={i} style={{ position: "absolute", left: `${ex * 100}%`, top: `${ey * 100}%`, width: 0, height: 0 }}>
                <div
                  style={{
                    position: "absolute",
                    left: -Wd * 0.06,
                    top: -Wd * 0.06,
                    width: Wd * 0.12,
                    height: Wd * 0.12,
                    borderRadius: "50%",
                    background: `radial-gradient(circle, rgba(255,236,170,${0.95 * glint}) 0%, rgba(255,190,90,${0.45 * glint}) 22%, transparent 62%)`,
                    mixBlendMode: "screen",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: -Wd * 0.14,
                    top: -2,
                    width: Wd * 0.28,
                    height: 4,
                    background: `linear-gradient(90deg, transparent, rgba(255,232,170,${0.9 * glint}), transparent)`,
                    mixBlendMode: "screen",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: -2,
                    top: -Wd * 0.07,
                    width: 4,
                    height: Wd * 0.14,
                    background: `linear-gradient(180deg, transparent, rgba(255,232,170,${0.75 * glint}), transparent)`,
                    mixBlendMode: "screen",
                  }}
                />
              </div>
            ))
          : null}
      </div>
      {/* イルミネーション・星のキラキラ光条 */}
      {shot.twinkle ? <TwinkleStars t={t} strength={shot.twinkle} W={W} H={H} /> : null}
      {/* 温かいゴールドの光漏れ（回想は強め・通常はほのかに） */}
      <LightLeak t={t + shot.start * 3.7} strength={shot.memory ? 0.55 : shot.blink ? 0.06 * (1 - bgDark) : 0.2} />
      {bgDark > 0.003 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse ${spotRx.toFixed(1)}px ${spotRy.toFixed(1)}px at ${spotCx.toFixed(1)}px ${spotCy.toFixed(1)}px, rgba(2,3,8,0) 0%, rgba(2,3,8,0) 38%, rgba(2,3,8,${(0.55 * bgDark).toFixed(3)}) 70%, rgba(2,3,8,${(0.97 * bgDark).toFixed(3)}) 100%)`,
          }}
        />
      ) : null}
      {goldOut > 0 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at 55% 45%, rgba(255,226,160,${0.85 * goldOut}) 0%, rgba(255,190,100,${0.55 * goldOut}) 45%, rgba(255,170,80,${0.3 * goldOut}) 100%)`,
            mixBlendMode: "screen",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** 回想の温かいフィルム光漏れ */
const LightLeak: React.FC<{ t: number; strength: number }> = ({ t, strength }) => {
  const a = strength * (0.75 + 0.25 * Math.sin(t * 0.9));
  const x1 = 8 + Math.sin(t * 0.37) * 10;
  const y1 = 18 + Math.cos(t * 0.29) * 12;
  const x2 = 92 + Math.sin(t * 0.23 + 1) * 8;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        mixBlendMode: "screen",
        background: `radial-gradient(ellipse 55% 75% at ${x1}% ${y1}%, rgba(255,140,60,${0.55 * a}) 0%, rgba(255,90,70,${0.22 * a}) 40%, transparent 70%),
          radial-gradient(ellipse 40% 90% at ${x2}% 70%, rgba(255,200,120,${0.45 * a}) 0%, rgba(255,120,150,${0.18 * a}) 45%, transparent 75%)`,
      }}
    />
  );
};

/* ------------------------------------------------------------------ */
/* 光粒（kv_main_avenue／回想が溶けるとき）                              */
/* ------------------------------------------------------------------ */
const DUST = (() => {
  const r = mulberry32(4411);
  return Array.from({ length: 70 }, () => ({
    x: r(),
    y: r(),
    s: 3 + r() * 9,
    sp: 0.02 + r() * 0.05,
    ph: r() * 6.28,
  }));
})();

const GoldDust: React.FC<{ t: number; intensity: number; W: number; H: number }> = ({ t, intensity, W, H }) => {
  if (intensity <= 0.01) return null;
  const k = W / FULL_W;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {DUST.map((p, i) => {
        const y = (((p.y - t * p.sp) % 1) + 1) % 1;
        const x = p.x + Math.sin(t * 0.6 + p.ph) * 0.015;
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + p.ph);
        const s = p.s * k * (Math.max(W, H) / FULL_W);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x * W - s,
              top: y * H - s,
              width: s * 2,
              height: s * 2,
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(255,230,160,${0.9 * tw * intensity}) 0%, rgba(255,190,90,${0.35 * tw * intensity}) 35%, transparent 70%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 完全2Dアニメの合成とトランジション（フル尺・縦ショート共通）            */
/* ------------------------------------------------------------------ */
const WIPE_TIMES: number[] = SHOTS.filter((s) => s.inT === "wipe").map((s) => s.start);

export const Stage: React.FC<{ t: number; W: number; H: number; vertical: boolean }> = ({ t, W, H, vertical }) => {
  const i = shotIndexAt(t);
  const cur = SHOTS[i] as Shot2D;
  const prev = i > 0 ? (SHOTS[i - 1] as Shot2D) : null;
  const td = transDur(cur.inT);
  const blend = td > 0 ? clamp01((t - cur.start) / td) : 1;
  const inTrans = prev !== null && blend < 1;

  const layers: { shot: Shot2D; opacity: number }[] = [];
  if (inTrans && prev) layers.push({ shot: prev, opacity: 1 });
  layers.push({ shot: cur, opacity: inTrans ? blend : 1 });

  const grade = gradeAt(t);
  const filter = `saturate(${grade.sat.toFixed(3)}) brightness(${grade.bri.toFixed(3)}) contrast(${grade.con.toFixed(3)}) grayscale(${grade.gray.toFixed(3)})`;
  const [tr, tg, tb, ta] = grade.tint;
  const [gr, gg, gb, ga] = grade.glow;

  // 光粒（12月らしいキラキラ舞い上がる光の粒子）
  let dust = 0;
  if (cur.kf === "kv_main_avenue" || cur.kf === "kf_sky_starry_tower" || cur.kf === "kf_outro_walk") dust = 0.65;
  if (cur.introBurst) dust = 0.75 * smoothstep(11.2, 12.2, t);
  if (cur.memory) dust = Math.max(dust, 0.45);
  if (cur.dissolveToGold) dust = Math.max(dust, 0.4 + smoothstep(cur.end - 2.2, cur.end, t) * 0.9);
  if (isChorus(t)) dust = Math.max(dust, 0.35);
  if (sectionAt(t) === "final") dust = Math.max(dust, 0.55);

  return (
    <AbsoluteFill style={{ backgroundColor: "#03050c" }}>
      <AbsoluteFill style={{ filter }}>
        {layers.map((l) =>
          l.shot.bridgeWave ? (
            <BridgeIllumWave
              key={`${l.shot.bridgeWave}-${l.shot.start}`}
              mode={l.shot.bridgeWave}
              progress={clamp01((t - l.shot.start) / Math.max(0.01, l.shot.end - l.shot.start))}
              t={t}
              W={W}
              H={H}
              vertical={vertical}
              opacity={l.opacity}
            />
          ) : (
            <Keyframe key={`${l.shot.kf}-${l.shot.start}`} shot={l.shot} t={t} opacity={l.opacity} W={W} H={H} vertical={vertical} />
          ),
        )}
        <GoldDust t={t} intensity={dust} W={W} H={H} />
        <AbsoluteFill style={{ backgroundColor: `rgba(${tr},${tg},${tb},${ta})`, mixBlendMode: "soft-light" }} />
        <AbsoluteFill style={{ backgroundColor: `rgba(${gr},${gg},${gb},${ga})`, mixBlendMode: "screen" }} />
      </AbsoluteFill>
      <Transitions t={t} W={W} H={H} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* フラッシュ・ディップ・光漏れ・前景ボケのワイプ                          */
/* ------------------------------------------------------------------ */
const Transitions: React.FC<{ t: number; W: number; H: number }> = ({ t, W, H }) => {
  let white = 0; // ゴールド・ホワイトのフラッシュ（screen）
  let black = 0;
  let leak = 0;

  for (const s of SHOTS) {
    const dt = t - s.start;
    if (Math.abs(dt) > 1.6) continue;
    if (s.inT === "flash") {
      const isDrop = DROPS.some((x) => Math.abs(x - s.start) < 0.05) || Math.abs(s.start - 11.2) < 0.05;
      const len = isDrop ? 1.1 : 0.32;
      const amp = isDrop ? 1 : 0.55;
      if (dt >= -0.07 && dt < 0) white = Math.max(white, amp * (1 + dt / 0.07));
      if (dt >= 0 && dt < len) white = Math.max(white, amp * Math.pow(1 - dt / len, 2));
    }
    if (s.inT === "dip" && Math.abs(dt) < 0.17) black = Math.max(black, 0.9 * (1 - Math.abs(dt) / 0.17));
    if (s.inT === "leak" && Math.abs(dt) < 0.3) leak = Math.max(leak, 1 - Math.abs(dt) / 0.3);
  }
  // 1番サビ爆発前の一瞬の溜め（ラスサビ前は静寂ホールド → 奥から手前への純白点灯で解放するので暗くしない）
  black = Math.max(black, smoothstep(78.45, 78.98, t) * (t < 79 ? 0.45 : 0));
  // 楽器隊が入る瞬間（BRIDGE_SLAM）の白黒フラッシュ「ダーン」：色を乗せない純白を一瞬だけ
  const slamDt = t - BRIDGE_SLAM;
  const bw = slamDt >= -0.04 && slamDt < 0.4 ? 0.5 * (slamDt < 0 ? 1 + slamDt / 0.04 : Math.pow(1 - slamDt / 0.4, 2)) : 0;
  // 曲頭・曲終わり
  black = Math.max(black, 1 - smoothstep(0, 1.4, t), smoothstep(287.3, SONG_SEC - 0.05, t));

  // サビの拍頭フラッシュ
  const beat = isChorus(t) ? Math.pow(beatPulse(t), 5) * 0.09 : 0;

  // 前景ボケのワイプ（角度切替の瞬間を隠す）
  let wipe = -1;
  for (const w of WIPE_TIMES) if (Math.abs(t - w) < 0.45) wipe = (t - w + 0.45) / 0.9;

  return (
    <>
      {wipe >= 0 ? <BokehWipe p={wipe} W={W} H={H} /> : null}
      {leak > 0.01 ? (
        <AbsoluteFill
          style={{
            mixBlendMode: "screen",
            background: `radial-gradient(ellipse 80% 90% at 30% 40%, rgba(255,220,170,${0.95 * leak}) 0%, rgba(255,160,90,${0.6 * leak}) 50%, rgba(255,120,80,${0.3 * leak}) 100%)`,
          }}
        />
      ) : null}
      {white + beat > 0.01 ? (
        <AbsoluteFill
          style={{
            mixBlendMode: "screen",
            background: `radial-gradient(ellipse 95% 70% at 50% 48%, rgba(255,250,235,${white * 0.95 + beat}) 0%, rgba(255,214,140,${white * 0.75 + beat}) 45%, rgba(255,190,110,${white * 0.45 + beat * 0.5}) 100%)`,
          }}
        />
      ) : null}
      {bw > 0.005 ? <AbsoluteFill style={{ mixBlendMode: "screen", backgroundColor: `rgba(255,255,255,${bw.toFixed(3)})` }} /> : null}
      {black > 0.005 ? <AbsoluteFill style={{ backgroundColor: `rgba(2,3,8,${Math.min(1, black)})` }} /> : null}
    </>
  );
};

const WIPE_BALLS = (() => {
  const r = mulberry32(6060);
  return Array.from({ length: 9 }, () => ({ y: 0.1 + r() * 0.8, s: 0.16 + r() * 0.22, lag: r() * 0.25, warm: r() < 0.75 }));
})();

const BokehWipe: React.FC<{ p: number; W: number; H: number }> = ({ p, W, H }) => {
  const m = Math.max(W, H);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {WIPE_BALLS.map((b, i) => {
        const x = 1.3 - (p * 1.6 + b.lag * 0.4);
        const s = b.s * m;
        const a = Math.sin(Math.PI * clamp01(p)) * 0.85;
        const c = b.warm ? "255,206,130" : "160,200,255";
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x * W - s / 2,
              top: b.y * H - s / 2,
              width: s,
              height: s,
              borderRadius: "50%",
              filter: "blur(6px)",
              background: `radial-gradient(circle, rgba(${c},${a * 0.75}) 0%, rgba(${c},${a * 0.55}) 60%, rgba(${c},${a * 0.8}) 68%, transparent 72%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 全カット共通オーバーレイ（粉雪・前景玉ボケ・グレイン・ビネット・帯）      */
/* ------------------------------------------------------------------ */
const FLAKES = (() => {
  const r = mulberry32(1212);
  return Array.from({ length: 95 }, () => ({
    x: r(),
    y: r(),
    s: 1.6 + Math.pow(r(), 2.2) * 9,
    sp: 0.5 + r() * 0.9,
    ph: r() * 6.28,
  }));
})();

const FRONT_BOKEH = (() => {
  const r = mulberry32(5150);
  return Array.from({ length: 9 }, () => ({
    x: r(),
    y: r(),
    s: 0.06 + r() * 0.12,
    vx: (r() - 0.5) * 0.01,
    ph: r() * 6.28,
    warm: r() < 0.7,
  }));
})();

export const Overlay: React.FC<{ t: number; W: number; H: number; bars: boolean }> = ({ t, W, H, bars }) => {
  const frame = Math.round(t * FPS);
  const c = snowClock(t);
  const k = Math.max(W, H) / FULL_W;
  const sec = sectionAt(t);
  const shot = SHOTS[shotIndexAt(t)];
  let bokehAmt = 0.14;
  if (isChorus(t)) bokehAmt = 0.24;
  if (shot.kind === "2d" && shot.haze) bokehAmt = 0.42;
  if (sec === "bridgeA") bokehAmt = 0.05 + (1 - smoothstep(192, 196, t)) * 0.1;
  // 静寂ホールド中は粉雪・前景ボケも沈めて黒を保つ
  const holdDark = bridgeDarkAt(t);
  bokehAmt *= 1 - holdDark;
  const snowDim = 1 - 0.85 * holdDark;
  const pulse = beatPulse(t);
  const r = mulberry32(frame * 7 + 3);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* 前景玉ボケ */}
      <AbsoluteFill style={{ mixBlendMode: "screen" }}>
        {FRONT_BOKEH.map((b, i) => {
          const x = ((((b.x + t * b.vx) % 1) + 1) % 1) * W;
          const y = (b.y + Math.sin(t * 0.2 + b.ph) * 0.03) * H;
          const s = b.s * W * (W < H ? 1.6 : 1);
          const a = bokehAmt * (0.6 + 0.4 * Math.sin(t * 0.7 + b.ph)) * (1 + (isChorus(t) ? pulse * 0.4 : 0));
          const col = b.warm ? "255,200,120" : "150,190,255";
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x - s / 2,
                top: y - s / 2,
                width: s,
                height: s,
                borderRadius: "50%",
                filter: `blur(${3 * k}px)`,
                background: `radial-gradient(circle, rgba(${col},${a * 0.55}) 0%, rgba(${col},${a * 0.45}) 62%, rgba(${col},${a * 0.75}) 70%, transparent 74%)`,
              }}
            />
          );
        })}
      </AbsoluteFill>
      {/* 粉雪 */}
      {FLAKES.map((f, i) => {
        const y = ((((f.y + c * f.sp * 0.085) % 1.05) + 1.05) % 1.05) * H - 20;
        const x = f.x * W + Math.sin(c * 0.7 + f.ph) * 26 * k;
        const s = f.s * k;
        const near = f.s > 6.5;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: s,
              height: s,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(250,252,255,0.95) 0%, rgba(240,246,255,0.5) 45%, transparent 72%)",
              filter: near ? `blur(${1.5 * k}px)` : undefined,
              opacity: (near ? 0.6 : 0.85) * snowDim,
            }}
          />
        );
      })}
      {/* 微細グレイン */}
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile("december-lights/fx/grain.png")})`,
          backgroundRepeat: "repeat",
          backgroundPosition: `${Math.floor(r() * 512)}px ${Math.floor(r() * 512)}px`,
          opacity: 0.07,
          mixBlendMode: "overlay",
        }}
      />
      {/* 周辺減光 */}
      <AbsoluteFill
        style={{ background: "radial-gradient(ellipse 80% 74% at 50% 50%, transparent 48%, rgba(3,6,16,0.62) 100%)" }}
      />
      {bars ? (
        <>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 54, backgroundColor: "#020308" }} />
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 54, backgroundColor: "#020308" }} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 歌詞（横）                                                            */
/* ------------------------------------------------------------------ */
export const LyricsWide: React.FC<{ t: number }> = ({ t }) => {
  const cur = lyricAt(t);
  if (!cur) return null;
  const { lyric, opacity, enter } = cur;
  const chorus = isChorus(lyric.sec + 0.1);
  const pulse = chorus ? beatPulse(t) : 0;
  const y = (1 - easeOut(enter, 2)) * 14;
  const glow = chorus
    ? `0 0 ${16 + pulse * 12}px rgba(255,204,120,0.8), 0 3px 16px rgba(0,0,0,0.9)`
    : "0 0 14px rgba(120,170,255,0.45), 0 3px 14px rgba(0,0,0,0.9)";
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 54 + 46,
        display: "flex",
        justifyContent: "center",
        opacity,
        transform: `translateY(${y}px)`,
        padding: "0 120px",
      }}
    >
      <div
        style={{
          fontFamily: lyric.english ? EN_FONT : JP_FONT,
          fontStyle: lyric.english ? "italic" : "normal",
          fontSize: lyric.english ? 60 : chorus ? 50 : 46,
          fontWeight: lyric.english ? 500 : 600,
          letterSpacing: lyric.english ? `${0.04 + (1 - enter) * 0.06}em` : `${0.12 + (1 - enter) * 0.08}em`,
          color: lyric.english ? "#fff0cc" : "#f6f8ff",
          textAlign: "center",
          whiteSpace: "nowrap",
          textShadow: glow,
        }}
      >
        {lyric.text}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* タイトル                                                              */
/* ------------------------------------------------------------------ */
export const TitleCard: React.FC<{ t: number; from: number; to: number; scale: number; y?: string }> = ({
  t,
  from,
  to,
  scale,
  y = "46%",
}) => {
  if (t < from || t > to) return null;
  const a = Math.min(smoothstep(from, from + 1.4, t), 1 - smoothstep(to - 1.3, to, t));
  const p = easeOut((t - from) / (to - from), 1.6);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: a }}>
      <div style={{ position: "absolute", top: y, transform: "translateY(-50%)", textAlign: "center", width: "100%" }}>
        <div
          style={{
            fontFamily: EN_FONT,
            fontStyle: "italic",
            fontWeight: 500,
            fontSize: 150 * scale,
            letterSpacing: `${0.34 - p * 0.24}em`,
            color: "#fff4d8",
            textShadow: `0 0 ${30 * scale}px rgba(255,200,110,0.85), 0 0 ${80 * scale}px rgba(255,170,80,0.45), 0 4px 18px rgba(0,0,0,0.6)`,
            whiteSpace: "nowrap",
          }}
        >
          December Lights
        </div>
        <div
          style={{
            marginTop: 18 * scale,
            fontFamily: JP_FONT,
            fontSize: 30 * scale,
            letterSpacing: "0.6em",
            color: "rgba(240,236,255,0.85)",
            textShadow: "0 2px 12px rgba(0,0,0,0.8)",
            opacity: smoothstep(from + 0.8, from + 2.2, t),
          }}
        >
          六ツ扉
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* フル尺コンポジション                                                  */
/* ------------------------------------------------------------------ */
export const DecemberLightsFull: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{ backgroundColor: "#020308" }}>
      <Audio src={staticFile("december-lights/december-lights.wav")} />
      <Stage t={t} W={FULL_W} H={FULL_H} vertical={false} />
      <Overlay t={t} W={FULL_W} H={FULL_H} bars />
      <DramaticTitleCard t={t} from={11.5} to={19.2} scale={1} />
      <DramaticTitleCard t={t} from={284.6} to={SONG_SEC + 1} scale={0.9} />
      <DramaticLyricsWide t={t} />
    </AbsoluteFill>
  );
};

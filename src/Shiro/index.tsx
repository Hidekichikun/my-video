import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  continueRender,
  delayRender,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { FPS, LYRICS, LyricLine, SHIRO_DURATION, SONG_LEN, T } from './data';

// 白 — 六ツ扉（Mutsutobira） v3
// ・空の余白全体を使い、1文字ずつ上空から本当に雪のように舞い降りて溶けていくリリックモーション（縦書き×横書き）
// ・Bridge後半（「この手の温度だけ」〜「今度は僕の声で」）で初めて正面を向く「僕」（kv-04-front）が登場
// ・サビ前の「溜め（ズームイン＋雪の静寂＋光条）」→「ホワイトアウト炸裂（露光オーバー＋吹雪ストリーク＋衝撃引き）」

const W = 1920;
const H = 1080;

export const JP = "'Shiro Shippori', 'Noto Serif CJK JP', serif";
export const EN = "'Shiro Cormorant', 'Shiro Shippori', serif";
const GLITCH_FONT = "'Shiro Glitch', 'Shiro Shippori', serif";
const HUD_FONT = "'Shiro Dot', monospace";

const fontHandle = typeof window !== 'undefined' ? delayRender('Shiro fonts') : null;
if (typeof window !== 'undefined') {
  const faces = [
    new FontFace('Shiro Shippori', `url(${staticFile('fonts/ShipporiMincho-SemiBold.ttf')})`),
    new FontFace('Shiro Cormorant', `url(${staticFile('fonts/CormorantGaramond-Italic-VF.ttf')})`),
    new FontFace('Shiro Glitch', `url(${staticFile('fonts/瀞ノグリッチ明朝H2.otf')})`),
    new FontFace('Shiro Dot', `url(${staticFile('fonts/DotGothic16.ttf')})`),
  ];
  Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))))
    .catch((e) => console.error(e))
    .finally(() => fontHandle !== null && continueRender(fontHandle));
}

const KV_BREATH = staticFile('shiro/kv-01-breath.jpg');
const KV_WHITEOUT = staticFile('shiro/kv-02-whiteout.jpg');
const KV_OUTRO = staticFile('shiro/kv-03-outro.jpg');
const KV_FRONT = staticFile('shiro/kv-04-front.jpg');
const AUDIO_SRC = staticFile('shiro/shiro.mp3');

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const easeIn = Easing.bezier(0.55, 0, 1, 0.45);
const easeOutCubic = Easing.bezier(0.22, 1, 0.36, 1);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const decay = (t: number, x: number, k: number) => (t >= x ? Math.exp(-(t - x) * k) : 0);

const ramp = (t: number, pts: [number, number][]) =>
  interpolate(
    t,
    pts.map((p) => p[0]),
    pts.map((p) => p[1]),
    { ...CLAMP, easing: Easing.inOut(Easing.sin) },
  );

// ホワイトアウト強度（0 = 静かな冬の街、1 = サビの雪嵐・純白爆発）
const whiteoutAt = (t: number) =>
  ramp(t, [
    [0, 0],
    [54, 0.05],
    [67.4, 0.25],
    [68.0, 0.94],
    [91.8, 0.92],
    [93.6, 0.12],
    [107.5, 0.08],
    [134.4, 0.16],
    [148.7, 0.32],
    [149.5, 0.96],
    [173.2, 0.92],
    [174.5, 0.18],
    [177.0, 0.68], // Breakdown
    [188.5, 0.62],
    [189.8, 0.08], // Bridge
    [215.2, 0.32],
    [216.0, 1.0], // Final Chorus
    [245.5, 1.0],
    [247.5, 0.38], // Post-Chorus 3
    [260.0, 0.52],
    [275.0, 0.85],
    [SONG_LEN, 1.0],
  ]);

// サビ直前の「息を呑む溜め」（0 → 1）
const chorusAnticipationAt = (t: number) => {
  const a1 = t >= T.stop1 - 0.55 && t < T.ch1 ? interpolate(t, [T.stop1 - 0.55, T.ch1], [0, 1], { ...CLAMP, easing: easeIn }) : 0;
  const a2 = t >= T.stop2 - 0.55 && t < T.ch2 ? interpolate(t, [T.stop2 - 0.55, T.ch2], [0, 1], { ...CLAMP, easing: easeIn }) : 0;
  const a3 = t >= T.stop3 - 0.65 && t < T.finalCh ? interpolate(t, [T.stop3 - 0.65, T.finalCh], [0, 1], { ...CLAMP, easing: easeIn }) : 0;
  return Math.max(a1, a2, a3);
};

// サビ突入の爆発衝撃
const chorusImpactAt = (t: number) =>
  clamp01(
    decay(t, T.ch1, 2.2) * 1.0 +
      decay(t, T.ch2, 2.1) * 1.0 +
      decay(t, T.finalCh, 1.7) * 1.0,
  );

// サビ中盤の2回目 WHITEOUT のサブフラッシュ
const subFlashAt = (t: number) =>
  clamp01(
    decay(t, T.ch1Hit2, 3.2) * 0.55 +
      decay(t, T.ch2Hit2, 3.0) * 0.58 +
      decay(t, T.finalHit2, 2.6) * 0.68,
  );

// 白い霧の転換ベール（サビ終わり・正面カット登場・アウトロ転換）
const mistTransitionAt = (t: number) => {
  const bell = (center: number, halfW: number) => {
    const d = Math.abs(t - center);
    if (d >= halfW) return 0;
    return Math.cos((d / halfW) * (Math.PI / 2)) ** 1.6;
  };
  return clamp01(
    bell(92.9, 1.35) * 0.78 +
      bell(173.9, 1.1) * 0.65 +
      bell(189.2, 1.2) * 0.72 +
      bell(198.6, 1.1) * 0.68 + // 正面カット「この手の温度だけ」への霧転換
      bell(247.2, 1.8) * 0.92,
  );
};

// Breakdown / Bridge のノイズ・グリッチ強度
const glitchAt = (t: number) => {
  if (t >= T.breakdown && t < T.bridge) return 0.72;
  if (t >= T.bridge && t < 198.5) return 0.42;
  if (t >= 7.0 && t < 15.5) return 0.18;
  return 0;
};

// ───────── 背景キービジュアル（4枚構成：横顔→空へ叫ぶ→正面を向く→君の頬） ─────────
const VisualStage: React.FC<{
  t: number;
  wo: number;
  anticipation: number;
  impact: number;
  mist: number;
  glitch: number;
}> = ({ t, wo, anticipation, impact, mist, glitch }) => {
  // kv-02（サビ・ブレイクダウン）
  const kv2Alpha = ramp(t, [
    [0, 0],
    [67.98, 0],
    [68.02, 1],
    [92.4, 1],
    [93.6, 0],
    [149.48, 0],
    [149.52, 1],
    [173.4, 1],
    [174.4, 0.18],
    [176.8, 0.18],
    [177.2, 0.95], // Breakdown
    [188.6, 0.95],
    [189.6, 0],
    [215.98, 0],
    [216.02, 1], // Final Chorus
    [246.4, 1],
    [248.2, 0],
  ]);

  // kv-04（正面を向く「僕」：Bridge後半「この手の温度だけ」〜「今度は僕の声で」）
  const kvFrontAlpha = ramp(t, [
    [0, 0],
    [198.2, 0],
    [199.3, 1],
    [215.96, 1],
    [216.04, 0],
  ]);

  // kv-03（アウトロ・君の頬に雪）
  const kv3Alpha = ramp(t, [
    [0, 0],
    [246.4, 0],
    [248.6, 1],
    [SONG_LEN + 3, 1],
  ]);

  const slowZoom1 =
    1.02 +
    Math.sin(t * 0.09) * 0.015 +
    interpolate(t, [0, 198], [0, 0.06], CLAMP) +
    anticipation * 0.11;
  const panX1 = Math.sin(t * 0.07) * 14;

  const impactZoom = impact * 0.2;
  const slowZoom2 = 1.03 + (t % 30) * 0.002 + wo * 0.02 + impactZoom;

  // 正面カットは「今度は僕の声で」に向かって静かに、しかし確かに寄っていく＋溜めでグッと迫る
  const slowZoomFront =
    1.0 +
    interpolate(t, [198.5, 215.2], [0, 0.08], CLAMP) +
    anticipation * 0.12;

  const slowZoom3 = 1.0 + interpolate(t, [246, SONG_LEN], [0, 0.065], CLAMP);

  const frame = Math.floor(t * FPS);
  const impactShake = impact > 0.35 ? (impact - 0.35) * 26 : 0;
  const glitchShake = glitch > 0.5 && random(`sx-${frame}`) > 0.68 ? 14 : 0;
  const totalShake = Math.max(impactShake, glitchShake);
  const shakeX = totalShake > 0 ? (random(`sxv-${frame}`) - 0.5) * totalShake : 0;
  const shakeY = totalShake > 0 ? (random(`syv-${frame}`) - 0.5) * totalShake * 0.7 : 0;

  // 「この手の温度だけ」ほのかな暖色グロウ
  const warmth = ramp(t, [
    [198, 0],
    [203, 0.32],
    [215, 0.42],
    [216.5, 0],
  ]);

  const finalWhiteVeil = ramp(t, [
    [268, 0],
    [275.5, 0.78],
    [284.5, 0.95],
  ]);

  const kv2Bright =
    t >= T.breakdown && t < T.bridge ? 0.62 : 0.78 + wo * 0.08 + impact * 1.45;
  const kv2Blur = impact * 14;
  const kv1Bright = 0.78 - wo * 0.06 - anticipation * 0.32;
  const kvFrontBright = 0.88 - anticipation * 0.3;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090d14',
        transform: `translate(${shakeX}px, ${shakeY}px)`,
      }}
    >
      {/* KV 1: 冬の街・横顔で白い息 */}
      <AbsoluteFill style={{ opacity: 1 - Math.max(kv2Alpha, kvFrontAlpha, kv3Alpha) * 0.98 }}>
        <Img
          src={KV_BREATH}
          style={{
            width: W,
            height: H,
            objectFit: 'cover',
            transform: `scale(${slowZoom1}) translateX(${panX1}px)`,
            filter: `brightness(${kv1Bright}) contrast(${1.04 + glitch * 0.12 + anticipation * 0.2}) saturate(${0.86 - glitch * 0.25 - anticipation * 0.3})`,
          }}
        />
      </AbsoluteFill>

      {/* KV 4: 正面を向く「僕」（Bridge後半：決意の瞬間） */}
      {kvFrontAlpha > 0.001 && (
        <AbsoluteFill style={{ opacity: kvFrontAlpha }}>
          <Img
            src={KV_FRONT}
            style={{
              width: W,
              height: H,
              objectFit: 'cover',
              transform: `scale(${slowZoomFront})`,
              filter: `brightness(${kvFrontBright}) contrast(${1.04 + anticipation * 0.22})`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* KV 2: ホワイトアウト・空へ叫ぶ */}
      {kv2Alpha > 0.001 && (
        <AbsoluteFill style={{ opacity: kv2Alpha }}>
          <Img
            src={KV_WHITEOUT}
            style={{
              width: W,
              height: H,
              objectFit: 'cover',
              transform: `scale(${slowZoom2})`,
              filter: `brightness(${kv2Bright}) contrast(${1.08 + (t >= T.breakdown && t < T.bridge ? 0.24 : 0)}) saturate(${t >= T.breakdown && t < T.bridge ? 0.42 : 1 - impact * 0.4})${kv2Blur > 0.2 ? ` blur(${kv2Blur}px)` : ''}`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* KV 3: アウトロ・頬にひとひらの雪 */}
      {kv3Alpha > 0.001 && (
        <AbsoluteFill style={{ opacity: kv3Alpha }}>
          <Img
            src={KV_OUTRO}
            style={{
              width: W,
              height: H,
              objectFit: 'cover',
              transform: `scale(${slowZoom3})`,
              filter: `brightness(${0.96 + mist * 0.2}) contrast(1.02)${mist > 0.1 ? ` blur(${mist * 5}px)` : ''}`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* Breakdown / Bridge の走査線グリッチ */}
      {glitch > 0.05 && (
        <AbsoluteFill
          style={{
            opacity: glitch * (0.28 + (random(`gl-${frame}`) > 0.8 ? 0.35 : 0)),
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 4px)',
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* ほのかな暖色グロウ */}
      {warmth > 0.01 && (
        <AbsoluteFill
          style={{
            opacity: warmth,
            background:
              'radial-gradient(circle at 50% 58%, rgba(255, 200, 158, 0.28) 0%, rgba(255, 160, 120, 0.06) 44%, transparent 72%)',
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* 画面下部からの白い吐息ミスト */}
      <AbsoluteFill
        style={{
          opacity: 0.22 + wo * 0.35,
          background:
            'radial-gradient(ellipse 75% 42% at 50% 96%, rgba(235, 244, 255, 0.45) 0%, rgba(215, 232, 250, 0.12) 55%, transparent 80%)',
          transform: `translateY(${Math.sin(t * 0.7) * 12}px)`,
        }}
      />

      {/* サビ前の溜めビネット＋水平光条 */}
      {anticipation > 0.01 && (
        <>
          <AbsoluteFill
            style={{
              opacity: anticipation * 0.85,
              background:
                'radial-gradient(circle at 50% 48%, rgba(4,8,16,0.1) 18%, rgba(4,8,16,0.88) 90%)',
              pointerEvents: 'none',
            }}
          />
          <AbsoluteFill
            style={{
              opacity: anticipation ** 2 * 0.9,
              background:
                'linear-gradient(90deg, transparent 5%, rgba(210,238,255,0.45) 38%, rgba(255,255,255,0.95) 50%, rgba(210,238,255,0.45) 62%, transparent 95%)',
              height: 4 + anticipation * 8,
              top: '50%',
              transform: `translateY(-50%) scaleX(${0.15 + anticipation * 0.95})`,
              filter: 'blur(3px)',
              mixBlendMode: 'screen',
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {/* 周辺ビネット（空の縦書き歌詞も読みやすくする） */}
      <AbsoluteFill
        style={{
          opacity: 1 - kv3Alpha * 0.82,
          background:
            'radial-gradient(ellipse 90% 85% at 55% 48%, rgba(8,14,24,0.02) 35%, rgba(6,10,18,0.52) 100%)',
        }}
      />

      {/* 白い霧トランジション */}
      {mist > 0.01 && (
        <AbsoluteFill
          style={{
            opacity: mist,
            background:
              'radial-gradient(ellipse 120% 95% at 50% 50%, rgba(242, 248, 255, 0.95) 0%, rgba(226, 238, 252, 0.8) 60%, rgba(210, 228, 248, 0.62) 100%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 終盤の純白ベール */}
      {finalWhiteVeil > 0.005 && (
        <AbsoluteFill style={{ backgroundColor: '#f5f8fc', opacity: finalWhiteVeil }} />
      )}
    </AbsoluteFill>
  );
};

// ───────── サビ突入のホワイトアウト爆発（光条＋吹雪ストリーク） ─────────
const WhiteoutBurst: React.FC<{ impact: number; subFlash: number }> = ({ impact, subFlash }) => {
  const totalFlash = clamp01(impact * 0.95 + subFlash * 0.75);
  if (totalFlash < 0.01 && impact < 0.01) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          opacity: totalFlash,
          background:
            'radial-gradient(circle at 50% 45%, rgba(255,255,255,1) 0%, rgba(238,248,255,0.92) 48%, rgba(215,235,255,0.72) 100%)',
        }}
      />
      {impact > 0.05 && (
        <div
          style={{
            position: 'absolute',
            left: '-10%',
            width: '120%',
            top: '46%',
            height: 160 * impact,
            transform: `translateY(-50%) scaleX(${1 + (1 - impact) * 0.4})`,
            background:
              'linear-gradient(90deg, transparent 0%, rgba(190,228,255,0.5) 20%, rgba(255,255,255,0.98) 50%, rgba(190,228,255,0.5) 80%, transparent 100%)',
            filter: 'blur(22px)',
            opacity: impact * 0.9,
            mixBlendMode: 'screen',
          }}
        />
      )}
      {impact > 0.08 && (
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          style={{ position: 'absolute', inset: 0, opacity: impact * 0.85 }}
        >
          {Array.from({ length: 24 }).map((_, i) => {
            const y0 = random(`bs-y-${i}`) * H;
            const len = 260 + random(`bs-l-${i}`) * 520;
            const xBase = random(`bs-x-${i}`) * (W + 600) - 300;
            const travel = (1 - impact) * (900 + random(`bs-v-${i}`) * 700);
            const x1 = xBase - travel;
            const y1 = y0 + travel * 0.24;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x1 + len}
                y2={y1 - len * 0.24}
                stroke="#ffffff"
                strokeWidth={1.5 + random(`bs-w-${i}`) * 3.5}
                strokeLinecap="round"
                strokeOpacity={0.35 + random(`bs-o-${i}`) * 0.55}
              />
            );
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};

// ───────── 3層雪パーティクル ─────────
type Flake = { x0: number; y0: number; r: number; a: number; vy: number; vx: number; sway: number; ph: number; blur: number };

const SnowField: React.FC<{ t: number; wo: number; anticipation: number; impact: number; isOutro: boolean }> = ({
  t,
  wo,
  anticipation,
  impact,
  isOutro,
}) => {
  const flakes = useMemo<Flake[]>(() => {
    const list: Flake[] = [];
    const specs: Array<[number, [number, number], [number, number], [number, number], number]> = [
      [115, [1.2, 2.5], [0.28, 0.58], [45, 75], 0],
      [62, [2.6, 4.8], [0.45, 0.84], [85, 130], 1],
      [20, [8, 16], [0.14, 0.3], [140, 210], 5],
    ];
    let idx = 0;
    for (const [count, rRange, aRange, vRange, blur] of specs) {
      for (let i = 0; i < count; i++) {
        idx++;
        const u1 = random(`fx-${idx}`);
        const u2 = random(`fy-${idx}`);
        const u3 = random(`fr-${idx}`);
        const u4 = random(`fa-${idx}`);
        const u5 = random(`fv-${idx}`);
        const u6 = random(`fp-${idx}`);
        list.push({
          x0: u1 * W,
          y0: u2 * H,
          r: rRange[0] + u3 * (rRange[1] - rRange[0]),
          a: aRange[0] + u4 * (aRange[1] - aRange[0]),
          vy: vRange[0] + u5 * (vRange[1] - vRange[0]),
          vx: -18 - u3 * 36,
          sway: 14 + u4 * 26,
          ph: u6 * Math.PI * 2,
          blur,
        });
      }
    }
    return list;
  }, []);

  const speedScale = Math.max(0.25, 1 - anticipation * 0.65) + wo * 1.15 + impact * 1.6;
  const windBoost = 1 + wo * 2.4 + impact * 2.5;
  const snowColor = isOutro ? 'rgba(255,255,255,0.92)' : 'rgba(240,248,255,0.95)';

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <filter id="snowBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>
        {flakes.map((f, i) => {
          const x =
            (((f.x0 + f.vx * windBoost * t + Math.sin(t * 0.9 + f.ph) * f.sway) % (W + 80)) + (W + 80)) %
              (W + 80) -
            40;
          const y = (((f.y0 + f.vy * speedScale * t) % (H + 80)) + (H + 80)) % (H + 80) - 40;
          const alpha = clamp01(f.a * (0.75 + wo * 0.45));
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={f.r * (1 + wo * 0.2)}
              fill={snowColor}
              fillOpacity={alpha}
              filter={f.blur > 0 ? 'url(#snowBlur)' : undefined}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

// ───────── 視界の隅で揺れるHUD数値 ─────────
const VisionHud: React.FC<{ t: number; wo: number; glitch: number; isOutro: boolean }> = ({
  t,
  wo,
  glitch,
  isOutro,
}) => {
  const hudOpacity = ramp(t, [
    [0, 0],
    [6.5, 0],
    [8.2, 0.56],
    [264.0, 0.54],
    [271.5, 0],
  ]);

  if (hudOpacity < 0.01) return null;

  const tempJitter = Math.sin(t * 1.7) * 0.1;
  const tempStr = (-1.0 + tempJitter).toFixed(1);

  let radiusStr = '0.02 km';
  if (t < 35) {
    radiusStr = `${interpolate(t, [7, 35], [0.01, 0.12], CLAMP).toFixed(2)} km`;
  } else if (t < T.ch1) {
    radiusStr = `${interpolate(t, [35, T.ch1], [0.12, 0.68], CLAMP).toFixed(2)} km`;
  } else if (t < T.v2) {
    radiusStr = `${interpolate(t, [T.ch1, T.v2], [0.68, 0.98], CLAMP).toFixed(2)} km`;
  } else if (t < 114.5) {
    radiusStr = `${interpolate(t, [T.v2, 114.5], [1.0, 2.0], CLAMP).toFixed(2)} km`;
  } else if (t < T.finalCh) {
    radiusStr = `${interpolate(t, [114.5, T.finalCh], [2.0, 9.8], CLAMP).toFixed(2)} km`;
  } else {
    radiusStr = '∞  WHITEOUT';
  }

  const distVal =
    t < T.outro
      ? interpolate(t, [26, T.outro], [14.8, 1.2], CLAMP)
      : interpolate(t, [T.outro, T.distZero], [1.2, 0.0], CLAMP);
  const distStr = distVal <= 0.005 ? '0.00 m' : `${distVal.toFixed(2)} m`;

  const color = isOutro ? 'rgba(30, 42, 62, 0.72)' : 'rgba(214, 232, 255, 0.78)';
  const dim = isOutro ? 'rgba(40, 56, 78, 0.45)' : 'rgba(165, 198, 238, 0.45)';
  const frame = Math.floor(t * FPS);
  const flick = glitch > 0.2 && random(`hf-${frame}`) > 0.82 ? 0.35 : 1;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: hudOpacity * flick }}>
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 64,
          fontFamily: HUD_FONT,
          fontSize: 16,
          letterSpacing: '0.14em',
          color,
          lineHeight: 1.7,
          textShadow: isOutro ? 'none' : '0 0 12px rgba(130,190,255,0.4)',
        }}
      >
        <div style={{ color: dim, fontSize: 12 }}>
          {glitch > 0.3 ? 'REC // MEMORY_LOG [NOISE]' : 'ENV // WINTER_VISION'}
        </div>
        <div>TEMP&nbsp;&nbsp;&nbsp;{tempStr}°C</div>
        <div>RADIUS&nbsp;{radiusStr}</div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 96,
          right: 64,
          textAlign: 'right',
          fontFamily: HUD_FONT,
          fontSize: 16,
          letterSpacing: '0.14em',
          color,
          lineHeight: 1.7,
          textShadow: isOutro ? 'none' : '0 0 12px rgba(130,190,255,0.4)',
        }}
      >
        <div style={{ color: dim, fontSize: 12 }}>TARGET // KIMI</div>
        <div>
          DIST&nbsp;&nbsp;&nbsp;
          <span style={{ color: distVal <= 0.005 ? '#3b82f6' : color, fontWeight: 700 }}>{distStr}</span>
        </div>
        <div style={{ fontSize: 13, color: dim }}>
          WHITEOUT {Math.round(wo * 100).toString().padStart(3, '0')}%
        </div>
      </div>

      {[
        { top: 82, left: 48, borderTop: `1px solid ${dim}`, borderLeft: `1px solid ${dim}` },
        { top: 82, right: 48, borderTop: `1px solid ${dim}`, borderRight: `1px solid ${dim}` },
        { bottom: 82, left: 48, borderBottom: `1px solid ${dim}`, borderLeft: `1px solid ${dim}` },
        { bottom: 82, right: 48, borderBottom: `1px solid ${dim}`, borderRight: `1px solid ${dim}` },
      ].map((st, idx) => (
        <div key={idx} style={{ position: 'absolute', width: 18, height: 18, ...st }} />
      ))}
    </AbsoluteFill>
  );
};

// ───────── オープニング＆エンディング タイトル ─────────
const TitleCard: React.FC<{ t: number }> = ({ t }) => {
  const introOp = ramp(t, [
    [15.8, 0],
    [17.8, 1],
    [22.8, 1],
    [25.2, 0],
  ]);

  const endOp = ramp(t, [
    [T.endTitle, 0],
    [T.endTitle + 2.2, 1],
    [T.fadeOut, 1],
    [SONG_LEN + 1.5, 0],
  ]);

  if (introOp > 0.01) {
    const fallY = interpolate(t, [15.8, 18.4], [-90, 0], { ...CLAMP, easing: easeOutCubic });
    const driftOutY = interpolate(t, [22.8, 25.2], [0, 60], { ...CLAMP, easing: easeIn });
    const scale = interpolate(t, [15.8, 25.2], [0.97, 1.03], CLAMP);
    return (
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          opacity: introOp,
          pointerEvents: 'none',
        }}
      >
        <div style={{ textAlign: 'center', transform: `translateY(${fallY + driftOutY}px) scale(${scale})` }}>
          <div
            style={{
              fontFamily: JP,
              fontSize: 132,
              fontWeight: 600,
              color: '#f8fbff',
              letterSpacing: '0.18em',
              paddingLeft: '0.18em',
              textShadow: '0 0 42px rgba(190, 225, 255, 0.55), 0 4px 24px rgba(0,0,0,0.45)',
            }}
          >
            白
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: EN,
              fontSize: 28,
              letterSpacing: '0.45em',
              paddingLeft: '0.45em',
              color: 'rgba(225, 238, 255, 0.82)',
            }}
          >
            WHITEOUT
          </div>
          <div
            style={{
              marginTop: 22,
              fontFamily: JP,
              fontSize: 20,
              letterSpacing: '0.32em',
              paddingLeft: '0.32em',
              color: 'rgba(210, 226, 245, 0.65)',
            }}
          >
            六ツ扉
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (endOp > 0.01) {
    const fallY = interpolate(t, [T.endTitle, T.endTitle + 2.5], [-60, 0], { ...CLAMP, easing: easeOutCubic });
    return (
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          opacity: endOp,
          pointerEvents: 'none',
        }}
      >
        <div style={{ textAlign: 'center', transform: `translateY(${fallY}px)` }}>
          <div
            style={{
              fontFamily: JP,
              fontSize: 120,
              fontWeight: 600,
              color: '#1b2433',
              letterSpacing: '0.2em',
              paddingLeft: '0.2em',
              textShadow: '0 0 32px rgba(255,255,255,0.9)',
            }}
          >
            白
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: EN,
              fontSize: 24,
              letterSpacing: '0.42em',
              paddingLeft: '0.42em',
              color: 'rgba(35, 48, 68, 0.72)',
            }}
          >
            WHITEOUT
          </div>
          <div
            style={{
              marginTop: 26,
              fontFamily: JP,
              fontSize: 18,
              letterSpacing: '0.34em',
              paddingLeft: '0.34em',
              color: 'rgba(45, 58, 78, 0.6)',
            }}
          >
            六ツ扉
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};

// ───────── 空から雪のように舞い降りて溶けていくリリックモーション ─────────
const SnowfallChars: React.FC<{
  text: string;
  lineKey: string;
  start: number;
  end: number;
  t: number;
  vertical: boolean;
  windy?: boolean; // サビの吹雪モーション（右上空から斜めに舞い降りる）
  isWhiteoutWord?: boolean;
  isAccentSegment?: boolean;
  isLightBg: boolean;
}> = ({
  text,
  lineKey,
  start,
  end,
  t,
  vertical,
  windy,
  isWhiteoutWord,
  isAccentSegment,
  isLightBg,
}) => {
  const chars = Array.from(text);
  const totalDur = Math.max(0.6, end - start);

  // 1文字ずつ雪が連なって落ちてくる時間設計
  const staggerSpan = isWhiteoutWord ? 0.22 : Math.min(0.9, totalDur * 0.34);
  const fallDur = isWhiteoutWord ? 0.48 : windy ? 0.85 : 1.15;
  const meltDur = isWhiteoutWord ? 0.45 : 0.95;

  return (
    <>
      {chars.map((ch, idx) => {
        if (ch === ' ' || ch === '　') {
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                width: vertical ? undefined : ch === '　' ? '0.65em' : '0.32em',
                height: vertical ? (ch === '　' ? '0.65em' : '0.32em') : undefined,
              }}
            >
              &nbsp;
            </span>
          );
        }

        const seed = `${lineKey}-${idx}`;
        const rDelay = random(`${seed}-d`);
        const rFall = random(`${seed}-f`);
        const rSway = random(`${seed}-s`);
        const rPhase = random(`${seed}-p`);
        const rRot = random(`${seed}-r`);
        const rOut = random(`${seed}-od`);

        const normIdx = chars.length > 1 ? idx / (chars.length - 1) : 0;
        // 縦書きは上から下へ（1文字目から順に雪のように落ちてくる）＋自然なゆらぎ
        const charInStart = start - 0.12 + (normIdx * 0.7 + rDelay * 0.3) * staggerSpan;
        const pIn = interpolate(t, [charInStart, charInStart + fallDur], [0, 1], { ...CLAMP, easing: easeOutCubic });

        // 消えるときも上空から落ちてきた勢いのまま、下へふわりと溶け落ちる
        const charOutStart = end - 0.15 + (normIdx * 0.45 + rOut * 0.55) * 0.38;
        const pOut = interpolate(t, [charOutStart, charOutStart + meltDur], [0, 1], { ...CLAMP, easing: easeIn });

        // 大きく空から舞い降りる！（-220px ~ -380px 上空から降下 → 定着中にゆっくり+18px漂う → +150px ~ +240px 下へ溶け落ちる）
        const startDropY = isWhiteoutWord ? -(110 + rFall * 80) : -(220 + rFall * 160);
        const endDropY = isWhiteoutWord ? 90 + rFall * 60 : 150 + rFall * 90;
        const gentleDriftY = interpolate(t, [start, end], [-10, 14], CLAMP);

        const yPos = (1 - pIn) * startDropY + gentleDriftY + pOut * endDropY;

        // 雪のひらひらした横ゆらぎ（降下中は大きく揺れ、定着時は繊細に呼吸）
        const swayAmp = (1 - pIn) * (34 + rSway * 28) + pOut * (28 + rSway * 22) + 3.2;
        const xSway = Math.sin(t * (1.7 + rSway * 1.2) + rPhase * Math.PI * 2) * swayAmp;

        // 風の横流れ（サビは吹雪なので右上から左下へ大きく流れる）
        const windIn = windy ? 140 + rFall * 110 : 28 + rFall * 28;
        const windOut = windy ? -(160 + rFall * 100) : -(32 + rFall * 26);
        const xWind = (1 - pIn) * windIn + pOut * windOut;

        // わずかな回転（雪の結晶が舞うように）
        const rot = (1 - pIn) * ((rRot - 0.5) * 24) + pOut * ((rRot - 0.5) * 18);

        // 透明度：降り始めは淡く、定着時にくっきり、溶け落ちながら消える
        const opacity = clamp01(pIn * 1.15) * (1 - pOut);
        const blur = (1 - pIn) * (isWhiteoutWord ? 10 : 7) + pOut * 8;
        const scale = 1 + (1 - pIn) * (isWhiteoutWord ? 0.16 : 0.08) - pOut * 0.06;

        const accentExtra: React.CSSProperties = isWhiteoutWord
          ? {
              color: '#ffffff',
              textShadow: '0 4px 28px rgba(8, 18, 36, 0.88), 0 0 42px rgba(185, 226, 255, 0.96)',
            }
          : isAccentSegment
            ? {
                color: isLightBg ? '#1c3b64' : '#d2eeff',
                textShadow: isLightBg
                  ? '0 0 20px rgba(255,255,255,0.98)'
                  : '0 0 28px rgba(145, 215, 255, 0.92)',
              }
            : {};

        const isDigitOrLatin = /[0-9A-Za-z]/.test(ch);
        return (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              opacity,
              textOrientation: vertical && isDigitOrLatin ? 'upright' : undefined,
              transform: `translate(${xWind + xSway}px, ${yPos}px) rotate(${rot}deg) scale(${scale})`,
              filter: blur > 0.18 ? `blur(${blur}px)` : undefined,
              willChange: 'transform, opacity',
              ...accentExtra,
            }}
          >
            {ch}
          </span>
        );
      })}
    </>
  );
};

// 行ごとのシネマティック配置（絵の余白に合わせて縦書き／横書き・位置を自動設計）
interface LinePlacement {
  vertical: boolean;
  windy: boolean;
  container: React.CSSProperties;
  fontSize: number;
  letterSpacing: string;
}

const getLinePlacement = (line: LyricLine, lineIndex: number): LinePlacement => {
  const isFrontScene = line.start >= 198.5 && line.start < 215.5;

  // Intro / Outro 英語ささやき
  if (line.kind === 'whisper') {
    return {
      vertical: false,
      windy: false,
      container: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: '48%',
        transform: 'translateY(-50%)',
        display: 'flex',
        justifyContent: 'center',
      },
      fontSize: 44,
      letterSpacing: '0.28em',
    };
  }

  // サビ頭 WHITEOUT
  if (line.kind === 'whiteout') {
    return {
      vertical: false,
      windy: true,
      container: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: '62%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      },
      fontSize: 38,
      letterSpacing: '0.24em',
    };
  }

  // サビ本文（吹雪に乗って大きく舞い降りる横書き）
  if (line.kind === 'chorus') {
    const lane = lineIndex % 2;
    return {
      vertical: false,
      windy: true,
      container: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: lane === 0 ? 148 : 186,
        display: 'flex',
        justifyContent: 'center',
        padding: '0 100px',
        textAlign: 'center',
      },
      fontSize: 54,
      letterSpacing: '0.2em',
    };
  }

  // ポストコーラス「これは僕の『白』」「それは僕の『白』」→ 1列で美しく縦書き
  if (line.kind === 'solo') {
    const isLastSolo = line.start >= 245;
    return {
      vertical: true,
      windy: false,
      container: {
        position: 'absolute',
        top: '50%',
        left: isLastSolo ? undefined : '44%',
        right: isLastSolo ? '22%' : undefined,
        transform: 'translateY(-50%)',
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        whiteSpace: 'nowrap',
      },
      fontSize: 58,
      letterSpacing: '0.2em',
    };
  }

  // アウトロ（kv-03：左に「君」、右が純白の余白 → 右側の余白に縦書きで雪のように降る！）
  if (line.kind === 'outro') {
    const rightOffsets = ['18%', '27%', '21%', '29%', '19%'];
    const topOffsets = ['14%', '16%', '13%', '18%', '15%'];
    const k = lineIndex % rightOffsets.length;
    const isLong = line.text.length >= 13;
    return {
      vertical: true,
      windy: false,
      container: {
        position: 'absolute',
        top: isLong ? '11%' : topOffsets[k],
        right: rightOffsets[k],
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        whiteSpace: 'nowrap',
      },
      fontSize: isLong ? 40 : 44,
      letterSpacing: isLong ? '0.15em' : '0.2em',
    };
  }

  // Bridge後半（正面を向く「僕」kv-04：左右の余白に交互に縦書きで舞い降りる！）
  if (isFrontScene) {
    const onLeft = lineIndex % 2 === 0;
    const isLong = line.text.length >= 13;
    return {
      vertical: true,
      windy: false,
      container: {
        position: 'absolute',
        top: isLong ? '12%' : '18%',
        left: onLeft ? '17%' : undefined,
        right: onLeft ? undefined : '17%',
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        whiteSpace: 'nowrap',
      },
      fontSize: isLong ? 42 : 48,
      letterSpacing: isLong ? '0.15em' : '0.2em',
    };
  }

  // Aメロ・Bメロ・Bridge前半（kv-01：右に「僕」、左〜中央が広大な冬の空 → 左側の空に縦書きで雪のように降り続ける！）
  const leftLanes = ['17%', '31%', '23%', '38%'];
  const topLanes = ['13%', '16%', '14%', '17%'];
  const laneIdx = lineIndex % leftLanes.length;
  const isLong = line.text.length >= 13;
  return {
    vertical: true,
    windy: line.kind === 'pre',
    container: {
      position: 'absolute',
      top: isLong ? '10%' : topLanes[laneIdx],
      left: leftLanes[laneIdx],
      writingMode: 'vertical-rl',
      textOrientation: 'mixed',
      whiteSpace: 'nowrap',
    },
    fontSize: isLong ? 40 : line.kind === 'pre' ? 46 : 44,
    letterSpacing: isLong ? '0.14em' : '0.18em',
  };
};

export const renderSnowLine = (
  line: LyricLine,
  t: number,
  vertical: boolean,
  windy: boolean,
  isLightBg: boolean,
) => {
  const lineKey = `${line.start.toFixed(2)}`;
  if (!line.accent || !line.text.includes(line.accent)) {
    return (
      <SnowfallChars
        text={line.text}
        lineKey={lineKey}
        start={line.start}
        end={line.end}
        t={t}
        vertical={vertical}
        windy={windy}
        isLightBg={isLightBg}
      />
    );
  }

  const parts = line.text.split(line.accent);
  if (line.kind === 'whiteout') {
    return (
      <>
        <div>
          <SnowfallChars
            text={parts[0]}
            lineKey={`${lineKey}-pre`}
            start={line.start}
            end={line.end}
            t={t}
            vertical={false}
            windy
            isLightBg={isLightBg}
          />
        </div>
        <div
          style={{
            fontSize: 96,
            letterSpacing: '0.24em',
            paddingLeft: '0.24em',
            marginTop: 4,
          }}
        >
          <SnowfallChars
            text={line.accent}
            lineKey={`${lineKey}-wo`}
            start={line.start + 0.06}
            end={line.end}
            t={t}
            vertical={false}
            windy
            isWhiteoutWord
            isLightBg={isLightBg}
          />
        </div>
      </>
    );
  }

  return (
    <>
      {parts[0] && (
        <SnowfallChars
          text={parts[0]}
          lineKey={`${lineKey}-a`}
          start={line.start}
          end={line.end}
          t={t}
          vertical={vertical}
          windy={windy}
          isLightBg={isLightBg}
        />
      )}
      <SnowfallChars
        text={line.accent}
        lineKey={`${lineKey}-b`}
        start={line.start + 0.14}
        end={line.end}
        t={t}
        vertical={vertical}
        windy={windy}
        isAccentSegment
        isLightBg={isLightBg}
      />
      {parts.slice(1).join(line.accent) && (
        <SnowfallChars
          text={parts.slice(1).join(line.accent)}
          lineKey={`${lineKey}-c`}
          start={line.start + 0.24}
          end={line.end}
          t={t}
          vertical={vertical}
          windy={windy}
          isLightBg={isLightBg}
        />
      )}
    </>
  );
};

const LyricLayer: React.FC<{ t: number; isOutro: boolean }> = ({ t, isOutro }) => {
  // 降り始め〜溶け落ちの余韻まで表示（前の行が溶け落ちる隣で次の行が舞い降りる！）
  const activeEntries = LYRICS.map((line, idx) => ({ line, idx })).filter(
    ({ line }) => t >= line.start - 0.18 && t <= line.end + 1.35,
  );
  if (activeEntries.length === 0) return null;

  const frame = Math.floor(t * FPS);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {activeEntries.map(({ line, idx }) => {
        const isLightBg = isOutro && line.kind !== 'whiteout';
        const isGlitchMoment = line.kind === 'bridge' && t < 196.0 && random(`lg-${frame}`) > 0.84;
        const placement = getLinePlacement(line, idx);

        const textStyle: React.CSSProperties = {
          fontFamily:
            line.kind === 'whisper' || line.kind === 'whiteout'
              ? EN
              : isGlitchMoment
                ? GLITCH_FONT
                : JP,
          fontSize: placement.fontSize,
          lineHeight: 1.5,
          letterSpacing: placement.letterSpacing,
          color: isLightBg ? '#182230' : '#f5f9ff',
          textShadow: isLightBg
            ? '0 0 24px rgba(255,255,255,0.98), 0 2px 10px rgba(255,255,255,0.85)'
            : '0 2px 26px rgba(4, 10, 22, 0.92), 0 0 20px rgba(175, 218, 255, 0.42)',
        };

        return (
          <div key={line.start} style={placement.container}>
            <div style={textStyle}>
              {renderSnowLine(line, t, placement.vertical, placement.windy, isLightBg)}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ───────── メインコンポジション ─────────
// visualOnly: ショート用。絵・雪・ホワイトアウトだけ描き、音・歌詞・HUD・タイトル・上下バー・冒頭/末尾フェードは出さない
export const Shiro: React.FC<{ visualOnly?: boolean }> = ({ visualOnly = false }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  const wo = whiteoutAt(t);
  const anticipation = chorusAnticipationAt(t);
  const impact = chorusImpactAt(t);
  const subFlash = subFlashAt(t);
  const mist = mistTransitionAt(t);
  const glitch = glitchAt(t);
  const isOutro = t >= 247.5;

  const barHeight = 64;
  const barColor = isOutro ? 'rgba(245, 248, 252, 0.78)' : 'rgba(5, 8, 14, 0.92)';

  const introFade = interpolate(t, [0, 2.2], [1, 0], CLAMP);
  const endFade = interpolate(t, [SONG_LEN - 0.5, SONG_LEN + 2.0], [0, 1], CLAMP);

  return (
    <AbsoluteFill style={{ backgroundColor: '#06090f', overflow: 'hidden' }}>
      {!visualOnly && <Audio src={AUDIO_SRC} />}

      {/* 背景キービジュアル＆ドラマチック転換 */}
      <VisualStage t={t} wo={wo} anticipation={anticipation} impact={impact} mist={mist} glitch={glitch} />

      {/* 3層雪パーティクル */}
      <SnowField t={t} wo={wo} anticipation={anticipation} impact={impact} isOutro={isOutro} />

      {/* 視界の隅で揺れるHUD */}
      {!visualOnly && <VisionHud t={t} wo={wo} glitch={glitch} isOutro={isOutro} />}

      {/* 空から雪のように舞い降りるリリックモーション */}
      {!visualOnly && <LyricLayer t={t} isOutro={isOutro} />}

      {/* オープニング＆エンディングタイトル */}
      {!visualOnly && <TitleCard t={t} />}

      {/* サビ突入のホワイトアウト爆発 */}
      <WhiteoutBurst impact={impact} subFlash={subFlash} />

      {!visualOnly && (
        <>
      {/* シネマスコープ上下バー */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: barHeight,
          backgroundColor: barColor,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: barHeight,
          backgroundColor: barColor,
          pointerEvents: 'none',
        }}
      />

      {/* 冒頭暗転フェードイン */}
      {introFade > 0.005 && (
        <AbsoluteFill style={{ backgroundColor: '#000000', opacity: introFade, pointerEvents: 'none' }} />
      )}

      {/* 末尾の純白フェードアウト */}
      {endFade > 0.005 && (
        <AbsoluteFill style={{ backgroundColor: '#ffffff', opacity: endFade, pointerEvents: 'none' }} />
      )}
        </>
      )}
    </AbsoluteFill>
  );
};

export { SHIRO_DURATION };

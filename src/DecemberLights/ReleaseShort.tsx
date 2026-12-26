import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { beatPulse, clamp01, FPS, mulberry32 } from './data';
import envData from './short-env.json';

// December Lights — リリース当日用 ドラマチック宣伝ショート（縦 1080x1920・揺れゼロ版）
// 構成：Pre-Chorusの静かな溜め（フルスクリーン瞳アップ）→ サビ爆発（閃光＋黒帯オープン＋ジャケ展開＋光の帯＋吹雪＆玉ボケ＋音圧ウェーブ）

const W = 1080;
const H = 1920;

const JP = "'DL Shippori', 'Noto Serif CJK JP', serif";
const EN_ITALIC = "'DL Cormorant Italic', 'DL Shippori', serif";
const EN = "'DL Cormorant', 'DL Shippori', serif";

const fontHandle = typeof window !== 'undefined' ? delayRender('DecemberLights ReleaseShort fonts') : null;
if (typeof window !== 'undefined') {
  const faces = [
    new FontFace('DL Shippori', `url(${staticFile('fonts/ShipporiMincho-SemiBold.ttf')})`),
    new FontFace('DL Cormorant Italic', `url(${staticFile('fonts/CormorantGaramond-Italic-VF.ttf')})`),
    new FontFace('DL Cormorant', `url(${staticFile('fonts/CormorantGaramond-VF.ttf')})`),
  ];
  Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))))
    .catch((e) => console.error(e))
    .finally(() => fontHandle !== null && continueRender(fontHandle));
}

export type DecemberLightsShortProps = {
  from: number;
  to: number;
  textless?: boolean;
};

// 1:13.2（「手を振ってる 気がした」の静かな溜め）→ 1:17.98 サビ爆発 → 1:41.2（28.0秒）
export const DL_SHORT_RELEASE: DecemberLightsShortProps = {
  from: 73.2,
  to: 101.2,
};

const DROP_SEC = 77.98;

export const dlShortFrames = (p: DecemberLightsShortProps) => Math.round((p.to - p.from) * FPS);

type ShortLyric = {
  start: number;
  end: number;
  lines: string[];
  isEnglish?: boolean;
  isPre?: boolean;
};

const SHORT_LYRICS: ShortLyric[] = [
  {
    start: 73.5,
    end: 77.65,
    lines: ['手を振ってる　気がした'],
    isPre: true,
  },
  {
    start: 77.98,
    end: 82.8,
    lines: ['Shine on, December lights,', 'take me back tonight'],
    isEnglish: true,
  },
  {
    start: 83.0,
    end: 87.8,
    lines: ['凍えた指先　温めながら'],
  },
  {
    start: 87.98,
    end: 92.3,
    lines: ['理由もなく　走った夜を'],
  },
  {
    start: 92.5,
    end: 96.8,
    lines: ['覚えてるよ　今もずっと'],
  },
  {
    start: 96.98,
    end: 101.2,
    lines: ['Hold on, December lights,', 'never fade away'],
    isEnglish: true,
  },
];

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const audioEnergyAt = (songSec: number): number => {
  const idx = Math.round((songSec - envData.startSec) * envData.fps);
  const clamped = Math.max(0, Math.min(envData.values.length - 1, idx));
  return envData.values[clamped] ?? 0.5;
};

type Particle = {
  x0: number;
  y0: number;
  r: number;
  vy: number;
  vx: number;
  wobbleAmp: number;
  wobbleFreq: number;
  phase: number;
  opacity: number;
  kind: 'snow' | 'spark' | 'bokeh';
};

const DramaticParticles: React.FC<{ lt: number; energy: number; chorusMix: number; pulse: number }> = ({
  lt,
  energy,
  chorusMix,
  pulse,
}) => {
  const particles = useMemo<Particle[]>(() => {
    const rng = mulberry32(20261218);
    const items: Particle[] = [];
    for (let i = 0; i < 72; i++) {
      items.push({
        x0: rng() * W,
        y0: rng() * H,
        r: 1.8 + rng() * 4.2,
        vy: 60 + rng() * 115,
        vx: -28 + rng() * 56,
        wobbleAmp: 14 + rng() * 28,
        wobbleFreq: 0.6 + rng() * 1.2,
        phase: rng() * Math.PI * 2,
        opacity: 0.3 + rng() * 0.55,
        kind: 'snow',
      });
    }
    for (let i = 0; i < 36; i++) {
      items.push({
        x0: rng() * W,
        y0: rng() * H,
        r: 2.2 + rng() * 5.0,
        vy: 65 + rng() * 115,
        vx: -22 + rng() * 44,
        wobbleAmp: 18 + rng() * 32,
        wobbleFreq: 0.65 + rng() * 1.1,
        phase: rng() * Math.PI * 2,
        opacity: 0.45 + rng() * 0.5,
        kind: 'spark',
      });
    }
    for (let i = 0; i < 18; i++) {
      items.push({
        x0: rng() * W,
        y0: rng() * H,
        r: 22 + rng() * 52,
        vy: 30 + rng() * 54,
        vx: -24 + rng() * 48,
        wobbleAmp: 22 + rng() * 38,
        wobbleFreq: 0.35 + rng() * 0.6,
        phase: rng() * Math.PI * 2,
        opacity: 0.12 + rng() * 0.22,
        kind: 'bokeh',
      });
    }
    return items;
  }, []);

  const speedMul = 0.65 + chorusMix * 0.85;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {particles.map((p, i) => {
        if (p.kind === 'spark' && chorusMix < 0.02) return null;
        const tEff = lt * speedMul;
        const yRaw = p.y0 + p.vy * tEff;
        const y = (((yRaw % (H + 200)) + (H + 200)) % (H + 200)) - 100;
        const xRaw = p.x0 + p.vx * tEff + Math.sin(lt * p.wobbleFreq + p.phase) * p.wobbleAmp;
        const x = (((xRaw % (W + 200)) + (W + 200)) % (W + 200)) - 100;

        let op = p.opacity;
        if (p.kind === 'spark') {
          op *= chorusMix * (0.65 + pulse * 0.45 + energy * 0.25);
        } else if (p.kind === 'bokeh') {
          op *= 0.55 + chorusMix * 0.6 + pulse * 0.35;
        }

        const bg =
          p.kind === 'snow'
            ? 'rgba(235, 245, 255, 1)'
            : p.kind === 'spark'
              ? 'radial-gradient(circle, rgba(255,244,205,1) 0%, rgba(255,204,112,0.7) 55%, rgba(255,190,90,0) 100%)'
              : i % 3 === 0
                ? 'radial-gradient(circle, rgba(165,215,255,0.85) 0%, rgba(120,185,255,0.3) 55%, rgba(120,185,255,0) 100%)'
                : 'radial-gradient(circle, rgba(255,232,175,0.95) 0%, rgba(255,198,105,0.42) 55%, rgba(255,198,105,0) 100%)';

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - p.r,
              top: y - p.r,
              width: p.r * 2,
              height: p.r * 2,
              borderRadius: '50%',
              background: bg,
              opacity: Math.min(1, op),
              boxShadow:
                p.kind === 'spark'
                  ? '0 0 12px rgba(255, 215, 130, 0.85)'
                  : p.kind === 'snow' && p.r > 3.8
                    ? '0 0 8px rgba(210, 232, 255, 0.65)'
                    : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const AudioWaveBar: React.FC<{ songSec: number; chorusMix: number }> = ({ songSec, chorusMix }) => {
  if (chorusMix < 0.02) return null;
  const bars = 29;
  const center = (bars - 1) / 2;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 1270,
        height: 44,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        opacity: chorusMix * 0.88,
        pointerEvents: 'none',
      }}
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const dist = Math.abs(idx - center) / center;
        const tOffset = (idx - center) * 0.035;
        const e = audioEnergyAt(songSec + tOffset);
        const wave = 0.5 + 0.5 * Math.sin(songSec * 9.5 + idx * 0.65);
        const h = Math.max(4, (6 + e * 32 * (0.45 + 0.55 * wave)) * (1 - dist * 0.68));
        return (
          <div
            key={idx}
            style={{
              width: 4,
              height: h,
              borderRadius: 99,
              background: 'linear-gradient(180deg, rgba(255,244,210,0.95) 0%, rgba(255,204,116,0.75) 100%)',
              boxShadow: '0 0 10px rgba(255, 210, 128, 0.6)',
            }}
          />
        );
      })}
    </div>
  );
};

const LyricsLayer: React.FC<{ songSec: number; chorusMix: number }> = ({ songSec, chorusMix }) => {
  const active = SHORT_LYRICS.filter((l) => songSec >= l.start - 0.22 && songSec <= l.end + 0.38);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {active.map((line) => {
        const fadeIn = interpolate(songSec, [line.start - 0.2, line.start + 0.3], [0, 1], {
          ...CLAMP,
          easing: Easing.out(Easing.cubic),
        });
        const fadeOut = interpolate(songSec, [line.end - 0.14, line.end + 0.34], [1, 0], {
          ...CLAMP,
          easing: Easing.in(Easing.quad),
        });
        const opacity = fadeIn * fadeOut;
        const rise = (1 - fadeIn) * 24;
        const spread = line.isEnglish
          ? interpolate(songSec, [line.start - 0.15, line.start + 0.55], [0.16, 0.035], {
              ...CLAMP,
              easing: Easing.out(Easing.cubic),
            })
          : 0.13;
        const scale = line.isEnglish
          ? interpolate(songSec, [line.start - 0.15, line.start + 0.45], [1.07, 1.0], {
              ...CLAMP,
              easing: Easing.out(Easing.cubic),
            })
          : 1;

        const top = line.isPre ? 1400 : 1322;

        return (
          <div
            key={line.start}
            style={{
              position: 'absolute',
              left: 48,
              right: 48,
              top,
              height: 210,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              opacity,
              transform: `translateY(${rise}px) scale(${scale})`,
              fontFamily: line.isEnglish ? EN_ITALIC : JP,
              fontSize: line.isEnglish ? 62 : line.isPre ? 58 : 54,
              lineHeight: line.isEnglish ? 1.2 : 1.45,
              letterSpacing: `${spread}em`,
              color: line.isEnglish ? '#fff6e0' : '#f4f8ff',
              textShadow: line.isEnglish
                ? '0 6px 32px rgba(4, 8, 22, 0.98), 0 0 34px rgba(255, 208, 120, 0.72)'
                : `0 5px 28px rgba(4, 8, 22, 0.96), 0 0 ${18 + chorusMix * 12}px rgba(175, 215, 255, 0.5)`,
            }}
          >
            {line.lines.map((t, i) => (
              <div key={i}>{t}</div>
            ))}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const DecemberLightsReleaseShort: React.FC<DecemberLightsShortProps> = ({ from, to, textless = false }) => {
  const localFrame = useCurrentFrame();
  const startFrame = Math.round(from * FPS);
  const songSec = (startFrame + localFrame) / FPS;
  const lt = localFrame / FPS;
  const len = to - from;

  const pulse = beatPulse(songSec);
  const energy = audioEnergyAt(songSec);

  const fadeIn = clamp01(lt / 0.45);
  const fadeOut = 1 - clamp01((lt - (len - 0.8)) / 0.8);

  // 静→動のドラマチック切替（77.98s で滑らかに一気に解放・画面揺れゼロ）
  const chorusMix = interpolate(songSec, [DROP_SEC - 0.08, DROP_SEC + 0.55], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.exp),
  });

  // 溜め区間（73.2〜77.98s）のジワジワ寄るズーム
  const preZoom = interpolate(songSec, [from, DROP_SEC], [1.14, 1.3], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  // サビ解放時の眩しいフラッシュ（揺らさず光だけでドラマチックに）
  const dropFlash =
    interpolate(songSec, [DROP_SEC - 0.06, DROP_SEC + 0.05, DROP_SEC + 0.72], [0, 0.72, 0], CLAMP) +
    interpolate(songSec, [78.94, 79.02, 79.45], [0, 0.24, 0], CLAMP);

  // ジャケカードの展開（文字なしSuno版は画面ど真ん中に配置して美しく）
  const cardWidth = interpolate(chorusMix, [0, 1], [W + 40, textless ? 920 : 864], CLAMP);
  const cardHeight = interpolate(chorusMix, [0, 1], [H + 40, textless ? 920 : 864], CLAMP);
  const cardTop = interpolate(chorusMix, [0, 1], [-20, textless ? (H - 920) / 2 : 386], CLAMP);
  const cardLeft = (W - cardWidth) / 2;
  const cardRadius = interpolate(chorusMix, [0, 1], [0, 24], CLAMP);

  // ジャケ内のズームは一切揺らさず、なめらかにゆっくり引くだけ
  const chorusImgScale = interpolate(songSec, [DROP_SEC, to], [1.05, 1.0], CLAMP);
  const imgScale = interpolate(chorusMix, [0, 1], [preZoom, chorusImgScale], CLAMP);

  // 斜めに走るシマー光沢（5.5秒おきにキラッと横切る）
  const shimmerCycle = (((lt - 4.8) % 5.5) + 5.5) % 5.5;
  const shimmerPos = interpolate(shimmerCycle, [0, 1.3], [-45, 145], CLAMP);
  const shimmerOp = chorusMix * interpolate(shimmerCycle, [0, 0.65, 1.3], [0, 0.36, 0], CLAMP);

  // ラスト5秒だけ枠なしでさりげなく配信案内を添える
  const ctaAppear = interpolate(lt, [len - 5.2, len - 4.2], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });

  const headerOp = interpolate(songSec, [from, from + 0.7], [0, 1], CLAMP);

  const volume = (f: number) => {
    const s = f / FPS;
    return clamp01(s / 0.25) * (1 - clamp01((s - (len - 0.85)) / 0.85));
  };

  const jacketSrc = staticFile('december-lights/jacket_short_1200.jpg');

  return (
    <AbsoluteFill style={{ backgroundColor: '#050814', overflow: 'hidden' }}>
      {!textless && (
        <Audio src={staticFile('december-lights/december-lights.wav')} startFrom={startFrame} volume={volume} />
      )}

      <AbsoluteFill style={{ opacity: fadeIn * fadeOut }}>
        {/* 背景：深くぼかしたジャケ＋音圧で静かに明滅する冬の夜空 */}
        <AbsoluteFill
          style={{
            transform: `scale(${1.65 + lt * 0.004})`,
            filter: `blur(24px) brightness(${0.38 + chorusMix * 0.16 + pulse * 0.06}) saturate(${1.05 + chorusMix * 0.3})`,
          }}
        >
          <Img src={jacketSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>

        {/* ミッドナイトブルー＆ビネット */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(4,7,20,0.8) 0%, rgba(7,12,30,0.26) 28%, rgba(7,12,30,0.34) 68%, rgba(4,7,18,0.94) 100%)',
          }}
        />

        {/* サビで斜めに差し込むドラマチックなゴッドレイ（光の帯） */}
        {chorusMix > 0.01 && (
          <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden', opacity: chorusMix * (0.48 + pulse * 0.22) }}>
            <div
              style={{
                position: 'absolute',
                left: -260 + Math.sin(lt * 0.35) * 70,
                top: -220,
                width: 760,
                height: 2200,
                transform: 'rotate(24deg)',
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,218,140,0.06) 22%, rgba(255,232,175,0.28) 50%, rgba(255,218,140,0.06) 78%, transparent 100%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: -240 + Math.cos(lt * 0.3) * 60,
                top: -180,
                width: 600,
                height: 2100,
                transform: 'rotate(-20deg)',
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(150,205,255,0.05) 25%, rgba(165,215,255,0.2) 50%, rgba(150,205,255,0.05) 75%, transparent 100%)',
              }}
            />
          </AbsoluteFill>
        )}

        {/* メインビジュアル：溜めではフルスクリーン瞳アップ → サビでジャケカードへ滑らかに解放（揺れなし） */}
        <div
          style={{
            position: 'absolute',
            left: cardLeft,
            top: cardTop,
            width: cardWidth,
            height: cardHeight,
            borderRadius: cardRadius,
            overflow: 'hidden',
            boxShadow:
              chorusMix > 0.05
                ? `0 34px 96px rgba(0, 0, 0, 0.8), 0 0 ${44 + pulse * 48 + energy * 20}px rgba(255, 208, 120, ${(0.28 + pulse * 0.28) * chorusMix})`
                : undefined,
            border: chorusMix > 0.05 ? `1.5px solid rgba(255, 232, 180, ${0.48 * chorusMix})` : undefined,
          }}
        >
          <Img
            src={jacketSrc}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${imgScale})`,
              filter: `brightness(${0.78 + chorusMix * 0.25 + pulse * 0.05}) contrast(${1.06 + chorusMix * 0.04}) saturate(${0.88 + chorusMix * 0.22})`,
            }}
          />
          <AbsoluteFill
            style={{
              background: 'radial-gradient(circle at 50% 44%, transparent 32%, rgba(5, 10, 28, 0.72) 100%)',
              opacity: 1 - chorusMix * 0.75,
              pointerEvents: 'none',
            }}
          />
          {shimmerOp > 0.01 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(118deg, transparent ${shimmerPos - 18}%, rgba(255, 244, 214, ${shimmerOp}) ${shimmerPos}%, transparent ${shimmerPos + 18}%)`,
                pointerEvents: 'none',
              }}
            />
          )}
        </div>

        {/* 溜め区間のシネスコ上下レターボックス（サビでスッと開く） */}
        {chorusMix < 0.99 && (
          <>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                height: 210 * (1 - chorusMix),
                background: '#04060e',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 210 * (1 - chorusMix),
                background: '#04060e',
                pointerEvents: 'none',
              }}
            />
          </>
        )}

        {/* 雪＆上昇スパーク＆玉ボケパーティクル */}
        <DramaticParticles lt={lt} energy={energy} chorusMix={chorusMix} pulse={pulse} />

        {/* 上部：タイトル＆アーティスト（広告感を消して作品クレジットのみ） */}
        {!textless && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: interpolate(chorusMix, [0, 1], [260, 146], CLAMP),
              textAlign: 'center',
              color: '#fff9ef',
              opacity: headerOp,
            }}
          >
            <div
              style={{
                fontFamily: EN_ITALIC,
                fontSize: interpolate(chorusMix, [0, 1], [88, 102], CLAMP),
                lineHeight: 1.04,
                letterSpacing: '0.03em',
                textShadow: `0 4px 30px rgba(4, 8, 22, 0.95), 0 0 ${24 + chorusMix * 26 + pulse * 18}px rgba(255, 212, 128, ${0.35 + chorusMix * 0.35})`,
              }}
            >
              December Lights
            </div>
            <div
              style={{
                fontFamily: JP,
                fontSize: 33,
                letterSpacing: '0.52em',
                paddingLeft: '0.52em',
                marginTop: 12,
                color: 'rgba(235, 242, 255, 0.9)',
                textShadow: '0 2px 18px rgba(4, 8, 22, 0.9)',
              }}
            >
              六ツ扉
            </div>
          </div>
        )}

        {/* 音圧連動ゴールド・ウェーブバー */}
        {!textless && <AudioWaveBar songSec={songSec} chorusMix={chorusMix} />}

        {/* 歌詞レイヤー */}
        {!textless && <LyricsLayer songSec={songSec} chorusMix={chorusMix} />}

        {/* 下部：ラスト5秒だけ枠なしでさりげなく1行 */}
        {!textless && ctaAppear > 0.005 && (
          <div
            style={{
              position: 'absolute',
              left: 60,
              right: 60,
              bottom: 215,
              textAlign: 'center',
              opacity: ctaAppear * 0.86,
              transform: `translateY(${(1 - ctaAppear) * 14}px)`,
              fontFamily: JP,
              fontSize: 28,
              letterSpacing: '0.16em',
              color: 'rgba(255, 240, 210, 0.92)',
              textShadow: '0 2px 18px rgba(4, 8, 22, 0.95)',
              pointerEvents: 'none',
            }}
          >
            Spotify · Apple Music ほか配信中
          </div>
        )}

        {/* サビ爆発の眩しいシャンパンゴールド閃光 */}
        {dropFlash > 0.005 && (
          <AbsoluteFill
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(255, 248, 225, 0.95) 0%, rgba(255, 214, 136, 0.55) 45%, rgba(255, 196, 100, 0.12) 85%, transparent 100%)',
              opacity: Math.min(1, dropFlash),
              pointerEvents: 'none',
            }}
          />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

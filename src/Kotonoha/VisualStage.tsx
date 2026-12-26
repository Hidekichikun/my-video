import React from 'react';
import { AbsoluteFill, Img, Loop, OffthreadVideo, random, Sequence, useVideoConfig } from 'remotion';
import { KOTONOHA_ASSETS, KOTONOHA_FPS } from './assets';
import {
  chorusTime,
  cinders,
  Lacquer,
  dynamics,
  ease,
  fireColor,
  fireGold,
  HallAsh,
  MaskAsh,
  soloStart,
  springHall,
  timing,
  WeepingMask,
  type StageProps,
} from './Effects';
import { Flame } from './Flame';

const { exterior, layers, masks, stills, video } = KOTONOHA_ASSETS;
const cover: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
};
const sin = Math.sin;
const hold = (t: number, a: number, b: number, c: number, d: number) =>
  ease(t, a, b) * (1 - ease(t, c, d));

// 姫と大きな面が二重写しになる時間を短くする
const crisp = (v: number) => ease(v, 0.22, 0.78);

const Plate: React.FC<{
  src: string;
  opacity?: number;
  scale?: number;
  x?: number;
  y?: number;
  style?: React.CSSProperties;
}> = ({ src, opacity = 1, scale = 1, x = 0, y = 0, style }) =>
  opacity <= 0.001 ? null : (
    <Img
      src={src}
      style={{ ...cover, opacity, transform: `translate(${x}px,${y}px) scale(${scale})`, ...style }}
    />
  );

const Motion: React.FC<{
  src: string;
  opacity: number;
  start?: number;
  scale?: number;
  style?: React.CSSProperties;
}> = ({ src, opacity, start = 0, scale = 1, style }) => {
  const { fps } = useVideoConfig();
  if (opacity <= 0.01) return null;
  return (
    <AbsoluteFill
      style={{ opacity, mixBlendMode: 'screen', transform: `scale(${scale})`, ...style }}
    >
      <Sequence from={Math.round(start * fps)} layout="none">
        <Loop durationInFrames={Math.round((236 / 30) * fps)} layout="none">
          <OffthreadVideo muted src={src} style={cover} />
        </Loop>
      </Sequence>
    </AbsoluteFill>
  );
};

// The exterior cutouts are portrait canvases (1530 × 2720). Recompose each
// depth plane for widescreen, preserving the moon's aspect and the roof's sill.
const Palace: React.FC<{ t: number; travel: number; clearing?: number }> = ({
  t,
  travel,
  clearing = 0,
}) => {
  const pan = 2 * travel - 1;
  const drift = sin(t * 0.106);
  const glow = 0.74 + 0.13 * sin(t * 1.55) + 0.06 * sin(3.07 * t);
  return (
    <AbsoluteFill style={{ transform: `scale(${1.025 + 0.076 * travel})` }}>
      <Img
        src={exterior.sky}
        style={{
          position: 'absolute',
          maxWidth: 'none',
          left: -45,
          top: -365,
          width: 2010,
          height: 1950,
        }}
      />
      <Img
        src={exterior.moon}
        style={{ position: 'absolute', width: 940, left: 319 - 6 * pan, top: -62 + pan * 4 }}
      />
      <Img
        src={exterior.clouds}
        style={{
          position: 'absolute',
          width: 2240,
          maxWidth: 'none',
          height: 1970,
          left: -160 + 98 * drift + 140 * clearing,
          top: -144 + 8 * sin(t * 0.2),
          opacity: 0.88 - 0.7 * clearing,
        }}
      />
      <Img
        src={exterior.mountains}
        style={{
          position: 'absolute',
          width: 2010,
          maxWidth: 'none',
          height: 2040,
          left: -45 + 14 * pan,
          top: -327,
          maskImage: 'linear-gradient(black 62%,transparent 69%)',
        }}
      />
      <Img
        src={exterior.mist}
        style={{
          position: 'absolute',
          width: 2100,
          maxWidth: 'none',
          height: 2040,
          left: -90 + 42 * sin(0.147 * t),
          top: -331 + 11 * sin(0.319 * t),
          opacity: 0.52 + 0.13 * drift,
        }}
      />
      <AbsoluteFill
        style={{ transform: `translateX(${28 * pan}px) scale(1.034)`, transformOrigin: '50% 100%' }}
      >
        <Img
          src={exterior.building}
          style={{ position: 'absolute', width: 1920, height: 2160, bottom: 0 }}
        />
        <Img
          src={exterior.windowLight}
          style={{
            position: 'absolute',
            width: 565,
            left: 886,
            top: 217,
            opacity: glow,
            mixBlendMode: 'screen',
          }}
        />
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse 145px 95px at 65.5% 83.7%, #ff681449, transparent)',
            opacity: glow,
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Keep the glow and the reflections anchored to the two banks of shoji.
export const Temple: React.FC<{ t: number; push: number; red: number; dim?: number }> = ({
  t,
  push,
  red,
  dim = 1,
}) => (
  <AbsoluteFill style={{ opacity: dim, transform: `scale(${1.015 + push * 0.19})` }}>
    <Plate src={stills.bgIndoor} style={{ filter: 'saturate(0.76) brightness(0.81) blur(2px)' }} />
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(ellipse 225px 310px at 26% 61%, #fc78234a, transparent), radial-gradient(ellipse 225px 310px at 74% 61%, #fc78234a, transparent)',
        opacity: 0.65 + 0.1 * sin(2.6 * t) + 0.045 * sin(7.8 * t),
        mixBlendMode: 'screen',
      }}
    />
    <AbsoluteFill style={{ background: 'linear-gradient(#1524514d, #07051b18 66%, #04051780)' }} />
    <AbsoluteFill
      style={{
        opacity: red,
        background:
          'radial-gradient(ellipse 51% 72% at 54% 59%, #d31127aa, #63001b70 53%, transparent 96%)',
        mixBlendMode: 'screen',
      }}
    />
  </AbsoluteFill>
);

// Work in the cutouts' native 2720 × 1530 space. The ears and neck extend
// beyond the face bounds. Register the eyes at (1359, 540) and chin at y ≈ 666.
const wornMasks = {
  koomote: { src: masks.koomoteWorn, left: 1277, top: 416, width: 164, height: 244 },
  // The tear plate includes transparent margins. Eyes (543,590), chin y=1330.
  tear: { src: masks.koomoteTear, left: 1250.4, top: 440.88, width: 217, height: 243.6 },
  // 530 × 723. The eyes are at (275, 385), well below the horn tips.
  hannya: { src: masks.hannyaWood, left: 1249, top: 386, width: 212, height: 289.2 },
};

type MaskSlice = { angry: boolean; clipPath?: string; dx?: number };
const calmMask: MaskSlice[] = [{ angry: false }];
const demonMask: MaskSlice[] = [{ angry: true }];

const maskExposure = (t: number): MaskSlice[] => {
  const frame = Math.round(t * KOTONOHA_FPS);
  // Cuts are percentages of the wider plate. Odd bands are Hannya, even bands
  // are Ko-omote. Clip in canvas space so jitter never moves a shared boundary.
  const slice = (cuts: number[], shift: number, allHannya = false) => {
    const { left, width } = wornMasks.hannya;
    const edges = [0, ...cuts, 100].map((p) => left + (width * p) / 100);
    return edges.slice(1).map((right, i) => ({
      angry: allHannya || i % 2 === 1,
      clipPath: `inset(0 ${2720 - right}px 0 ${edges[i]}px)`,
      dx: (frame + i) % 2 === 0 ? shift : -shift,
    }));
  };

  // 10-stage escalating digital vertical-strip intrusions across Verse 2 -> Pre-Chorus 2 (97.4% calm Ko-omote).
  // Early Verse 2: fleeting 2f intrusions (18% -> 22% -> 25%)
  if (frame >= 4291 && frame <= 4292) return slice([18, 24, 52, 58, 76, 82], 3); // 18% (嘘をひとひら)
  if (frame >= 4415 && frame <= 4416) return slice([6, 11, 28, 34, 47, 51, 66, 73], 3); // 22% (望まぬように)
  if (frame >= 4540 && frame <= 4541) return slice([12, 19, 36, 43, 62, 68, 81, 86], 4); // 25% (覚えたままに)
  // Late Verse 2: 3f intrusions (30% -> 32% -> 45%)
  if (frame >= 4671 && frame <= 4673) return slice([10, 18, 33, 40, 56, 65, 84, 90], 4); // 30% (優しい人と)
  if (frame >= 4736 && frame <= 4738) return slice([24, 32, 41, 46, 60, 70, 91, 98], 5); // 32% (何かが静かに)
  if (frame >= 4860 && frame <= 4862) return slice([8, 21, 31, 44, 55, 67, 79, 86], 5); // 45% (どれも私の声)
  // Pre-Chorus 2: accelerating double-stutters ("ブブッ") with 1f calm snap-back inside each stutter
  if (frame === 4926 || frame === 4927) return slice([5, 19, 26, 42, 50, 65, 74, 84], 6); // 55% (くるり くるり)
  if (frame === 4929) return slice([9, 25, 32, 49, 57, 71, 80, 88], 6); // 55% second pulse
  if (frame === 5022 || frame === 5023) return slice([3, 11, 17, 39, 45, 61, 66, 82, 91, 99], 6); // 70% (紅が滴る)
  if (frame === 5025 || frame === 5026) return slice([4, 20, 27, 50, 55, 76, 84, 94], 7); // 70% second pulse
  if (frame === 5114 || frame === 5115) return slice([2, 24, 28, 52, 57, 79, 84, 97], 7); // 80% (胸の奥で)
  if (frame === 5117 || frame === 5118) return slice([3, 21, 26, 48, 53, 77, 81, 98], 7); // 80% second pulse
  if (frame === 5176 || frame === 5177) return slice([2, 28, 31, 60, 64, 93], 8); // 88% (腐ってゆく)
  if (frame === 5179) return slice([4, 33, 36, 66, 70, 96], 8); // 88% second pulse
  // Final snap right before Chorus 2: 5f 100% Hannya -> 2f fleeting calm Ko-omote (5230–5231) -> 5232 Chorus 2 Hannya lock
  if (frame >= 5225 && frame <= 5229) {
    const shift = [8, 6, 4, 3, 0][frame - 5225];
    return shift ? slice([12, 27, 33, 46, 55, 72, 78, 89], shift, true) : demonMask;
  }
  // 5230–5231 stay calm until MaskChorus takes over at 5232.
  return calmMask;
};

const WornMask: React.FC<{ t: number; slices: MaskSlice[]; horns?: boolean }> = ({
  t,
  slices,
  horns = false,
}) => {
  const light = t < 130.12 ? 0.68 : 0.51 + 0.22 * hold(t, 166.34, 167.2, 169.5, 170.46);
  // Only the two projecting tips come forward through the hair. Feather the roots.
  const tips =
    'path("M5 0 H22 Q9 46 59 78 L51 103 Q6 80 5 0 M191 0 H211 Q212 78 163 103 L158 80 Q207 48 191 0")';
  return (
    <>
      {slices.map(({ angry, clipPath, dx }, i) => {
        if (horns && !angry) return null;
        const { src, ...bounds } = angry ? wornMasks.hannya : wornMasks.koomote;
        const plate = (
          <div
            key={i}
            style={{
              position: 'absolute',
              ...bounds,
              transform: dx ? `translateX(${dx}px)` : undefined,
              clipPath: horns ? tips : undefined,
              maskImage: horns ? 'linear-gradient(black 20%, transparent 33%)' : undefined,
              filter: angry
                ? 'saturate(.94) contrast(1.12) brightness(1.03) drop-shadow(0 5px 6px #080304b8)'
                : `sepia(.32) saturate(.74) contrast(1.16) brightness(${light}) drop-shadow(0 6px 8px #040102d9)`,
            }}
          >
            <Img src={src} style={cover} />
          </div>
        );
        return clipPath ? (
          <AbsoluteFill key={i} style={{ clipPath }}>
            {plate}
          </AbsoluteFill>
        ) : plate;
      })}
    </>
  );
};

const MaskedHime: React.FC<{
  t: number;
  zoom: number;
  x?: number;
  y?: number;
  mask?: 'koomote' | 'swap' | 'hannya' | 'bridge' | 'outro';
}> = ({ t, zoom, x = 0, y = 0, mask = 'koomote' }) => {
  const { fps } = useVideoConfig();
  const bridge = mask === 'bridge';
  const outro = mask === 'outro';
  const empty = outro && t >= 380.4;
  const slices = mask === 'swap' ? maskExposure(t) : mask === 'hannya' ? demonMask : calmMask;
  const breath = sin(1.15 * t) + 0.21 * sin(2.3 * t - 0.8);
  const wind = (phase: number) => sin(0.84 * t + phase) + 0.35 * sin(1.51 * t + phase);
  const { left, top, width, height } = wornMasks.koomote;
  const maskBox: React.CSSProperties = { position: 'absolute', left, top, width, height };
  const hair = (angle: number): React.CSSProperties => ({
    ...cover,
    transformOrigin: '1359px 406px',
    transform: `rotate(${angle}deg)`,
  });
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${x}px,${y}px) scale(${zoom})`,
        transformOrigin: '960px 396px',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 2720,
          height: 1530,
          transformOrigin: '0 0',
          transform: `scale(${1920 / 2720})`,
        }}
      >
        {!empty && !outro && <Img src={layers.background} style={cover} />}
        {outro && <Plate src={stills.hallAllAsh} opacity={ease(t, 374.8, 380.4)} />}
        {!empty && outro ? (
          <AbsoluteFill
            style={{
              maskImage: t > 374.8 ? 'url(#robe-erosion)' : undefined,
              opacity: 1 - ease(t, 375.2, 380.4),
            }}
          >
            <Sequence from={Math.floor(368.22 * fps)} layout="none">
              <OffthreadVideo src={video.outroMaskTear60} muted style={cover} />
            </Sequence>
          </AbsoluteFill>
        ) : !empty && (
          <AbsoluteFill>
            <Img src={layers.hairBack} style={hair(0.52 * wind(0))} />
            <Img
              src={layers.bodyKimono}
              style={{
                ...cover,
                transformOrigin: '50% 91%',
                transform: `scaleY(${1 + breath * 0.0032})`,
              }}
            />
            {bridge ? (
              <Img
                src={stills.himeClosed}
                style={{
                  ...cover,
                  maskImage:
                    'radial-gradient(ellipse 133px 165px at 1359px 547px, black 78%, transparent)',
                }}
              />
            ) : (
              <Img src={layers.faceNeck} style={{ ...cover, clipPath: 'inset(480px 0 0)' }} />
            )}
            {bridge ? (
              <div style={maskBox}>
                <WeepingMask t={t} />
              </div>
            ) : outro ? (
              <Img
                src={wornMasks.tear.src}
                style={{
                  position: 'absolute',
                  left: wornMasks.tear.left,
                  top: wornMasks.tear.top,
                  width: wornMasks.tear.width,
                  height: wornMasks.tear.height,
                  filter:
                    'sepia(.24) saturate(.86) brightness(1.58) drop-shadow(0 5px 7px #100705cc)',
                }}
              />
            ) : (
              <WornMask t={t} slices={slices} />
            )}
            <Img
              src={layers.handsPrayer}
              style={{ ...cover, transform: `translateY(${-2.6 * breath}px)` }}
            />
            {/* Symmetrical center-parted front hair matching her unmasked face (trim only the accidental bang tuft on right cutout) */}
            <Img
              src={layers.hairFrontLeft}
              style={{
                ...hair(0.26 * wind(-0.55)),
                filter: 'drop-shadow(4px 2px 6px rgba(0, 0, 0, 0.72))',
              }}
            />
            <svg width="2720" height="1530" style={{ position: 'absolute' }}>
              <defs>
                <filter id="hair-edge">
                  <feGaussianBlur stdDeviation="2.8" />
                </filter>
                <mask id="right-parting">
                  <path
                    fill="white"
                    filter="url(#hair-edge)"
                    d="M1353 360 H1620 V1200 H1392 V622 C1420 585 1427 540 1424 505 C1419 474 1400 450 1353 442 Z"
                  />
                </mask>
              </defs>
            </svg>
            <Img
              src={layers.hairFrontRight}
              style={{
                ...hair(0.3 * wind(-1.1)),
                maskImage: 'url(#right-parting)',
                filter: 'drop-shadow(-4px 2px 6px rgba(0, 0, 0, 0.72))',
              }}
            />
            {slices.some(({ angry }) => angry) && <WornMask t={t} slices={slices} horns />}
            {bridge && t > 263.8 && t < 278.3 && (
              <div style={maskBox}>
                <MaskAsh t={t} />
              </div>
            )}
          </AbsoluteFill>
        )}
        {outro && t > 374.8 && <HallAsh t={t} />}
      </div>
    </AbsoluteFill>
  );
};

// Map the alpha of each matching wood cutout back to its 1024px studio plate.
// This also confines the procedural grain to the wood, including the horn tips.
const studioMask = (angry: boolean): React.CSSProperties => ({
  maskImage: `url("${angry ? masks.hannyaWood : masks.koomoteWood}")`,
  maskSize: angry ? '64.25% 87.65%' : '57.23% 84.96%',
  maskPosition: angry ? '50% 50%' : '49.1% 51.3%',
  maskRepeat: 'no-repeat',
});

const Mask: React.FC<{
  t: number;
  angry?: boolean;
  opacity?: number;
  size?: number;
  x?: number;
  y?: number;
  tilt?: number;
  crack?: number;
  shade?: 'left' | 'right';
}> = ({ t, angry = false, opacity = 1, size = 1, x = 0, y = 0, tilt = 0, crack = 0, shade }) => {
  if (opacity < 0.003) return null;
  const phase = angry ? 2.7 : 0;
  const scale = size * (1 + 0.011 * sin(t * 1.19 + phase));
  const flicker = 0.86 + 0.09 * sin(t * 2.55 + phase) + 0.05 * sin(t * 6.3);
  // Keep the timed fades, but reverse the balance of the two studio portraits.
  const featured = t < timing('chorus_2').end;
  // 間奏2〜ブレイクも、後ろの障子が顔に透けないよう木の面として不透明に描く
  const solid = featured || t < soloStart;
  const lead = t < 130.12 ? !angry : angry;
  const density = !featured ? 1 : lead ? 1.15 : 0.57;
  const grade = !featured
    ? solid
      ? 'contrast(1.12) brightness(1.16) saturate(1.14)'
      : ''
    : lead
      ? 'contrast(1.14) brightness(1.2) saturate(1.25)'
      : 'saturate(.65)';
  return (
    <div
      style={{
        position: 'absolute',
        left: 420,
        top: 0,
        width: 1080,
        height: 1080,
        opacity: Math.min(featured ? 0.94 : 1, opacity * density),
        mixBlendMode: (featured ? lead : solid) ? 'normal' : 'screen',
        ...(solid
          ? studioMask(angry)
          : {
              maskImage: angry
                ? undefined
                : 'radial-gradient(ellipse 45% 49%,black 78%,transparent 100%)',
            }),
        transform: `translate(${x + 7 * sin(t * 0.54 + phase)}px,${y + 10 * sin(t * 1.05 + phase)}px) rotate(${tilt + 1.2 * sin(t * 0.69 + phase)}deg) scale(${scale})`,
      }}
    >
      <Img
        src={angry ? stills.hannyaBlack : stills.koomoteBlack}
        style={{
          ...cover,
          // Antique weathered gofun/cypress wood patina bathed in dim candlelit temple air
          filter:
            (angry
              ? 'sepia(0.46) contrast(1.16) brightness(0.74) saturate(0.84) hue-rotate(-14deg)'
              : 'sepia(0.38) contrast(1.07) brightness(0.72) saturate(0.62) hue-rotate(-5deg)') +
            ' ' +
            grade,
          maskImage:
            shade && `linear-gradient(to ${shade}, ${lead ? '#000a' : '#0002'} 24%,black 56%)`,
        }}
      />
      {/* Organic antique surface grain & aged lacquer darkening */}
      <Img
        src={angry ? masks.hannyaGrain : masks.koomoteGrain}
        style={{ ...cover, opacity: 0.34, mixBlendMode: 'multiply' }}
      />
      {/* Dim temple candlelight falloff & antique soot vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 36% 44% at 48% 45%, rgba(255,196,136,0.08) 0%, rgba(28,16,12,0.34) 58%, rgba(4,2,6,0.88) 92%)',
          mixBlendMode: 'multiply',
          opacity: flicker,
          pointerEvents: 'none',
        }}
      />
      {crack > 0 && <Lacquer progress={crack} dust={0.16 * crack} />}
    </div>
  );
};

export const Blaze: React.FC<{ t: number; flame: number; embers: number; gold?: number }> = ({
  t,
  flame,
  embers,
  gold = 0.52,
}) => {
  const color = fireColor(gold);
  const growth = flame * (0.45 + 0.78 * gold);
  return (
    <>
      {/* 障子と床への照り返し。炎そのものは Flame が描く */}
      {flame > 0.01 &&
        ['left', 'right'].map((side) => {
          const left = side === 'left';
          const offset = left ? 0 : 2.7;
          const phase = t + offset;
          const light = 0.78 + 0.12 * sin(phase * 5.2) + 0.07 * sin(phase * 13.7);
          const shoji = left ? '25%' : '75%';
          const edge = left ? '0%' : '100%';
          return (
            <React.Fragment key={side}>
              <AbsoluteFill
                style={{
                  mixBlendMode: 'screen',
                  opacity: flame * light * (0.27 + 0.21 * gold),
                  background: `
                  radial-gradient(ellipse 38% 48% at ${edge} 97%, ${color}, transparent 96%),
                  radial-gradient(ellipse 10% 24% at ${shoji} 64%, ${color}, transparent),
                  radial-gradient(ellipse 17% 6% at ${shoji} 81%, ${color}, transparent)`,
                }}
              />
            </React.Fragment>
          );
        })}
      {flame > 0.01 && <Flame t={t} grow={growth} gold={Math.min(1, gold)} opacity={Math.min(1, flame * 1.15)} />}
      <Motion
        src={video.embers}
        opacity={embers}
        style={{ filter: `brightness(1.55) contrast(1.08) hue-rotate(${-18 + 18 * gold}deg)` }}
      />
    </>
  );
};

// 「望まぬように／覚えたままに 頷いた」— がらんとした御殿に、ひとり背を向けて座る。
const HimeFromBehind: React.FC<{ t: number; opacity: number }> = ({ t, opacity }) => {
  const p = ease(t, 146.5, 157);
  const breath = 1 + 0.004 * sin(1.15 * t);
  return (
    <AbsoluteFill style={{ opacity, background: '#030207' }}>
      <AbsoluteFill style={{ transform: `scale(${1.02 + 0.07 * p})`, transformOrigin: '50% 60%' }}>
        <Plate src={stills.hallAllAsh} style={{ filter: 'brightness(1.12) saturate(.8) blur(1.5px)' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${1.02 + 0.15 * p})`, transformOrigin: '46% 78%' }}>
        <AbsoluteFill
          style={{ background: 'radial-gradient(ellipse 480px 60px at 46% 91%, #020106e0 45%, transparent)' }}
        />
        <Img
          src={masks.himeBack}
          style={{
            position: 'absolute',
            left: 383,
            top: 62,
            width: 1000,
            height: 1000,
            transformOrigin: '50% 92%',
            transform: `scaleY(${breath})`,
            filter: 'brightness(1.3) contrast(1.05)',
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 「どれも私の声じゃない」— 面の内側から外を見る。目と口の穴の向こうで火が揺れる。
const BehindMask: React.FC<{ t: number; opacity: number }> = ({ t, opacity }) => {
  const p = ease(t, 159, 165);
  const fire = 0.8 + 0.13 * sin(t * 5.1) + 0.07 * sin(t * 12.7);
  return (
    <AbsoluteFill style={{ opacity, background: '#020105' }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 34% 50% at ${50 + 1.5 * sin(t * 0.9)}% 50%, #ff9a3c, #c93a10 45%, #2a0608 80%, #020105)`,
          opacity: fire * 0.85,
        }}
      />
      <Img
        src={masks.koomoteBack}
        style={{
          position: 'absolute',
          left: 960 - 760,
          top: -345,
          width: 1520,
          height: 1520,
          transformOrigin: '50% 48%',
          transform: `translate(${8 * sin(t * 0.7)}px, ${6 * sin(t * 1.15)}px) scale(${0.96 + 0.2 * p})`,
          filter: 'brightness(.72) saturate(.85)',
        }}
      />
      <AbsoluteFill
        style={{ background: 'radial-gradient(ellipse 46% 62% at 50% 46%, transparent 55%, #020105 100%)' }}
      />
    </AbsoluteFill>
  );
};

const Verse: React.FC<StageProps> = ({ timeSec: t, section, audioEnergy }) => {
  const second = section.endsWith('_2');
  const start = second ? 130.12 : timing('verse_1').start;
  const pre = timing(second ? 'pre_chorus_2' : 'pre_chorus_1');
  const push = ease(t, start, pre.start);
  const tension = ease(t, pre.start, pre.end);
  const wound = Math.max(
    hold(t, 47.48, 48.6, 50.5, 51.62),
    hold(t, 72.58, 74.3, 76.1, 77.6),
    ease(t, 81.42, 83.42),
  );
  const floating = second
    ? 0
    : crisp(Math.max(
        hold(t, 51.15, 52.1, 55.3, 56.45),
        hold(t, 67.9, 69.35, 71.6, 73.35),
        hold(t, 78.8, 79.65, 80.9, 81.95),
      ));
  const side = 2 * ease(t, 56.45, 67.9) - 1;
  const sway = sin((t - pre.start) * 1.48) * tension;
  const size = 0.72 + 0.2 * push + 0.4 * tension;
  const behind = second ? hold(t, 147.4, 148.3, 154.7, 155.6) : 0;
  const inside = second ? hold(t, 159.7, 160.3, 163.75, 164.25) : 0;
  const prayer = second ? 0 : hold(t, 58.5, 62.5, 64.36, 68.7);
  return (
    <>
      {floating < 1 && (
        <MaskedHime
          t={t}
          mask={second ? 'swap' : 'koomote'}
          zoom={1.21 + 0.61 * push + (second ? 0.36 : 0.58) * tension + 0.42 * prayer}
          x={(second ? 1 - tension : -1) * 62 * sin((t - start) * 0.19)}
          y={-145 * prayer + (second ? 45 : 42) * tension}
        />
      )}
      {floating > 0 && (
        <AbsoluteFill style={{ opacity: floating, background: '#030207' }}>
          <Temple
            t={t}
            push={0.57 * push + 0.43 * tension}
            dim={0.93}
            red={0.3 * wound + 0.7 * tension}
          />
          <Mask
            t={t}
            angry
            x={side * 310}
            size={size + 0.24}
            opacity={0.24 + 0.37 * wound + 0.17 * tension}
            tilt={side * 8}
          />
          <Mask
            t={t}
            x={-side * 134 + sway * 65}
            size={size}
            tilt={sway * 5 - side * 4}
            opacity={0.9 - 0.34 * wound}
            crack={ease(t, pre.start + 1, pre.start + 3.3)}
          />
        </AbsoluteFill>
      )}
      {behind > 0 && <HimeFromBehind t={t} opacity={behind} />}
      {inside > 0 && <BehindMask t={t} opacity={inside} />}
      <Motion src={video.embers} opacity={0.12 + tension * (0.42 + 0.35 * audioEnergy)} />
    </>
  );
};

/** awakening：二番サビの入りに Awakening.tsx の変身を重ねる本編用。続く姫の絵を引きにする */
type SceneProps = StageProps & { awakening?: boolean };

const MaskChorus: React.FC<SceneProps> = ({ timeSec: t, section, intensity, audioEnergy, awakening }) => {
  const second = section === 'chorus_2';
  const clock = chorusTime(t);
  const { start, end } = timing('chorus_1');
  const p = ease(clock, start, end);
  const sink = ease(clock, 117.82, end);
  const hall = springHall(clock);
  const smile = Math.max(
    hold(clock, 89.56, 91.66, 94.3, 95.55),
    hold(clock, 98.7, 99.9, 104.7, 105.45),
    hold(clock, 108.7, 109.7, 111, 111.8),
    ease(clock, 113.6, 115.8),
  );
  const floating = crisp(Math.max(
    hold(clock, 102, 103.2, 104.7, 105.75),
    hold(clock, 110.9, 111.9, 113.5, 114.75),
    ease(clock, 117.82, 119.9),
  ));
  const pair = hold(clock, 109, 111.9, 113, 114.5);
  const spread = pair * (365 + 36 * sin(t * 0.57));
  // 変身のあと、拍の頭で引きの絵へ。炎も一緒に噴き上がってから落ち着く（184秒台は春の広間で隠れる）
  const after = awakening && second && t < 186 ? Math.max(0, t - 176.53) : -1;
  const surge = after >= 0 ? Math.exp(-1.1 * after) : 0;
  const flame =
    (0.52 + 0.25 * intensity + 0.2 * audioEnergy) * (1 - 0.4 * smile) * (1 - 0.32 * sink);
  return (
    <>
      {hall < 1 && floating < 1 && (
        <MaskedHime
          t={t}
          mask={second ? 'hannya' : 'koomote'}
          zoom={after >= 0 ? 1.3 + 0.035 * after + 0.5 * Math.exp(-7 * after) : 2.18 - 0.86 * p}
          x={after >= 0 ? 0 : -90 * sin(p * Math.PI * 2)}
          y={after >= 0 ? 30 : 45}
        />
      )}
      {floating > 0 && (
        <AbsoluteFill style={{ opacity: floating, background: '#030207' }}>
          <Temple t={t} push={p} red={0.95 - 0.55 * smile} dim={0.76} />
          <Mask
            t={t}
            angry
            x={spread}
            opacity={second ? 0.96 - 0.22 * sink : 0.94 * pair}
            size={1.04 + 0.16 * p - 0.29 * pair}
            tilt={-6 * pair}
            shade={pair > 0 ? 'right' : undefined}
          />
          <Mask
            t={t}
            x={-spread}
            y={125 * sink}
            opacity={second ? 0.82 * pair : 0.91 - 0.6 * sink}
            size={0.94 + 0.09 * p - 0.29 * pair - 0.22 * sink}
            tilt={6 * pair - 18 * sink}
            shade={pair > 0 ? 'left' : undefined}
          />
        </AbsoluteFill>
      )}
      <Plate
        src={stills.emptyHallSpring}
        opacity={hall}
        scale={1.1 + 0.11 * ease(clock, 94.35, 103.38)}
      />
      <Blaze
        t={t}
        flame={Math.min(1, (flame * (1 - hall) + hall * 0.54) * (second ? 1.13 : 1) + 0.3 * surge)}
        embers={Math.min(1, (second ? 0.94 : 0.88) + 0.12 * audioEnergy)}
        gold={(second ? 0.46 : 0.52) + 0.24 * hall + 0.42 * surge}
      />
      {hall > 0 && <FallingSakura age={clock - 94.35} opacity={hall} hall />}
    </>
  );
};

const petals = Array.from({ length: 46 }, (_, i) => ({
  x: random('petal-x' + i) * 2200 - 140,
  phase: random('petal-phase' + i),
  depth: random('petal-z' + i),
  spin: 0.42 + random('petal-spin' + i) * 0.85,
}));

const FallingSakura: React.FC<{ age: number; opacity?: number; hall?: boolean }> = ({
  age,
  opacity = 1,
  hall = false,
}) => (
  <svg width="1920" height="1080" style={{ position: 'absolute', opacity }}>
    <defs>
      <linearGradient id="moon-petal" x2=".7" y2="1">
        <stop stopColor="#fffcfb" />
        <stop offset=".56" stopColor="#ffd9e7" />
        <stop offset="1" stopColor="#b08da9" />
      </linearGradient>
    </defs>
    {petals.map(({ x, phase, depth, spin }, i) => {
      const fall = (phase + age * (0.036 + depth * 0.051)) % 1;
      const a = age * spin + phase * 41;
      const px = x + (fall - 0.5) * (175 + 180 * depth) + 62 * sin(a * 0.72);
      const py = fall * 1240 - 80 + 12 * sin(a);
      const size = (hall ? 0.5 : 0.27) + 1.12 * depth ** 2;
      return (
        <path
          key={i}
          fill="url(#moon-petal)"
          d="M-12 3 Q-7 -9 6 -7 Q12 -6 13 -3 L9 0 L14 1 Q7 10 -12 3Z"
          transform={`translate(${px} ${py}) rotate(${a * 40}) scale(${size} ${size * Math.cos(a)})`}
          opacity={((hall ? 0.44 : 0.3) + 0.53 * depth) * (0.8 + 0.2 * sin(a))}
          style={{ filter: depth > 0.88 ? 'blur(2px)' : undefined }}
        />
      );
    })}
  </svg>
);

const SakuraSolo: React.FC<{ t: number }> = ({ t }) => {
  const age = t - soloStart;
  const travel = ease(t, soloStart, timing('bridge').start);
  const wide = ease(t, 243.2, 251.7);
  return (
    <AbsoluteFill style={{ background: '#000', opacity: 1 - ease(t, 254, timing('bridge').start) }}>
      {wide < 1 && (
        <Plate
          src={stills.sakuraNightA}
          scale={1.16 - 0.11 * travel}
          x={54 * travel - 30}
          y={-25 * travel}
        />
      )}
      <Plate
        src={stills.sakuraNightB}
        opacity={wide}
        scale={1.04 + 0.09 * travel}
        x={22 - 65 * travel}
        y={15 * travel}
      />
      <FallingSakura age={age} />
    </AbsoluteFill>
  );
};

const Machinery: React.FC<StageProps> = (props) => {
  const { timeSec: t, section } = props;
  const { count, hit, glitch } = dynamics(props);
  const { start, end } = timing(section);
  const first = section === 'instrumental_1';
  const breakdown = section === 'breakdown';
  const p = first ? ease(t, start, end) : ease(t, 209.54, 238);
  if (t >= soloStart) return <SakuraSolo t={t} />;

  if (!breakdown || t < 220) {
    // One long orbit before the verses. Reverse it going into the breakdown.
    const orbit = first ? ease(t, 24, 42) : 1 - ease(t, 209.54, 220);
    const pair = first ? hold(t, 23.6, 29, 36, 42.9) : hold(t, 209.54, 211, 216.6, 220);
    const side = Math.cos(orbit * Math.PI);
    const crossing = sin(orbit * Math.PI);
    const title = hold(t, 17.28, 18.8, 23.6, 26);
    const anger = first ? pair * (0.75 - 0.44 * crossing) : 0.35 + 0.55 * (1 - orbit);
    const hannya = (
      <Mask
        t={t}
        angry
        x={390 * side * pair}
        y={-155 * crossing}
        size={0.9 + 0.22 * p - 0.28 * crossing}
        opacity={first ? anger : 0.96}
        tilt={-8 * side * pair}
      />
    );
    return (
      <>
        <Temple t={t} push={p} red={0.08 + (first ? 0.75 : 1.02) * anger} dim={0.8} />
        {/* 間奏2では、直前の般若の後ろから小面が分かれて出る */}
        {first && hannya}
        <Mask
          t={t}
          x={-390 * side * pair}
          y={105 * crossing}
          size={0.76 + p * 0.22 + 0.12 * crossing}
          opacity={(0.9 - 0.54 * title) * (first ? 1 : 1 - ease(t, 213.3, 216.3))}
          tilt={7 * side}
        />
        {!first && hannya}
        {!first && <Blaze t={t} flame={0.26} embers={0.85} />}
      </>
    );
  }

  const beat = ((count % 8) + 8) % 8;
  const stillPause = t >= 227.7 && t < 230.16;
  if (stillPause && t >= 228.6) return null;
  const crash = !stillPause && (beat === 0 || beat === 3 || beat === 6);
  const angry =
    !stillPause &&
    (t < 220.64 ||
      (t < 227.7
        ? (t >= 222.76 && t < 224.5) || (crash && hit > 0.16)
        : t >= 234.14 || beat % 2 === 0 || hit > 0.43));
  return (
    <>
      <Temple t={t} push={p} red={stillPause ? 0.14 : angry ? 1 : 0.08} dim={0.8} />
      <Mask
        t={t}
        angry={angry}
        size={0.9 + p * 0.22 + (stillPause ? 0 : hit * 0.23)}
        opacity={0.9}
        tilt={stillPause ? 0 : glitch * (beat - 4)}
      />
      {crash && <Mask t={t} angry={!angry} size={1.42} opacity={0.48 * glitch} />}
      <Blaze
        t={t}
        flame={stillPause ? 0.16 : 0.26 + 0.56 * ease(t, 230.16, 232.0)}
        embers={stillPause ? 0.45 : 0.85}
      />
    </>
  );
};

const Night: React.FC<{ t: number; travel: number; clearing?: number }> = ({
  t,
  travel,
  clearing,
}) => (
  <AbsoluteFill style={{ filter: 'saturate(.77)' }}>
    <Palace t={t} travel={travel} clearing={clearing} />
    <AbsoluteFill
      style={{
        background: 'linear-gradient(#5179ad50, #1a397822 55%, transparent 85%)',
        mixBlendMode: 'screen',
      }}
    />
  </AbsoluteFill>
);

const Bridge: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const { start, end } = timing('bridge');
  const p = ease(t, start, end);
  const reveal = ease(t, start, 256.66);
  const fromFrame = Math.floor(start * fps);
  return (
    <AbsoluteFill style={{ opacity: reveal, background: '#060b17' }}>
      <Sequence from={fromFrame} layout="none">
        <AbsoluteFill style={{ transform: `scale(${1.01 + 0.04 * p})`, transformOrigin: '50% 42%' }}>
          <OffthreadVideo
            src={video.maskWeathering60}
            muted
            style={{ ...cover, filter: 'contrast(1.03) brightness(0.96)' }}
          />
        </AbsoluteFill>
      </Sequence>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 42% 78% at 50% 34%, transparent 48%, rgba(2, 7, 23, 0.52) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

// Preserve the photographed Ko-omote and floor, cutting out the old baked-in
// demon (including its two extended horns) before laying the new one down.
const FallenMasks: React.FC<{ scale: number; opacity?: number; filter: string }> = ({
  scale,
  opacity = 1,
  filter,
}) => (
  <AbsoluteFill style={{ opacity, filter, transform: `scale(${scale})`, background: '#08060a' }}>
    <Plate src={stills.fallenPlate} />
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(ellipse 475px 48px at 71% 76%, #030105 42%, transparent), radial-gradient(ellipse 490px 290px at 72% 68%, #c744142b, transparent)',
      }}
    />
    <Img
      src={masks.hannyaWood}
      style={{
        position: 'absolute',
        left: 1000,
        top: 116,
        width: 700,
        transform: 'rotate(-81deg) scaleX(.88)',
        filter: 'sepia(.27) saturate(.83) brightness(.79) drop-shadow(-18px 4px 10px #070207)',
      }}
    />
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse 430px 95px at 67% 74%, #ff4a1136, transparent)',
        mixBlendMode: 'screen',
      }}
    />
  </AbsoluteFill>
);

// 「咲き誇れ」の一声で、姫の後ろから花が四方へ吹き上がり、あとは静かに舞い落ちる。
const bloomAt = 316.62;
const bloomPush = (t: number) =>
  t < bloomAt ? 0 : (1 - Math.exp(-(t - bloomAt) * 14)) * Math.exp(-(t - bloomAt) * 1.5);
const blossoms = Array.from({ length: 130 }, (_, i) => ({
  angle: -Math.PI * (0.5 + 1.24 * (random('bloom-a' + i) - 0.5)),
  reach: 260 + 1050 * random('bloom-r' + i) ** 0.75,
  depth: random('bloom-z' + i),
  spin: 0.5 + 1.5 * random('bloom-s' + i),
  phase: random('bloom-p' + i) * 40,
  delay: 0.16 * random('bloom-d' + i),
}));
const Bloom: React.FC<{ t: number }> = ({ t }) => {
  if (t < bloomAt || t > bloomAt + 9) return null;
  const flash = bloomPush(t);
  return (
    <>
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 60% 70% at 50% 52%, #ffd9b8, #ff8f6a55 45%, transparent)',
          mixBlendMode: 'screen',
          opacity: 0.5 * flash,
        }}
      />
      <svg width="1920" height="1080" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="bloom-petal" x2=".7" y2="1">
            <stop stopColor="#fff4ec" />
            <stop offset=".55" stopColor="#ffc4c8" />
            <stop offset="1" stopColor="#c9707e" />
          </linearGradient>
        </defs>
        {blossoms.map(({ angle, reach, depth, spin, phase, delay }, i) => {
          const age = t - bloomAt - delay;
          if (age <= 0) return null;
          const out = 1 - Math.exp(-2.1 * age);
          const a = age * spin * 1.6 + phase;
          const x = 960 + Math.cos(angle) * reach * out + 34 * sin(a * 0.7) * out;
          const y =
            610 + Math.sin(angle) * reach * 0.72 * out + (26 + 46 * depth) * age * (1 - Math.exp(-age)) * 1.7;
          const size = (0.5 + 1.35 * depth ** 2) * (0.35 + 0.65 * out);
          const life = 5.2 + 3.4 * depth;
          return (
            <path
              key={i}
              fill="url(#bloom-petal)"
              d="M-12 3 Q-7 -9 6 -7 Q12 -6 13 -3 L9 0 L14 1 Q7 10 -12 3Z"
              transform={`translate(${x} ${y}) rotate(${a * 42}) scale(${size} ${size * Math.cos(a)})`}
              opacity={ease(age, 0, 0.12) * (1 - ease(age, life * 0.55, life)) * (0.5 + 0.45 * depth)}
              style={{ filter: depth > 0.9 ? 'blur(2px)' : undefined }}
            />
          );
        })}
      </svg>
    </>
  );
};

const Charcoal: React.FC<{ t: number }> = ({ t }) => {
  const red = ease(t, 349.2, 353.36);
  const cold = ease(t, 353.36, 358.65);
  return (
    <AbsoluteFill style={{ opacity: ease(t, 348, 350.62) }}>
      <FallenMasks
        scale={1.065 - 0.06 * ease(t, 348, 359.82)}
        filter={`hue-rotate(${-15 * red * (1 - cold)}deg) saturate(${1.34 - 0.19 * red - 0.97 * cold}) brightness(${1.09 - 0.26 * red - 0.28 * cold}) contrast(1.18)`}
      />
      <svg width="1920" height="1080" style={{ position: 'absolute', opacity: red }}>
        {petals.slice(0, 27).map(({ x, phase, depth, spin }, i) => {
          const age = t - 348;
          const fall = (phase + age * (0.024 + 0.042 * depth)) % 1;
          const px = x + 34 * sin(age * spin * 0.6 + x);
          return (
            <path
              key={i}
              d="M-2 -1 L1 -2 2 1 -1 2Z"
              fill="#bac2c9"
              opacity={0.19 + depth * 0.45}
              transform={`translate(${px} ${fall * 1120 - 20}) rotate(${age * spin * 48}) scale(${0.42 + depth})`}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Finale: React.FC<StageProps> = ({ timeSec: t, section, intensity, audioEnergy }) => {
  const { fps } = useVideoConfig();
  const extended = section === 'extended_final_chorus';
  const p = ease(t, timing(section).start, timing(section).end);
  const free = ease(t, 293.35, 295.02);
  // 「たったひとつの願いを」で息をつめるように寄り、「咲き誇れ」の頭で引きの絵へ戻す
  const wish = extended ? 0 : ease(t, 305.5, 316.3);
  const close = extended
    ? Math.max(hold(t, 323.6, 325.12, 333.44, 335.6), hold(t, 340.5, 341.92, 345.4, 347.2))
    : hold(t, 297.02, 298.5, 300.8, 303.1);
  const gold = fireGold(t);
  const warmth =
    (0.38 + 0.29 * intensity + 0.12 * audioEnergy + 0.22 * gold) * (1 - ease(t, 348, 351.65));
  // The original loop contained the former Hannya. Separate the two matching
  // studio plates as she unfolds her hands on "I'm still alive".
  const ghosts = hold(t, 285.9, 287.8, 291.6, 294.8);
  const part = ease(t, 285.9, 294.8);
  return (
    <>
      {!extended && (
        <>
          <Plate
            src={stills.himeOpen}
            scale={1.72 - 0.52 * ease(t, 279.24, 294.8)}
            style={{ transformOrigin: '50% 38%' }}
          />
          {[-1, 1].map((side) => (
            <Mask
              key={side}
              t={t}
              angry={side > 0}
              x={side * (360 + 430 * part)}
              size={0.54 + 0.24 * part}
              tilt={side * (18 * part - 6)}
              opacity={0.5 * ghosts}
            />
          ))}
        </>
      )}
      {free > 0 && t < 350.62 && (
        <Plate
          src={stills.himeRelease}
          opacity={free}
          scale={extended ? 1.04 + 0.28 * p + 0.07 * bloomPush(t) : 1.2 - 0.16 * p + 0.62 * wish}
          y={165 * wish}
          style={{ transformOrigin: '50% 62%' }}
        />
      )}
      {extended && t >= 340.5 && t <= 347.2 ? (
        <Sequence from={Math.floor(340.5 * fps)} layout="none">
          <AbsoluteFill style={{ opacity: close }}>
            <OffthreadVideo
              src={video.himeTearCloseup60}
              muted
              style={cover}
            />
          </AbsoluteFill>
        </Sequence>
      ) : (
        <Plate
          src={stills.himeCloseup}
          opacity={close}
          scale={1.04 + 0.23 * p}
          style={{ objectPosition: '50% 31%', transformOrigin: '50% 37%' }}
        />
      )}
      {extended && <Bloom t={t} />}
      {t >= 348 && <Charcoal t={t} />}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 95%, ${fireColor(gold)}, transparent 74%)`,
          mixBlendMode: 'screen',
          opacity: (0.14 + 0.15 * gold) * warmth,
        }}
      />
      <Blaze t={t} flame={warmth} embers={cinders(t)} gold={gold} />
    </>
  );
};

const Scene: React.FC<SceneProps> = (props) => {
  const { timeSec: t, section } = props;
  switch (section) {
    case 'intro_koto':
    case 'intro_vocal': {
      const end = timing('intro_vocal').end;
      const ghost = ease(t, 10.5, end);
      return (
        <>
          <AbsoluteFill style={{ opacity: 1 - 0.93 * ghost }}>
            <Night t={t} travel={ease(t, 0, end)} />
          </AbsoluteFill>
          <Mask t={t} opacity={0.65 * ghost} size={0.49 + 0.26 * ghost} />
        </>
      );
    }
    case 'verse_1':
    case 'verse_2':
    case 'pre_chorus_1':
    case 'pre_chorus_2':
      return <Verse {...props} />;
    case 'instrumental_1':
    case 'instrumental_break':
    case 'breakdown':
      return <Machinery {...props} />;
    case 'chorus_1':
    case 'chorus_2':
      return <MaskChorus {...props} />;
    case 'post_chorus': {
      // The return of the temple starts in the instrumental tail of the refrain.
      // 宙の小面が、そのまま姫の顔へ重なって二番へ移る
      const leave = ease(t, 130.12, 130.8);
      if (leave >= 1) return <Verse {...props} section="verse_2" />;
      const p = ease(t, 122.76, 130.12);
      const still = Math.min(t, 130.11);
      const before = (
        <>
          <FallenMasks
            scale={1.055 - 0.045 * p}
            opacity={1 - 0.94 * ease(t, 125.6, 130.12)}
            filter={`saturate(${1.06 - 0.58 * p})`}
          />
          <Mask t={still} size={0.56 + 0.16 * p} opacity={0.71 * ease(t, 125.6, 130.12)} />
          <AbsoluteFill style={{ background: '#294a8338', mixBlendMode: 'screen' }} />
        </>
      );
      return leave > 0 ? (
        <>
          <Verse {...props} section="verse_2" />
          <AbsoluteFill style={{ opacity: 1 - leave }}>{before}</AbsoluteFill>
        </>
      ) : (
        before
      );
    }
    case 'bridge':
      return <Bridge t={t} />;
    case 'final_chorus':
    case 'extended_final_chorus':
      return <Finale {...props} />;
    case 'outro': {
      const { start, end } = timing('outro');
      const p = ease(t, start, end);
      const fade = ease(t, start, 362.85);
      const home = ease(t, 368.22, 371.28);
      const retreat = ease(t, 372.2, 382.4);
      const extinguish = 1 - ease(t, 374.8, 378.8);
      return (
        <>
          {home < 1 && <Night t={t} travel={1 - p} clearing={ease(t, start, 376)} />}
          {/* 「散ってもよいの」で初めて、月夜に花が散る */}
          {t > 363.6 && home < 1 && (
            <FallingSakura age={t - 340} opacity={ease(t, 363.6, 366.2)} hall />
          )}
          {fade < 1 && (
            <AbsoluteFill style={{ opacity: 1 - fade }}>
              <Charcoal t={t} />
            </AbsoluteFill>
          )}
          {home > 0 && (
            <AbsoluteFill style={{ opacity: home }}>
              <MaskedHime
                mask="outro"
                t={t}
                zoom={1.06 - 0.06 * retreat - 0.025 * ease(t, 380, end)}
                y={-8 * retreat}
              />
              <Blaze t={t} flame={0.075 * extinguish} embers={0.42 * extinguish} gold={0.74} />
            </AbsoluteFill>
          )}
        </>
      );
    }
    case 'silence_2':
      return <Verse {...props} section="pre_chorus_2" />;
    case 'silence_1':
    case 'silence_3':
      return null;
  }
};

export const VisualStage: React.FC<SceneProps> = (props) => {
  const { x, y, impact } = dynamics(props);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#030207',
        overflow: 'hidden',
        isolation: 'isolate',
        transform: `translate(${x}px,${y}px) scale(${1.02 + 0.055 * impact})`,
      }}
    >
      <Scene {...props} />
    </AbsoluteFill>
  );
};

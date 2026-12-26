import React from 'react';
import { AbsoluteFill, Img, random } from 'remotion';
import { KOTONOHA_ASSETS, KOTONOHA_DURATION, KOTONOHA_FPS } from './assets';
import { KOTONOHA_SECTIONS } from './lyricsData';
import type { KotonohaSectionId, LyricLayerProps } from './types';

export type StageProps = LyricLayerProps & { audioEnergy: number };

export const ease = (t: number, from: number, to: number) => {
  const f = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return f * f * (3 - 2 * f);
};

export const timing = (section: KotonohaSectionId) =>
  KOTONOHA_SECTIONS.find(({ id }) => id === section)!;

// The solo shares the breakdown's section ID, but has its own lighting and motion.
export const soloStart = 238.5;
// Reuse the first chorus camera and lighting cues on the second chorus clock.
export const chorusTime = (t: number) => {
  const second = timing('chorus_2');
  if (t < second.start || t >= second.end) return t;
  const first = timing('chorus_1');
  return (
    first.start + ((t - second.start) * (first.end - first.start)) / (second.end - second.start)
  );
};

export const springHall = (t: number) => ease(t, 94.35, 96.2) * (1 - ease(t, 101.95, 103.38));

// Shared by the photographed plumes, their reflections and the outer light falloff.
export const fireGold = (t: number) =>
  0.18 * ease(t, 174.4, 209.54) + 0.42 * ease(t, 279.24, 316.48) + 0.4 * ease(t, 316.48, 333.44);
export const fireColor = (gold: number) =>
  `rgb(${162 + 93 * gold}, ${6 + 115 * gold}, ${32 - 8 * gold})`;

export const cinders = (t: number) => 1 - ease(t, 348, 353.36);

const beatLength = 0.5289;
const heavyBeat = (t: number) => (t - 230.11) / beatLength;

const impactCut = (t: number) => {
  if (t < 230.16 || t >= 237.42) return false;
  const beat = Math.floor(heavyBeat(t));
  // Let the first downbeat break the preceding darkness, then cut on alternate hits.
  if (beat === 0 || beat % 2 !== 0) return false;
  const onset = Math.ceil((230.11 + beat * beatLength) * KOTONOHA_FPS);
  const age = Math.round(t * KOTONOHA_FPS) - onset;
  return age >= 0 && age < (beat % 4 === 0 ? 4 : 3);
};

// Take the typography down with the picture for each breath. Keep the audio
// on its original timebase, including the vocal pickup into the final chorus.
export const pictureOpacity = (t: number, section: KotonohaSectionId) => {
  if (section === 'breakdown' && impactCut(t)) return 0;
  if (section === 'silence_2' || section === 'pre_chorus_2') return 1;
  if (section.startsWith('silence')) return 0;
  if (section === 'bridge') return 1 - ease(t, 278.32, 278.55);
  if (section.startsWith('pre_chorus')) {
    const { end } = timing(section);
    return 1 - ease(t, end - 0.19, end - 0.04);
  }
  return 1;
};

// Gate the beat itself, so no downstream camera or light can pulse in the solo.
export const dynamics = ({ timeSec: t, section, audioEnergy }: StageProps) => {
  const frame = Math.round(t * KOTONOHA_FPS);
  // Subtle pulse from 口を閉じて (220.64) through それでも綺麗で (~227.70),
  // completely stopped during いろというの？ (227.70–230.16),
  // then full eruption from 咲くな (230.16) onward.
  const subtlePhase = section === 'breakdown' && t < 227.7 ? 0.22 * ease(t, 220.4, 220.64) : 0;
  const fullPhase = section === 'breakdown' && t >= 230.16 ? 1 - ease(t, 237.42, 238) : 0;
  const eruption = Math.max(subtlePhase, fullPhase);
  const beat = t < 228 ? (t - 216.35) / 0.5305 : heavyBeat(t);
  const count = Math.floor(beat);
  const peak = ease(t, 230.16, 231.5);
  const hit = eruption * Math.exp(-9 * (beat - count));
  const impact = hit * (count % 2 === 0 ? 1 : 0.46) * (0.58 + 0.42 * peak);
  const glitch = Math.min(
    1,
    Math.max(impact * (0.38 + audioEnergy), fullPhase * peak * 0.18 * random(frame)),
  );
  const shake = 14 * glitch + fullPhase * audioEnergy * 2;
  const x = (random('kx' + frame) * 2 - 1) * shake;
  const y = (random('ky' + frame) * 2 - 1) * shake * 0.64;
  return { frame, count, hit, impact, glitch, x, y };
};

// The grain and the hairlines stay fixed to the lacquer as the camera moves.
// Draw in the floating Ko-omote's face bounds (590 × 894 in the 1080 plate).
const fissures = [
  'M265 13 q-2 15 5 28 l-3 8 6 17 -2 9 9 12 -5 18 3 6 -9 17 1 8 -14 13 -6 22 3 7 -8 16 6 15 -2 6 9 14 -3 17 4 12 -7 19 3 9 -6 11',
  'M269 128 l19 8 7 -2 12 7 12 -2 16 6 9 -4 11 4 15 -9 17 1 7 -5',
  'M254 213 l-17 1 -8 8 -9 -2 -7 6 -16 3 -11 10 -13 2 -9 8',
  'M33 504 l17 8 5 12 18 9 6 15 12 3 10 14 -1 10 13 8 6 16 8 5 2 21 12 8 7 19 -2 8 7 10',
  'M101 575 l-6 14 -13 9 -3 15 -11 8',
  'M560 319 l-21 17 -4 15 -16 4 -7 10 -17 6 -3 9 -13 4 -8 12',
  'M439 777 l-3 -13 7 -14 -9 -6 1 -17 -11 -7 3 -16 -7 -8 4 -13 -6 -16 6 -13 -2 -18 7 -15',
  'M424 720 l-17 -4 -4 -8 -16 -4 -8 -9 -21 -3',
];

// Each fork starts only after the parent hairline has reached the split.
const maskCracks: [string, number, number, number][] = [
  [fissures[0], 0, 0.43, 2.45],
  [fissures[1], 0.21, 0.42, 1.45],
  [fissures[2], 0.3, 0.48, 1.55],
  ['M249 297 l4 13 -7 17 3 9 -12 20 -1 18 -10 9 -3 20 -8 7', 0.43, 0.6, 2],
  ['M237 356 l-12 3 -12 14 -15 3 -8 7 -21 -1 -7 6', 0.53, 0.68, 1.2],
  [fissures[5], 0.14, 0.42, 2.2],
  [
    'M495 371 l-4 19 5 8 -2 28 12 13 -4 7 6 19 -9 8 -4 27 -17 21 -1 12 -16 13 -4 19 -19 8 -9 24 -8 2 -5 18',
    0.34,
    0.83,
    2.1,
  ],
  ['M495 500 l12 7 7 15 11 2 5 9', 0.6, 0.72, 1.4],
  [fissures[3], 0.35, 0.77, 2.3],
  [fissures[4], 0.55, 0.72, 1.4],
  ['M129 625 l18 -1 8 6 12 -5 16 5 6 -5 12 -1', 0.65, 0.82, 1.25],
  ['M416 617 l6 19 2 18 -6 13 6 16 -4 13 7 8 -3 16 11 7 -1 17 9 6 -7 14 3 13', 0.83, 1, 1.7],
  ['M418 667 l-18 5 -11 11 -9 -1 -14 9', 0.91, 1, 1.2],
];
const studioCracks = fissures.map<[string, number, number, number]>((d, i) => [
  d,
  i * 0.055,
  0.62 + i * 0.05,
  i % 3 === 0 ? 1.3 : 0.9,
]);

export const Lacquer: React.FC<{ progress: number; dust: number; worn?: boolean }> = ({
  progress,
  dust,
  worn = false,
}) => {
  const id = worn ? 'worn-lacquer' : 'studio-lacquer';
  return (
    <svg
      width={worn ? 164 : 590}
      height={worn ? 244 : 894}
      viewBox="0 0 590 894"
      preserveAspectRatio="none"
      style={{ position: 'absolute', left: worn ? 0 : 243, top: worn ? 0 : 93 }}
    >
      <defs>
        <filter id={id} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".09 .16" numOctaves="4" seed="31" />
          <feColorMatrix values="1.6 0 0 0 -.34  1.5 0 0 0 -.32  1.3 0 0 0 -.28  0 0 0 0 1" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id={id + '-edge'}>
          <feTurbulence baseFrequency=".085" numOctaves="3" seed="6" result="grain" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="grain"
            scale="7"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation=".4" />
        </filter>
      </defs>
      <ellipse
        cx="295"
        cy="447"
        rx="286"
        ry="432"
        opacity={dust}
        filter={`url(#${id})`}
        style={{ mixBlendMode: 'soft-light' }}
      />
      <g
        fill="none"
        stroke={worn ? 'rgba(16, 9, 6, 0.82)' : 'rgba(10, 6, 5, 0.72)'}
        strokeLinecap="round"
        filter={`url(#${id}-edge)`}
      >
        {(worn ? maskCracks : studioCracks).map(([d, start, end, width]) => (
          <path
            key={d}
            d={d}
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset={1 - ease(progress, start, end)}
            strokeWidth={width}
          />
        ))}
      </g>
    </svg>
  );
};

// Sample the same shrinking rim used by Erosion. Gravity quickly gives way
// to a slow terminal drift, with a little sideways air moving the lighter dust.
const maskGrains = Array.from({ length: 1150 }, (_, i) => {
  const angle = random('ash-angle' + i) * 2 * Math.PI;
  const radius = Math.sqrt(random('ash-radius' + i));
  const x = 82 + 77 * radius * Math.cos(angle);
  const y = 120 + 117 * radius * Math.sin(angle);
  const distance = Math.hypot((x - 82) / 127, (y - 151) / 188);
  const release = (1.1 - distance) / 1.19;
  return { x, y, birth: 263.8 + 12.7 * release + 1.25 * (random('ash-time' + i) - 0.5) };
});

type Grain = { x: number; y: number; birth: number };
const FallingAsh: React.FC<{ t: number; grains: Grain[]; scale: number; center: number }> = ({
  t,
  grains,
  scale,
  center,
}) => (
  <>
    {grains.map(({ x, y, birth }, i) => {
      const age = t - birth;
      if (age <= 0 || age >= 3.3) return null;
      const depth = random('ash-depth' + i);
      const life = 1.4 + 1.9 * random('ash-life' + i);
      if (age >= life) return null;
      const drift = (random('ash-wind' + i) - 0.5) * 22 + Math.sign(x - center) * (3 + scale);
      const fall = (36 + depth * 55) * age * (1 - Math.exp(-2.6 * age));
      const wave = 5 * (Math.sin(age * 2.6 + i) - Math.sin(i));
      const size = (0.38 + 0.78 * depth ** 2) * scale ** 0.33 * (1 - (0.42 * age) / life);
      return (
        <ellipse
          key={i}
          cx={x + scale * (age * drift + wave)}
          cy={y + scale * fall}
          rx={size}
          ry={size * (1.15 + depth * 0.56)}
          fill={i % 4 ? '#e3ddd1' : '#948e88'}
          opacity={ease(age, 0, 0.13) * (1 - ease(age, life * 0.36, life)) * (0.44 + 0.42 * depth)}
        />
      );
    })}
  </>
);

export const MaskAsh: React.FC<{ t: number }> = ({ t }) => (
  <svg
    width="164"
    height="244"
    style={{
      position: 'absolute',
      overflow: 'visible',
      filter: 'blur(.32px)',
      opacity: 1 - ease(t, 276.5, 278.3),
    }}
  >
    <FallingAsh t={t} grains={maskGrains} scale={1} center={82} />
  </svg>
);

// Displace only the alpha boundary. Facial details beneath it never warp.
const Erosion: React.FC<{ loss: number }> = ({ loss }) => (
  <svg width="164" height="244" style={{ position: 'absolute' }}>
    <defs>
      <radialGradient id="ash-rim">
        <stop offset="0" stopColor="white" />
        <stop offset={Math.max(0, 1 - 1.19 * loss)} stopColor="white" />
        <stop offset={Math.min(1, 1.25 - 1.19 * loss)} stopColor="white" stopOpacity="0" />
      </radialGradient>
      <filter id="ash-wind" x="-50%" y="-50%" width="200%" height="200%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".034 .056"
          numOctaves="4"
          seed="17"
          result="wind"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="wind"
          scale="85"
          xChannelSelector="R"
          yChannelSelector="G"
        />
        <feGaussianBlur stdDeviation=".65" />
      </filter>
      <mask id="ash-erosion" maskUnits="userSpaceOnUse" x="0" y="0" width="164" height="244">
        <ellipse cx="82" cy="151" rx="127" ry="188" fill="url(#ash-rim)" filter="url(#ash-wind)" />
      </mask>
    </defs>
  </svg>
);

export const WeepingMask: React.FC<{ t: number }> = ({ t }) => {
  if (t >= 276.5) return null;
  const age = ease(t, 256, 269.5);
  const loss = Math.max(0, (t - 263.8) / 12.7);
  return (
    <AbsoluteFill style={{ filter: 'drop-shadow(0 5px 6px #050611b0)' }}>
      {loss > 0 && <Erosion loss={loss} />}
      <AbsoluteFill
        style={{
          maskImage: loss > 0 ? 'url(#ash-erosion)' : undefined,
          opacity: 1 - ease(loss, 0.81, 1),
        }}
      >
        <AbsoluteFill
          style={{
            maskImage: `url("${KOTONOHA_ASSETS.masks.koomoteWood}")`,
            maskSize: '100% 100%',
          }}
        >
          <Img
            src={KOTONOHA_ASSETS.masks.koomoteWood}
            style={{
              width: '100%',
              height: '100%',
              filter: `sepia(${0.38 - 0.22 * age}) saturate(${0.73 - 0.58 * age}) contrast(${1.12 - 0.19 * age}) brightness(${0.61 + 0.36 * age})`,
            }}
          />
          <Lacquer worn progress={ease(t, 256.8, 269.6)} dust={0.08 + 0.32 * age} />
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Native 2720 × 1530 coordinates. Let the exposed sleeves fray before the
// hands. Both the moving alpha boundary and particle births use this contour.
const crumblingEdge = (x: number) =>
  265 + Math.abs(x - 1360) * 0.29 + 42 * Math.sin(x * 0.024) + 24 * Math.sin(x * 0.063);
const fallSpeed = 248;
const robeGrains = Array.from({ length: 2300 }, (_, i) => {
  const y = 395 + 985 * random('robe-y' + i);
  const width = 95 + 265 * ease(y, 590, 960) + 440 * ease(y, 1120, 1390);
  const x = 1360 + (2 * random('robe-x' + i) - 1) * width;
  const birth = 374.8 + (y - crumblingEdge(x)) / fallSpeed + 0.65 * (random('robe-time' + i) - 0.5);
  return { x, y, birth };
});
const rim = Array.from({ length: 341 }, (_, i) => {
  const x = i * 8;
  return `${x},${crumblingEdge(x) + 42 * (random('robe-rim' + i) - 0.5)}`;
}).join(' ');

const paleAsh = Array.from({ length: 105 }, (_, i) => ({
  x: 1360 + (random('cold-x' + i) - 0.5) * 540,
  phase: random('cold-phase' + i),
  depth: random('cold-depth' + i),
}));

export const HallAsh: React.FC<{ t: number }> = ({ t }) => (
  <svg width="2720" height="1530" style={{ position: 'absolute' }}>
    {t < 380.4 && (
      <defs>
        <filter id="robe-grain" x="0" y="0" width="2720" height="1530" filterUnits="userSpaceOnUse">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".018 .038"
            numOctaves="3"
            seed="12"
            result="grain"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="grain"
            scale="430"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
        <mask id="robe-erosion" maskUnits="userSpaceOnUse" x="0" y="0" width="2720" height="1530">
          <g filter="url(#robe-grain)">
            <polygon
              fill="white"
              points={`${rim} 2720,1800 0,1800`}
              transform={`translate(0 ${(t - 374.8) * fallSpeed})`}
            />
          </g>
          {/* 崩れ始めに画面の上側が1コマで消えないよう、残りをゆっくり抜く */}
          <rect width="2720" height="1530" fill="white" opacity={1 - ease(t, 374.8, 376.1)} />
        </mask>
      </defs>
    )}
    {t < 383 && <FallingAsh t={t} grains={robeGrains} scale={4.5} center={1360} />}
    <g fill="#e2e8ed" opacity={ease(t, 378.2, 380.8)}>
      {paleAsh.map(({ x, phase, depth }, i) => {
        const p = (phase + (t - 378) * (0.07 + 0.08 * depth)) % 1;
        return (
          <circle
            key={i}
            cx={x + p * (96 * Math.sin(i) + 66 * Math.sin(p * 5 + i))}
            cy={1240 - p * (320 + 520 * depth)}
            r={0.7 + 1.45 * depth}
            opacity={Math.sin(Math.PI * p) * (0.18 + 0.37 * depth)}
          />
        );
      })}
    </g>
  </svg>
);

const motes = Array.from({ length: 115 }, (_, i) => ({
  petal: i < 25,
  seed: random('phase' + i),
  x: random('x' + i) * 2000 - 40,
  depth: random('depth' + i),
  drift: random('wind' + i) * 2 - 1,
  spin: 1.2 + random('twist' + i) * 3.5,
}));

const Particles: React.FC<{ t: number; heat: number; breeze: number }> = ({ t, heat, breeze }) => (
  <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute' }}>
    <defs>
      <radialGradient id="kotonoha-ash">
        <stop stopColor="#fff6c7" />
        <stop offset=".2" stopColor="#ff9c45" />
        <stop offset="1" stopColor="#fb3012" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="kotonoha-silk" x2=".8" y2=".9">
        <stop stopColor="#ff796e" />
        <stop offset=".38" stopColor="#bc233e" />
        <stop offset="1" stopColor="#53071c" />
      </linearGradient>
    </defs>
    {motes.map(({ petal, seed, x, depth, drift, spin }, i) => {
      const alpha = petal ? breeze : heat;
      const visibility = ease(alpha, seed * 0.84, seed * 0.84 + 0.16);
      if (visibility < 0.01) return null;
      const phase = (seed + (t * (0.6 + depth)) / (petal ? 13 : 6)) % 1;
      const wave = t * spin + x;
      const px = x + 110 * drift * (phase - 0.5) + Math.sin(wave * 0.55) * (petal ? 45 : 16);
      const py = (petal ? phase : 1 - phase) * 1200 - 60;
      const size = 0.28 + depth ** 2;
      const opacity = visibility * (0.38 + depth * 0.45) * (0.81 + 0.19 * Math.cos(wave));
      return petal ? (
        <path
          key={i}
          d="M-13 3 Q-9-9 4-8 Q10-7 13-3 L9 0 14 1 Q6 10-13 3Z"
          transform={`translate(${px} ${py}) rotate(${wave * 35}) scale(${size} ${size * Math.cos(wave)})`}
          fill="url(#kotonoha-silk)"
          opacity={opacity}
        />
      ) : (
        <ellipse
          key={i}
          cx={px}
          cy={py}
          rx={4 * size}
          ry={8 * size}
          transform={`rotate(${drift * 24} ${px} ${py})`}
          fill="url(#kotonoha-ash)"
          opacity={opacity}
        />
      );
    })}
  </svg>
);

// Two displaced exposures of the mask appear only in narrow, torn strips.
const Fracture: React.FC<{ frame: number; amount: number; angry: boolean }> = ({
  frame,
  amount,
  angry,
}) => {
  if (amount < 0.14) return null;
  const src = angry ? KOTONOHA_ASSETS.stills.hannyaBlack : KOTONOHA_ASSETS.stills.koomoteBlack;
  return (
    <>
      {[-1, 1].map((side) => {
        const lines = Array.from({ length: 5 }, (_, i) => {
          const y = 14 + i * 15 + 10 * random(frame + i);
          const y2 = y + 0.4 + 4 * random(frame * 17 + i) * amount;
          return `0 ${y}%,100% ${y}%,100% ${y2}%,0 ${y2}%`;
        });
        return (
          <AbsoluteFill
            key={side}
            style={{
              clipPath: `polygon(${lines.join(',')})`,
              mixBlendMode: 'screen',
              opacity: amount * 0.84,
              transform: `translateX(${side * (9 + 70 * amount)}px)`,
            }}
          >
            <Img
              src={src}
              style={{
                height: '100%',
                width: '100%',
                objectFit: 'contain',
                maskImage: 'radial-gradient(ellipse 525px 540px,black 75%,transparent)',
                filter: `sepia(1) saturate(9) hue-rotate(${side > 0 ? 144 : -45}deg)`,
              }}
            />
          </AbsoluteFill>
        );
      })}
    </>
  );
};

export const KotonohaEffects: React.FC<StageProps> = (props) => {
  const { timeSec: t, section, intensity, audioEnergy } = props;
  const { frame, glitch, impact, hit } = dynamics(props);
  const solo = section === 'breakdown' && t >= soloStart;
  const quiet = solo || section === 'bridge' || section === 'outro' || section.startsWith('intro');
  const pre = section.startsWith('pre_chorus');
  const final = section === 'final_chorus' || section === 'extended_final_chorus';
  const fire = final
    ? cinders(t)
    : pre
      ? ease(t, timing(section).start, timing(section).end)
      : section.startsWith('chorus_')
        ? (1 - 0.17 * springHall(chorusTime(t))) * (section === 'chorus_2' ? 1.08 : 1)
        : 0.65 * ease(t, 209.54, 217.36) * (1 - ease(t, 237.42, 238));
  const heat = fire * (0.42 + intensity * 0.4 + 0.18 * audioEnergy);
  const gold = final || section === 'chorus_2' ? fireGold(t) : 0;
  const breeze = final ? fire * 0.56 : 0;
  const end = KOTONOHA_DURATION / KOTONOHA_FPS;
  const black = Math.max(
    1 - ease(t, 0, 1.8),
    ease(t, end - 4.8, end - 1 / KOTONOHA_FPS),
    // This matte sits below the lyric. The impact cuts above also take out the type.
    t < 230.16 ? ease(t, 227.86, 228.6) : 0,
    ease(t, 237.42, 238) * (1 - ease(t, soloStart, 239.85)),
  );
  const pulse = Math.max(impact * 0.34, glitch * 0.24);
  const burn = heat * 0.25 + hit * 0.18;
  const matte = 88 - (solo ? 0.16 : intensity) * 36;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{
          background: '#25386e',
          opacity: quiet ? 0.23 : 0.16 * (1 - intensity),
          mixBlendMode: 'soft-light',
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 42%, transparent 17%, ${fireColor(gold)} 90%)`,
          opacity: burn,
          mixBlendMode: 'screen',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 46%, transparent 27%, rgba(6,3,16,0.24) 62%, #020108 98%)',
          opacity: quiet ? 0.68 : 0.84 - 0.22 * intensity,
        }}
      />
      {heat > 0 && <Particles t={t} heat={heat} breeze={breeze} />}
      <Fracture frame={frame} amount={glitch} angry />
      {pulse > 0.005 && (
        <AbsoluteFill
          style={{
            background:
              impact > 0.1 ? 'radial-gradient(ellipse, #fff0ca, #ff572e 65%, #770019)' : '#dd1029',
            mixBlendMode: 'screen',
            opacity: pulse,
          }}
        />
      )}
      <AbsoluteFill
        style={{
          borderTop: `${matte}px solid #030206`,
          borderBottom: `${matte}px solid #030206`,
          opacity: 0.93,
        }}
      />
      {black > 0 && <AbsoluteFill style={{ background: '#000', opacity: black }} />}
    </AbsoluteFill>
  );
};

import React, { useLayoutEffect } from 'react';
import {
  AbsoluteFill,
  Audio,
  cancelRender,
  Composition,
  continueRender,
  delayRender,
  Img,
  Loop,
  OffthreadVideo,
  random,
  Sequence,
  useCurrentFrame,
} from 'remotion';
import { KOTONOHA_ASSETS as assets, KOTONOHA_FPS as fps, KOTONOHA_SONG_LEN } from './assets';
import { ease, HallAsh } from './Effects';
import { getIntensityAt, getSectionAt, KOTONOHA_LYRICS } from './lyricsData';
import { VisualStage } from './VisualStage';

const { fonts, stills, video } = assets;
const frame = (seconds: number) => Math.round(seconds * fps);
const cuts = {
  weathering: { start: frame(255.62), durationInFrames: 900 },
  farewell: { start: frame(340.5), durationInFrames: 1050 },
  glitch: { start: frame(162), durationInFrames: 750 },
};
type Part = keyof typeof cuts;
type PackProps = { part: Part; showTitle: boolean };
export const KOTONOHA_SHORT_PACK = (Object.keys(cuts) as Part[]).flatMap((part) =>
  [true, false].map((showTitle) => ({
    id: `${part}-${showTitle ? 'titled' : 'clean'}`,
    durationInFrames: cuts[part].durationInFrames,
    part,
    showTitle,
  })),
);

const breath = frame(279) - cuts.weathering.start;
const drop = frame(279.24) - cuts.weathering.start;
const lock = frame(174.4) - cuts.glitch.start;
const crossStart = frame(16.6);
const crossEnd = frame(17.5);
const outroStart = frame(368);
const erode = frame(23.4);
const hall = frame(28.6);

const Soundtrack: React.FC<{ part: Part }> = ({ part }) => {
  const { start, durationInFrames: end } = cuts[part];
  if (part !== 'farewell') {
    return (
      <Audio
        src={assets.audio}
        startFrom={start}
        volume={(f) => {
          const hush = part === 'weathering' ? 1 - ease(f, breath - 2, breath) + ease(f, drop - 1, drop) : 1;
          return hush * ease(f, 0, frame(0.3)) * (1 - ease(f, end - frame(0.9), end - 1));
        }}
      />
    );
  }
  // The current WAV has a shorter tail than the 386.40 s edit. Fade the
  // last available second and leave the remainder silent, without looping.
  const tail = Math.min(end - crossStart, frame(KOTONOHA_SONG_LEN) - outroStart);
  return (
    <>
      <Sequence durationInFrames={crossEnd} layout="none">
        <Audio
          src={assets.audio}
          startFrom={start}
          volume={(f) => ease(f, 0, 6) * (1 - ease(f, crossStart, crossEnd))}
        />
      </Sequence>
      <Sequence from={crossStart} durationInFrames={tail} layout="none">
        <Audio
          src={assets.audio}
          startFrom={outroStart}
          volume={(f) => ease(f, 0, crossEnd - crossStart) * (1 - ease(f, tail - fps, tail - 1))}
        />
      </Sequence>
    </>
  );
};

const cover: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  maxWidth: 'none',
  objectFit: 'cover',
};
const vignette = 'radial-gradient(ellipse 72% 65% at 50% 44%, transparent 42%, #09040938 74%, #030106dc)';
const Embers: React.FC<{ opacity: number }> = ({ opacity }) => (
  <AbsoluteFill style={{ mixBlendMode: 'screen', opacity, filter: 'brightness(1.65)' }}>
    <Loop durationInFrames={236} layout="none">
      <OffthreadVideo muted src={video.embers} style={cover} />
    </Loop>
  </AbsoluteFill>
);

// Reframe the two edge plumes independently. The middle of the 16:9 plate is black.
const Blaze: React.FC<{ f: number }> = ({ f }) => (
  <>
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse at 50% 95%, #ff4a0a99, #ea19032b 48%, transparent 78%)',
        mixBlendMode: 'screen',
        opacity: 0.82 + 0.12 * Math.sin(f * 0.34),
      }}
    />
    {['left', 'right'].map((side) => (
      <AbsoluteFill
        key={side}
        style={{
          mixBlendMode: 'screen',
          filter: 'brightness(1.95) saturate(1.3) hue-rotate(6deg)',
          maskImage: `linear-gradient(to ${side}, transparent 18%, black 87%)`,
        }}
      >
        <Sequence from={side === 'left' ? 0 : -81} layout="none">
          <Loop durationInFrames={236} layout="none">
            <OffthreadVideo muted src={video.fire} style={{ ...cover, objectPosition: side + ' bottom' }} />
          </Loop>
        </Sequence>
      </AbsoluteFill>
    ))}
    <Embers opacity={0.94} />
  </>
);

type Shot = { f: number };
const Weathering: React.FC<Shot> = ({ f }) => {
  if (f < breath)
    return (
      <>
        <OffthreadVideo
          muted
          src={video.maskWeathering}
          playbackRate={0.53}
          style={{
            ...cover,
            transformOrigin: '50% 42%',
            transform: `scale(${1.01 + 0.04 * ease(f, 0, breath)})`,
          }}
        />
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse 67% 63% at 50% 42%, transparent 40%, #08143148 72%, #020718de)',
          }}
        />
      </>
    );
  const age = f - drop;
  return (
    <Sequence from={drop} layout="none">
      <Img
        src={stills.himeOpen}
        style={{
          ...cover,
          transformOrigin: '50% 35%',
          filter: 'brightness(1.23)',
          transform: `scale(${1.41 + 1.17 * (1 - age / (cuts.weathering.durationInFrames - drop)) ** 2})`,
        }}
      />
      <Blaze f={age} />
    </Sequence>
  );
};

const Glitch: React.FC<Shot> = ({ f }) => {
  const song = (cuts.glitch.start + f) / fps;
  // Use the actual v10 stack for every flash-free slice, horn and hair mask.
  // Stretch the first camera move after lock so the spring-hall cut in the
  // widescreen MV never replaces Hannya. Video loops and vocals stay at 30fps.
  const timeSec = f < lock ? song : 174.4 + 6.8 * ease(f, lock, cuts.glitch.durationInFrames);
  const stage = (
    <div
      style={{
        position: 'absolute',
        width: 1920,
        height: 1080,
        left: -420,
        top: 420,
        transform: 'scale(1.777777778)',
      }}
    >
      <VisualStage
        timeSec={timeSec}
        section={getSectionAt(timeSec)}
        intensity={getIntensityAt(song)}
        audioEnergy={0.68}
      />
    </div>
  );
  // Bold horizontal tear glitch right across the Chorus 2 Hannya break (lock - 3 .. lock + 4).
  const tearIdx = f - (lock - 3);
  const tearGain = [0.45, 0.78, 1.0, 1.0, 0.82, 0.55, 0.3, 0.14][tearIdx] ?? 0;
  const hSlices =
    tearGain > 0
      ? [
          [0, 11],
          [11, 22],
          [22, 31],
          [31, 42],
          [42, 51],
          [51, 61],
          [61, 72],
          [72, 83],
          [83, 92],
          [92, 100],
        ]
      : null;
  return (
    <>
      {hSlices ? (
        <AbsoluteFill style={{ background: '#030207' }}>
          {hSlices.map(([y0, y1], i) => {
            const r1 = random(`hgl-x-${f}-${i}`) * 2 - 1;
            const r2 = random(`hgl-s-${f}-${i}`);
            const dx = Math.round(r1 * (45 + 75 * r2) * tearGain);
            const chroma = Math.round((r1 >= 0 ? 1 : -1) * (8 + 14 * r2) * tearGain);
            const clip = `inset(${y0}% 0 ${100 - y1}% 0)`;
            return (
              <React.Fragment key={i}>
                <AbsoluteFill style={{ clipPath: clip, transform: `translateX(${dx}px)` }}>
                  {stage}
                </AbsoluteFill>
                {r2 > 0.42 && (
                  <AbsoluteFill
                    style={{
                      clipPath: clip,
                      transform: `translateX(${dx + chroma}px)`,
                      opacity: 0.42 * tearGain,
                      mixBlendMode: 'screen',
                      filter: i % 2 === 0 ? 'hue-rotate(-28deg) saturate(2.2)' : 'hue-rotate(155deg) saturate(1.9)',
                    }}
                  >
                    {stage}
                  </AbsoluteFill>
                )}
              </React.Fragment>
            );
          })}
          {Array.from({ length: 6 }, (_, i) => {
            const top = 160 + random(`hbar-y-${f}-${i}`) * 1560;
            const h = 3 + random(`hbar-h-${f}-${i}`) * 10;
            return (
              <div
                key={`bar-${i}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top,
                  height: h,
                  background: i % 2 === 0 ? 'rgba(235, 38, 68, 0.55)' : 'rgba(130, 225, 245, 0.45)',
                  opacity: tearGain * 0.75,
                  mixBlendMode: 'screen',
                }}
              />
            );
          })}
        </AbsoluteFill>
      ) : (
        stage
      )}
      <Sequence from={lock} layout="none">
        <Blaze f={f - lock} />
      </Sequence>
    </>
  );
};

const petals = Array.from({ length: 36 }, (_, i) => ({
  x: 1080 * random('petalX' + i),
  y: 2100 * random('petalY' + i),
  depth: random('petalZ' + i),
  spin: random('petalSpin' + i) * 6.28,
}));
const Sakura: React.FC<Shot> = ({ f }) => (
  <svg width="1080" height="1920" style={{ position: 'absolute', opacity: ease(f, erode, hall) }}>
    {petals.map(({ x, y, depth, spin }, i) => {
      const a = f * (0.015 + 0.018 * depth) + spin;
      const size = 0.32 + 0.78 * depth;
      return (
        <path
          key={i}
          d="M0 15 Q-15 0 -5 -12 L0 -8 L4 -14 Q17 -4 0 15Z"
          transform={`translate(${x + 82 * Math.sin(a)},${((y + f * (1.8 + 3.1 * depth)) % 2100) - 90}) rotate(${a * 63}) scale(${size * Math.cos(a * 1.7)} ${size})`}
          fill={i % 3 ? '#f8d8df' : '#fff7f6'}
          opacity={0.48 + 0.4 * depth}
          style={{ filter: depth > 0.87 ? 'blur(2.5px)' : undefined }}
        />
      );
    })}
  </svg>
);

const AshHall: React.FC<Shot> = ({ f }) => {
  // Map the native robe contour and the ash births to the same 5.2 s window.
  const ashTime = 374.8 + ((f - erode) * 5.6) / (hall - erode);
  const wear = ease(f, erode, hall);
  return (
    <>
      {f >= erode && (
        <Img
          src={stills.hallAllAsh}
          style={{
            ...cover,
            transform: `scale(${1.32 - 0.085 * ease(f, erode, 1049)})`,
            filter: 'brightness(1.19)',
            opacity: ease(f, erode, erode + 50),
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          width: 2720,
          height: 1530,
          left: -820,
          top: 195,
          transform: `scale(${(1920 / 1530) * (1.19 - 0.18 * ease(f, 510, hall))})`,
          transformOrigin: '50% 50%',
        }}
      >
        {f < hall && (
          <AbsoluteFill
            style={{
              maskImage: f > erode ? 'url(#robe-erosion)' : undefined,
              opacity: 1 - wear,
            }}
          >
            <OffthreadVideo
              muted
              src={video.outroMaskTear}
              playbackRate={0.78}
              style={{ ...cover, filter: 'brightness(1.23)' }}
            />
          </AbsoluteFill>
        )}
        {f > erode && <HallAsh t={ashTime} />}
      </div>
      {f >= erode && <Sakura f={f} />}
    </>
  );
};

const Farewell: React.FC<Shot> = ({ f }) => {
  const release = frame(6.7);
  const ashes = frame(17);
  const dissolve = ease(f, release - 22, release);
  const charcoal = ease(f, release + 40, ashes - 46);
  return (
    <>
      {f < ashes + 24 && (
        <>
          {dissolve > 0 && (
            <>
              <Img
                src={stills.fallenMasksEmber}
                style={{ ...cover, opacity: 0.48, transform: `scale(${1.24 - 0.16 * charcoal})` }}
              />
              <Img
                src={stills.himeRelease}
                style={{
                  ...cover,
                  transformOrigin: '50% 37%',
                  transform: `scale(${1.78 - 0.56 * ease(f, 180, ashes)})`,
                  opacity: 1 - charcoal,
                  filter: 'brightness(1.26)',
                }}
              />
            </>
          )}
          {f < release && (
            <OffthreadVideo
              src={video.himeTearCloseup}
              muted
              startFrom={45}
              playbackRate={1.15}
              style={{
                ...cover,
                opacity: 1 - dissolve,
                objectPosition: `${53 - 3 * ease(f, 0, release)}% center`,
              }}
            />
          )}
          <AbsoluteFill
            style={{
              background: 'radial-gradient(ellipse at 15% 100%, #f9551470, transparent 57%)',
              mixBlendMode: 'screen',
              opacity: 0.58 + 0.14 * Math.sin(0.27 * f),
            }}
          />
          <Embers opacity={0.23 + 0.72 * dissolve} />
        </>
      )}
      <Sequence from={ashes} layout="none">
        <AbsoluteFill style={{ opacity: ease(f, ashes, ashes + 24), background: '#030206' }}>
          <AshHall f={f} />
        </AbsoluteFill>
      </Sequence>
    </>
  );
};

const mincho = '"Pack Shippori", serif';
const brush = '"Pack Genkai", ' + mincho;
const broken = '"Pack Toro", ' + brush;
let typefaces: Promise<FontFace[]> | undefined;
const useFonts = () => {
  useLayoutEffect(() => {
    const handle = delayRender('Loading Kotonoha Shorts typefaces');
    typefaces ??= Promise.all(
      [
        ['Pack Shippori', fonts.shipporiSemiBold],
        ['Pack Genkai', fonts.genkaiMincho],
        ['Pack Toro', fonts.glitchMincho],
      ].map(async ([name, src]) => {
        const face = await new FontFace(name, `url("${src}")`).load();
        document.fonts.add(face);
        return face;
      }),
    );
    typefaces.then(() => continueRender(handle), cancelRender);
  }, []);
};

const Title: React.FC<Shot & { ending: boolean }> = ({ f, ending }) => {
  const header = ease(f, 0, 19) * (ending ? 1 - ease(f, hall - 22, hall + 7) : 1);
  const card = ending ? ease(f, frame(29.5), frame(30.6)) * (1 - ease(f, frame(33), frame(34.2))) : 0;
  return (
    <AbsoluteFill
      style={{ fontFamily: mincho, color: '#fff0da', textShadow: '0 2px 9px #080409,0 0 22px #130506' }}
    >
      {header > 0 && (
        <AbsoluteFill
          style={{
            opacity: header,
            alignItems: 'center',
            paddingTop: 150,
            background: 'linear-gradient(#050309ab, #08060a45 12%, transparent 21%)',
          }}
        >
          <div style={{ fontSize: 60, lineHeight: 1.2, letterSpacing: 25, paddingLeft: 25 }}>言の葉葬</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 10, color: '#ebc9a6' }}>
            <div
              style={{ width: 73, height: 1, background: 'linear-gradient(90deg, transparent, #e4ba94)' }}
            />
            <span style={{ fontSize: 30, lineHeight: 1.3, letterSpacing: 10, paddingLeft: 10 }}>六ツ扉</span>
            <div
              style={{ width: 73, height: 1, background: 'linear-gradient(90deg, #e4ba94, transparent)' }}
            />
          </div>
        </AbsoluteFill>
      )}
      {card > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 417,
            width: '100%',
            textAlign: 'center',
            opacity: card,
            color: '#fff2e5',
            fontSize: 108,
            letterSpacing: 48,
            paddingLeft: 48,
            textShadow: '0 2px 12px #090510, 0 0 40px #e3ada178',
          }}
        >
          言の葉<span style={{ color: '#f0b8ae' }}>葬</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

const cues = KOTONOHA_LYRICS.map((line) => ({
  ...line,
  from: frame(line.start),
  to: frame(line.end),
}));
const Lyrics: React.FC<Shot & { part: Part }> = ({ part, f }) => {
  const isOutro = part === 'farewell' && f >= frame(368.22) - outroStart + crossStart;
  const songFrame = isOutro ? outroStart + f - crossStart : cuts[part].start + f;
  const active = cues.filter(
    (line) => line.from <= songFrame && songFrame < line.to && line.from >= cuts[part].start,
  );
  return (
    <>
      {active.map(({ id, text, section, position, accent, from, to }) => {
        const chorus = section === 'chorus_2' || section === 'final_chorus';
        const opening = chorus && position === 'center';
        const pre = section === 'pre_chorus_2';
        const tear = part === 'farewell' && f < frame(6.7);
        // The two final declarations overlap in the source, right to left.
        const right =
          position === 'right' ||
          opening ||
          id === 'verse_2-8' ||
          id === 'extended_final_chorus-11' ||
          id === 'chorus_2-4';
        const age = songFrame - from;
        const enter = ease(age, -1, chorus ? 4 : pre ? 3 : 9);
        const leave = 1 - ease(songFrame, to - (chorus || pre ? 3 : 7), to);
        const size = opening
          ? 146
          : chorus
            ? text.length > 8
              ? 97
              : 115
            : position === 'center'
              ? 102
              : pre
                ? 91
                : 81;
        const step = size * (chorus ? 1.075 : 1.25);
        const top = Math.min(1628 - text.length * step, tear ? 958 : right ? 369 : 638);
        const x = right ? 952 - size * 0.58 : 128 + size * 0.12;
        const family = chorus ? brush : pre && age < 4 ? broken : mincho;
        const outroFade = part === 'farewell' && !isOutro ? 1 - ease(f, crossStart, crossStart + 7) : 1;
        return (
          <div
            key={id}
            style={{
              position: 'absolute',
              top: top - 12 * (1 - enter),
              left: x - size * 0.59,
              width: size * 1.18,
              opacity: (0.44 + 0.56 * enter) * leave * outroFade,
              color: '#fff4e1',
              fontFamily: family,
              fontSize: size,
              lineHeight: 1,
              textAlign: 'center',
              textShadow: '0 2px 6px #080108, 0 0 14px #0b0305, 0 0 30px #0b0409',
            }}
          >
            {Array.from(text).map((letter, i) => (
              <div
                key={i}
                style={{
                  height: step,
                  color: accent?.includes(letter) ? (chorus ? '#ffb28a' : '#efaa99') : undefined,
                }}
              >
                {letter}
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
};

const scenes = { weathering: Weathering, farewell: Farewell, glitch: Glitch };
export const KotonohaShortPack: React.FC<PackProps> = ({ part, showTitle }) => {
  useFonts();
  const f = useCurrentFrame();
  const Scene = scenes[part];
  const end = cuts[part].durationInFrames;
  const dark = part === 'weathering' && f >= breath && f < drop;
  return (
    <AbsoluteFill style={{ backgroundColor: 'black', overflow: 'hidden' }}>
      <Soundtrack part={part} />
      {!dark && (
        <AbsoluteFill style={{ opacity: 1 - ease(f, end - (part === 'farewell' ? 44 : 10), end - 1) }}>
          <Scene f={f} />
          <AbsoluteFill style={{ background: vignette }} />
          {showTitle && <Title f={f} ending={part === 'farewell'} />}
          <Lyrics f={f} part={part} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export const KotonohaShortPackCompositions: React.FC = () => (
  <>
    {KOTONOHA_SHORT_PACK.map(({ id, durationInFrames, ...props }) => (
      <Composition
        key={id}
        id={`KotonohaShort-${id}`}
        component={KotonohaShortPack}
        defaultProps={props}
        durationInFrames={durationInFrames}
        fps={fps}
        width={1080}
        height={1920}
      />
    ))}
  </>
);

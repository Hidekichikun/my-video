import React, { useLayoutEffect } from 'react';
import {
  AbsoluteFill,
  Audio,
  cancelRender,
  continueRender,
  delayRender,
  Img,
  Loop,
  OffthreadVideo,
  random,
  useCurrentFrame,
} from 'remotion';
import { KOTONOHA_ASSETS as assets, KOTONOHA_FPS as fps } from './assets';
import { KOTONOHA_LYRICS } from './lyricsData';

export const KOTONOHA_SHORT_DURATION = 750;
const { stills, layers, masks, video, fonts } = assets;
const start = Math.round(217.2 * fps);
const cues = KOTONOHA_LYRICS.filter((line) => line.section === 'breakdown').map((line) => ({
  ...line,
  from: Math.round(line.start * fps) - start,
  to: Math.round(line.end * fps) - start,
}));
const turn = 195;
const pause = cues[7].from;
const drop = cues[8].from;
const finale = 585;
const hits = cues.slice(8, 12).map((cue) => cue.from);
const { sin, cos, PI, abs } = Math;
const progress = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const ease = (f: number, a: number, b: number) => {
  const p = progress(f, a, b);
  return p * p * (3 - 2 * p);
};
const volume = (f: number) =>
  ease(f, 0, 0.35 * fps) * (1 - ease(f, KOTONOHA_SHORT_DURATION - 0.9 * fps, KOTONOHA_SHORT_DURATION - 1));
const fill: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  maxWidth: 'none',
};
const cover: React.CSSProperties = { ...fill, objectFit: 'cover' };
const ink = '"Short Genkai", "Short Shippori", serif';
const paper = '#fff2dc';

let typefaces: Promise<FontFace[]> | undefined;
const useTypefaces = () => {
  useLayoutEffect(() => {
    const handle = delayRender('Loading vertical Mincho');
    typefaces ??= Promise.all(
      [
        ['Short Shippori', fonts.shipporiSemiBold],
        ['Short Genkai', fonts.genkaiMincho],
        ['Short Toro', fonts.glitchMincho],
      ].map(async ([name, src]) => {
        const face = await new FontFace(name, `url("${src}")`).load();
        document.fonts.add(face);
        return face;
      }),
    );
    typefaces.then(() => continueRender(handle), cancelRender);
  }, []);
};

type FrameProps = { f: number };
const Motion: React.FC<{ src: string; opacity: number; position?: string; style?: React.CSSProperties }> = ({
  src,
  opacity,
  position,
  style,
}) =>
  opacity > 0 ? (
    <AbsoluteFill style={{ mixBlendMode: 'screen', opacity, ...style }}>
      <Loop durationInFrames={236} layout="none">
        <OffthreadVideo src={src} muted style={{ ...cover, objectPosition: position }} />
      </Loop>
    </AbsoluteFill>
  ) : null;

// Reframe the two real shoji separately so both lamps survive the portrait crop.
const Hall: React.FC<FrameProps & { cold: number; fire: number }> = ({ f, cold, fire }) => (
  <>
    <AbsoluteFill style={{ background: '#060409', transform: `scale(${1.015 + 0.025 * sin(f / 51)})` }}>
      {[-1, 1].map((side) => {
        const flicker =
          0.88 + 0.07 * sin(0.21 * f + side) + 0.04 * sin(0.49 * f) + 0.04 * sin(0.93 * f + side);
        return (
          <div
            key={side}
            style={{
              position: 'absolute',
              height: '100%',
              width: '50.1%',
              left: side < 0 ? 0 : '50%',
              overflow: 'hidden',
              maskImage: `linear-gradient(to ${side < 0 ? 'right' : 'left'}, black 53%, transparent 100%)`,
            }}
          >
            <Img
              src={stills.bgIndoor}
              style={{
                ...cover,
                objectPosition: side < 0 ? '24% center' : '76% center',
                filter: `brightness(${flicker * (1 - 0.38 * cold)}) saturate(${1.3 - cold})`,
              }}
            />
          </div>
        );
      })}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 58% 57% at 50% 53%, #13070522 21%, #0a050730 59%, #020105ef 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          opacity: cold,
          background: 'radial-gradient(ellipse at 50% 43%, #385584, #142346 55%, #07091c 91%)',
          mixBlendMode: 'screen',
        }}
      />
      {cold > 0 && (
        <Img
          src={stills.sakuraNightA}
          style={{
            ...cover,
            height: 990,
            objectPosition: '61% top',
            mixBlendMode: 'screen',
            opacity: 0.58 * cold,
            maskImage: 'linear-gradient(black, transparent 95%)',
          }}
        />
      )}
    </AbsoluteFill>
    {fire > 0 && (
      <>
        <AbsoluteFill
          style={{
            opacity: fire,
            background: 'radial-gradient(ellipse at 49% 67%, #2b010630, #810607aa 67%, #15000866)',
          }}
        />
        <Img
          src={stills.fireBlack}
          style={{
            ...fill,
            top: 'auto',
            height: '72%',
            mixBlendMode: 'screen',
            opacity: fire * (0.82 + 0.13 * sin(f * 0.51)),
            transformOrigin: '50% 100%',
            transform: `scale(1.06, ${1 + 0.07 * sin(f * 0.29)})`,
          }}
        />
        {[-1, 1].map((side) => (
          <Motion
            key={side}
            src={video.fire}
            position={side < 0 ? 'left bottom' : 'right bottom'}
            opacity={fire * 0.95}
            style={{
              left: side < 0 ? 0 : 'auto',
              right: side > 0 ? 0 : 'auto',
              top: 'auto',
              width: '90%',
              height: '94%',
              maskImage: `linear-gradient(to ${side < 0 ? 'right' : 'left'}, black, transparent 91%)`,
              filter: 'brightness(1.8) saturate(1.25) hue-rotate(7deg)',
              transform: `translateY(${side === 1 ? 100 : 0}px)`,
            }}
          />
        ))}
      </>
    )}
    <Motion
      src={video.embers}
      opacity={(1 - cold) * (0.32 + fire * 0.63)}
      style={{ filter: 'brightness(1.65)' }}
    />
  </>
);

// Project each orbit in camera space, drawing the far and near halves on
// opposite sides of the figure. Petals fall and tumble while cinders rise.
const motes = Array.from({ length: 108 }, (_, i) => ({
  phase: random(i + 102) * 2 * PI,
  height: random(i + 421) * 2320,
  speed: random(i + 231) + 0.5,
  radius: 270 + 530 * random(i + 658),
  size: random(i + 724),
  tilt: random(i + 985) * 360,
}));
const Atmosphere: React.FC<FrameProps & { front: boolean; petals?: boolean; opacity: number }> = ({
  f,
  front,
  petals,
  opacity,
}) => {
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity, pointerEvents: 'none' }}>
      {motes.map(({ phase, height, speed, size, radius, tilt }, i) => {
        const a = phase + f * (petals ? -0.016 : 0.024) * speed;
        const z = sin(a);
        if (front !== z > 0) return null;
        const s = 1400 / (1400 - 390 * z);
        const x = 540 + s * (cos(a) * radius + 42 * sin(a * 4 + phase));
        const y =
          960 + s * (((height + (petals ? 5 : -7) * f * speed + 11600) % 2320) - 1160 + 80 * sin(a * 2));
        const w = s * (petals ? 8 + 24 * size : 1.5 + 4.4 * size);
        const alpha = Math.min(1, abs(z) * 5) * (0.48 + 0.35 * size + 0.13 * sin(f * 0.23 + phase));
        const blur = front && size > 0.87 ? (petals ? 4 : 1.8) : front ? 0 : 1.35;
        const style: React.CSSProperties = {
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          opacity: alpha,
          filter: `blur(${blur}px)`,
          transform: `rotate(${petals ? tilt + f * speed * 2 : 22 * cos(a)}deg) rotateX(${petals ? tilt + f * 3 : 0}deg)`,
        };
        return petals ? (
          <Petal key={i} style={{ ...style, height: w * 1.47 }} pale={i % 3 === 0} />
        ) : (
          <div
            key={i}
            style={{
              ...style,
              height: w * (1 + speed),
              borderRadius: '80% 20%',
              background: '#ffcd83',
              boxShadow: '0 0 5px 2px #ff621e,0 0 20px 4px #ff2606',
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// Trace the studio horns separately from the smaller mask worn in the hair.
const studio = (angry: boolean): React.CSSProperties =>
  angry
    ? {
        clipPath:
          'path("M340 295 Q406 216 522 216 Q634 214 703 299 C795 249 805 155 790 81 Q793 62 806 85 C854 178 821 288 731 367 L734 400 Q785 350 791 402 L785 491 Q768 545 773 592 Q771 624 724 607 L749 652 C761 710 666 845 640 898 Q606 970 526 909 Q454 979 406 891 C369 813 290 709 297 651 L322 606 Q269 633 274 580 C278 532 254 522 255 399 Q261 354 311 406 L312 366 C208 283 180 162 230 78 Q241 70 239 87 C218 180 269 253 340 295 Z")',
      }
    : {
        maskImage: `url("${masks.koomoteWood}")`,
        maskRepeat: 'no-repeat',
        maskPosition: '49.1% 51.3%',
        maskSize: '57.23% 84.96%',
      };
const rearOutline =
  'path("M512 85 C302 85 224 251 230 486 C230 726 368 936 512 940 C655 936 795 721 794 486 C799 251 722 85 512 85 Z")';

// One fast shutter sweep per half-turn. The tangent grows fastest at
// quarter turns, with the two crossings halfway between rendered frames.
const spinAngle = (f: number) => {
  const t = 2 * PI * progress(f, 0, 190);
  return Math.atan2(sin(t), 7 * cos(t));
};

const WhipBlur: React.FC<{ amount: number; children: React.ReactNode }> = ({ amount, children }) => (
  <>
    {amount > 0 && (
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="short-whip" x="-30%" width="160%">
            <feGaussianBlur stdDeviation={`${amount} 0`} />
          </filter>
        </defs>
      </svg>
    )}
    <AbsoluteFill style={{ filter: amount > 0 ? 'url(#short-whip)' : undefined }}>{children}</AbsoluteFill>
  </>
);

const MaskExposure: React.FC<FrameProps & { opacity: number }> = ({ f, opacity }) => {
  const angle = spinAngle(f);
  const back = cos(angle) < 0;
  const angry = f > 95;
  const edge = sin(angle);
  const sheen = 50 + edge * 45;
  const src = back ? stills.koomoteBack : angry ? stills.hannyaBlack : stills.koomoteBlack;
  return (
    <div
      style={{
        position: 'absolute',
        width: 1024,
        height: 1024,
        left: 28,
        top: 392 + 15 * sin(f * 0.046),
        opacity,
        transform: `perspective(1500px) rotateZ(${-4 * edge}deg) rotateY(${angle + (back ? PI : 0)}rad) scale(1.055)`,
        ...(back ? { clipPath: rearOutline } : studio(angry)),
      }}
    >
      <Img
        src={src}
        style={{
          ...fill,
          filter: `brightness(${(back ? 1.36 : angry ? 1.1 : 0.87) - abs(edge) * 0.23}) contrast(1.07) sepia(.14)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `linear-gradient(103deg,transparent ${sheen - 17}%,#ffe5ba ${sheen}%, transparent ${sheen + 15}%)`,
          opacity: 0.35 * abs(edge),
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};

const Sculpture: React.FC<FrameProps> = ({ f }) => {
  const distance = Math.min(abs(f - 47.5), abs(f - 142.5));
  const whip = 1 - ease(distance, 0, 5);
  // Integrate both sides of the passing face into the motion streak.
  // No rigid side panel or stack of separated silhouettes at the rim.
  return (
    <>
      <WhipBlur amount={whip ** 3 * 64}>
        {whip > 0 &&
          [-2, -1, 1, 2].map((dt) => <MaskExposure key={dt} f={f + dt} opacity={0.35 * whip ** 2} />)}
        <MaskExposure f={f} opacity={1 - 0.76 * whip ** 2} />
      </WhipBlur>
      {whip > 0 && (
        <AbsoluteFill
          style={{
            opacity: whip ** 3,
            background:
              'radial-gradient(ellipse 47% 25% at 50% 47%, #ffdb94cc, #f54b1466 36%, transparent 100%)',
            mixBlendMode: 'screen',
          }}
        />
      )}
    </>
  );
};

const ignite = 266;
const unmask = 643;
const Petal: React.FC<{ style: React.CSSProperties; pale: boolean }> = ({ style, pale }) => (
  <svg viewBox="0 0 32 47" style={style}>
    <path fill={pale ? '#fff5f0' : '#f7d8e2'} d="M15 46Q-9 26 6 1L15 7 23 0Q43 20 15 46Z" />
    <path fill="#c87e9b" opacity=".42" d="M15 46Q24 21 15 7L23 0Q43 20 15 46Z" />
  </svg>
);

// A moving spiral crosses the eyes. Wide, defocused arcs pass close to
// the lens while the tighter stream breaks up the outline of the mask.
const Vortex: React.FC<FrameProps & { petals: boolean }> = ({ f, petals }) => {
  const t = (f - (petals ? unmask : ignite)) / (petals ? 34 : 23);
  const strength = 1 - ease(abs(t), 0.1, 1);
  if (!strength) return null;
  return (
    <AbsoluteFill style={{ opacity: strength, mixBlendMode: petals ? 'normal' : 'screen' }}>
      {[0, 1].map((arm) =>
        motes.map(({ phase, speed, size, tilt, radius }, i) => {
          const u = i / motes.length;
          const a = 7 * u + arm * PI + t * (petals ? 3.9 : 5.6) + 0.36 * sin(phase);
          const r = 55 + u * 640 + (radius - 500) * 0.34;
          const scale = 1 + 0.36 * sin(a);
          const x = 540 + 735 * t + r * cos(a);
          const y = 636 - 400 * t + 0.75 * r * sin(a) - 0.3 * r * cos(a) + 145 * (speed - 1);
          const w = scale * (petals ? 10 + 34 * size : 1.8 + 5 * size);
          const style: React.CSSProperties = {
            position: 'absolute',
            left: x,
            top: y,
            width: w,
            height: w * (petals ? 1.47 : 2.5 + 6 * u),
            opacity: 0.5 + (0.46 * speed) / 1.5,
            filter: size > 0.88 ? 'blur(4px)' : undefined,
            transform: petals
              ? `rotate(${tilt + 290 * t * speed}deg) rotateX(${tilt + 225 * t}deg)`
              : `rotate(${a + 0.12}rad)`,
          };
          const key = arm * motes.length + i;
          return petals ? (
            <Petal key={key} style={style} pale={i % 3 !== 0} />
          ) : (
            <div
              key={key}
              style={{
                ...style,
                borderRadius: '100%',
                background: 'linear-gradient(#fffbd1, #ff881f 42%, transparent)',
                boxShadow: '0 0 8px #ff4a08, 0 0 22px #ff2a02',
              }}
            />
          );
        }),
      )}
    </AbsoluteFill>
  );
};

// The front layers share the full MV's 2720 × 1530 registration. The horn
// tips alone sit above the parting, leaving both roots under the strands.
const WornFace: React.FC<{ angry: boolean; tips?: boolean; glitch: number }> = ({ angry, tips, glitch }) => {
  const bounds = angry
    ? { left: 1249, top: 386, width: 212, height: 289.2 }
    : { left: 1277, top: 416, width: 164, height: 244 };
  const src = angry ? masks.hannyaWood : masks.koomoteWood;
  return (
    <div
      style={{
        position: 'absolute',
        ...bounds,
        clipPath: tips
          ? 'path("M5 0 H22 Q9 46 59 78 L51 103 Q6 80 5 0 M191 0 H211 Q212 78 163 103 L158 80 Q207 48 191 0")'
          : undefined,
        maskImage: tips ? 'linear-gradient(black 20%, transparent 33%)' : undefined,
        filter: `brightness(${angry ? 1.12 : 0.83}) contrast(1.09) drop-shadow(0 5px 6px #080304ce)`,
      }}
    >
      <Img src={src} style={fill} />
      {glitch > 0 &&
        [-1, 1].map((side) => (
          <Img
            key={side}
            src={src}
            style={{
              ...fill,
              clipPath: `path("${Array.from({ length: 9 }, (_, i) => `M${i * 24 + (side + 1) * 5} 0h${3 + glitch * 7}v290h-${3 + glitch * 7}Z`).join(' ')}")`,
              transform: `translateY(${side * glitch * 33}px)`,
              filter: `brightness(2.6) hue-rotate(${side * 42}deg)`,
            }}
          />
        ))}
    </div>
  );
};

const Front: React.FC<FrameProps> = ({ f }) => {
  const angry = f >= ignite;
  const breath = sin(0.055 * f);
  const glitch = [0.58, 0, 1, 0.32, 0.85, 0, 0.49, 0.18][f - ignite + 3] ?? 0;
  // The sweep follows the petal front across the registered face, then
  // fades the remaining hair and sleeves into the matching live portrait.
  const reveal = progress(f, unmask - 14, unmask + 14);
  const boundary = 53 + 19 * (reveal - 0.5);
  const release = ease(f, 687, 721);
  const lowerHands = ease(f, 696, 705);
  return (
    <div
      style={{
        position: 'absolute',
        width: 2720,
        height: 1530,
        left: '50%',
        top: 426,
        transform: 'translateX(-50%) scale(1.48) translateY(-390px)',
        transformOrigin: '50% 0',
      }}
    >
      {reveal > 0 && (
        <AbsoluteFill
          style={{
            maskImage: [layers.bodyKimono, layers.hairBack, layers.faceNeckWithHair, layers.handsPrayer]
              .map((src) => `url("${src}")`)
              .join(','),
            maskSize: '100% 100%',
            maskRepeat: 'no-repeat',
          }}
        >
          <Img src={stills.himeOpen} style={fill} />
          <Img
            src={stills.himeRelease}
            style={{
              ...fill,
              maskImage: `linear-gradient(rgba(0,0,0,${release}) 42%, rgba(0,0,0,${lowerHands}) 45%)`,
            }}
          />
        </AbsoluteFill>
      )}
      {reveal < 1 && (
        <AbsoluteFill
          style={{
            maskImage:
              reveal > 0
                ? `linear-gradient(65deg, transparent ${boundary - 2}%, black ${boundary + 2}%)`
                : undefined,
            opacity: 1 - ease(reveal, 0.75, 1),
          }}
        >
          <Img src={layers.hairBack} style={fill} />
          <Img
            src={layers.bodyKimono}
            style={{ ...fill, transformOrigin: '50% 91%', transform: `scaleY(${1 + 0.003 * breath})` }}
          />
          <Img src={layers.faceNeck} style={{ ...fill, clipPath: 'inset(480px 0 0)' }} />
          <WornFace angry={angry} glitch={glitch} />
          <Img src={layers.handsPrayer} style={{ ...fill, transform: `translateY(${-2.6 * breath}px)` }} />
          <Img src={layers.hairFrontLeft} style={{ ...fill, filter: 'drop-shadow(4px 2px 6px #000b)' }} />
          <svg width="2720" height="1530" style={{ position: 'absolute' }}>
            <defs>
              <filter id="short-feather">
                <feGaussianBlur stdDeviation="2.8" />
              </filter>
              <mask id="short-parting">
                <path
                  fill="white"
                  filter="url(#short-feather)"
                  d="M1353 360 H1620 V1200 H1392 V610 C1420 555 1413 490 1390 454 Q1381 445 1353 444 Z"
                />
              </mask>
            </defs>
          </svg>
          <Img
            src={layers.hairFrontRight}
            style={{ ...fill, maskImage: 'url(#short-parting)', filter: 'drop-shadow(-4px 2px 6px #000b)' }}
          />
          {angry && <WornFace angry glitch={0} tips />}
        </AbsoluteFill>
      )}
    </div>
  );
};

const Princess: React.FC<FrameProps & { cold: number }> = ({ f, cold }) => {
  const last = f >= finale;
  const dolly = last ? ease(f, finale, 741) : ease(f, turn, pause);
  const roll = last ? -4 * (1 - ease(f, finale, 690)) : 2.5 * sin(2 * PI * dolly - 1.25);
  const push = last ? 1.02 + 0.37 * dolly : 1.015 + 0.15 * dolly;
  const whip = 1 - ease(abs(f - ignite + 1), 0, 3);
  const light = last ? '#9cbaff' : '#ff7138';
  return (
    <>
      <WhipBlur amount={whip * 32}>
        <AbsoluteFill
          style={{
            transformOrigin: '50% 34%',
            transform: `translate(${(f - ignite + 1) * whip * 36}px,${4 * sin(f * 0.055)}px) rotateZ(${roll}deg) scale(${push})`,
            filter: `brightness(${1.23 + cold * 0.23 + whip * 0.38}) drop-shadow(${roll * 3}px 0 16px ${light}55)`,
          }}
        >
          <Front f={f} />
        </AbsoluteFill>
      </WhipBlur>
      <Vortex f={f} petals={last} />
    </>
  );
};

const DualMasks: React.FC<FrameProps & { punch: number }> = ({ f, punch }) => {
  // Stagger two inclined orbits vertically to leave the opposite diagonal
  // clear for lyrics. Projection supplies the scale, depth controls focus.
  const angle =
    PI *
    (-1.5 +
      progress(f, hits[0], hits[1]) +
      progress(f, hits[1], hits[2]) +
      progress(f, hits[2], hits[3]) +
      1.85 * progress(f, hits[3], finale));
  const drift = ease(f, hits[3], hits[3] + 16);
  const ring = [-1, 1]
    .map((side) => {
      const theta = angle + (side < 0 ? PI : 0);
      const z = sin(theta);
      return {
        side,
        z,
        x: (235 - 46 * drift) * cos(theta) + 64 * drift,
        y: side * (357 - 58 * z) + 61 * cos(theta),
        // Bank inward at the outer arcs to keep both horn tips in frame.
        bank: -14 * cos(theta),
      };
    })
    .sort((a, b) => a.z - b.z);
  return (
    <AbsoluteFill style={{ perspective: '1400px', transform: `scale(${1 + 0.105 * punch})` }}>
      {ring.map(({ side, z, x, y, bank }) => {
        const angry = side === 1;
        const depth = (z + 1) / 2;
        return (
          <div
            key={side}
            style={{
              position: 'absolute',
              width: 1024,
              height: 1024,
              top: 438,
              left: 28,
              transform: `translate3d(${x}px,${y}px,${z * 367}px) rotateZ(${bank}deg) scale(.79)`,
              filter: `blur(${6 * (1 - depth) ** 2}px) brightness(${0.64 + 0.52 * depth}) drop-shadow(${-side * 9}px 2px 17px ${angry ? '#ff2117' : '#ff9b43'}bd) drop-shadow(${punch * 12}px 0 1px #22e7ff86) drop-shadow(${-punch * 21}px 0 1px #ff0028bb)`,
            }}
          >
            <div style={{ ...fill, ...studio(angry) }}>
              <Img
                src={angry ? stills.hannyaBlack : stills.koomoteBlack}
                style={{ ...fill, filter: 'contrast(1.16) sepia(.21)' }}
              />
              <AbsoluteFill
                style={{
                  background: `linear-gradient(${angry ? 65 : -65}deg, #ff3818aa, transparent 48%)`,
                  mixBlendMode: 'screen',
                }}
              />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

type ColumnProps = {
  text: string;
  x: number;
  y: number;
  size: number;
  family?: string;
  accent?: string;
  color?: string;
  spacing?: number;
};
// Keep punctuation upright, including the fullwidth red question mark.
const Column: React.FC<ColumnProps> = ({
  text,
  x,
  y,
  size,
  family = ink,
  accent,
  color = paper,
  spacing = 1.15,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x - size * 0.6,
      top: y,
      width: size * 1.2,
      fontFamily: family,
      fontSize: size,
      lineHeight: 1,
      color,
      textAlign: 'center',
    }}
  >
    {Array.from(text).map((letter, i) => (
      <div
        key={i}
        style={{ height: size * spacing, color: accent?.includes(letter) ? '#e32931' : undefined }}
      >
        {letter}
      </div>
    ))}
  </div>
);

const Lyrics: React.FC<FrameProps & { punch: number }> = ({ f, punch }) => {
  const i = cues.findIndex(({ from, to }) => f >= from && f < to);
  if (i < 0) return null;
  const { text, from, to, accent } = cues[i];
  if (i === 7) return <Column text={text} x={540} y={448} size={110} accent={accent} spacing={1.26} />;
  const split = text.split('　');
  if (split.length === 2) {
    const long = i === 10;
    const offset = 13 * punch;
    return (
      <AbsoluteFill
        style={{
          textShadow: `${offset}px 0 #2ff6, ${-offset}px 0 #d01016cf, 0 3px 17px #100104, 0 0 38px #0b0000`,
          transform: `scale(${1 + 0.046 * punch})`,
        }}
      >
        <Column
          text={split[0]}
          x={i === 9 ? 785 : 258}
          y={long ? 318 : 270}
          size={long ? 224 : 196}
          spacing={1.04}
          family={punch > 0.65 ? '"Short Toro", ' + ink : ink}
        />
        <Column
          text={split[1]}
          x={i === 9 ? 292 : 785}
          y={long ? 936 : 975}
          size={long ? 131 : 201}
          spacing={1.04}
          color="#ffefe0"
        />
      </AbsoluteFill>
    );
  }
  const last = i === 12;
  const right = [0, 2, 4, 6, 12].includes(i);
  const big = i === 11 && f < finale;
  const size = big ? 151 : last ? 90 : 84;
  const enter = ease(f, from - 1, from + (last ? 12 : 4));
  const alpha = (1 - ease(f, to - (last ? 16 : 4), to)) * (0.5 + 0.5 * enter);
  return (
    <AbsoluteFill
      style={{
        opacity: alpha,
        transform: `translateY(${(1 - enter) * -19}px)`,
        textShadow: '0 2px 6px #000, 0 0 15px black, 0 0 34px #190502',
      }}
    >
      <Column
        text={text}
        x={right ? 879 : big ? 213 : 149}
        y={big ? 438 : right ? 301 : 782}
        size={size}
        family={big ? ink : '"Short Shippori", serif'}
        color={last ? '#fff5f7' : paper}
        spacing={big ? 1.08 : 1.32}
      />
    </AbsoluteFill>
  );
};

export const KotonohaShort: React.FC = () => {
  useTypefaces();
  const f = useCurrentFrame();
  const hush = f >= pause && f < drop;
  const orbit = f >= drop && f < finale;
  const cut = hits.slice(1).some((hit) => f >= hit - 3 && f < hit);
  const punch = Math.max(...hits.map((hit) => (f < hit ? 0 : Math.exp(-(f - hit) / 4.5))));
  const cold = ease(f, 593, 674);
  const fire = orbit
    ? 0.83 + 0.17 * punch
    : f >= finale
      ? 0.82 * (1 - ease(f, finale, 623))
      : 0.52 * (1 - ease(abs(f - ignite), 0, 23));
  return (
    <AbsoluteFill style={{ backgroundColor: 'black', overflow: 'hidden' }}>
      <Audio src={assets.audio} startFrom={start} volume={volume} />
      {!cut && (
        <AbsoluteFill style={{ opacity: 1 - ease(f, 718, 749) }}>
          {!hush && (
            <>
              <Hall f={f} cold={cold} fire={fire} />
              <Atmosphere f={f} front={false} opacity={1 - cold} />
              <Atmosphere f={f} front={false} petals opacity={cold} />
              {f < turn ? (
                <Sculpture f={f} />
              ) : orbit ? (
                <DualMasks f={f} punch={punch} />
              ) : (
                <Princess f={f} cold={cold} />
              )}
              {cold > 0 && (
                <AbsoluteFill
                  style={{ background: '#628ee1', mixBlendMode: 'color', opacity: cold * 0.48 }}
                />
              )}
              <AbsoluteFill
                style={{
                  background:
                    'radial-gradient(ellipse 71% 66% at 50% 45%, transparent 45%, #02010940 72%, #010105f5 100%)',
                }}
              />
              <Atmosphere f={f} front opacity={1 - cold} />
              <Atmosphere f={f} front petals opacity={cold} />
            </>
          )}
          <Lyrics f={f} punch={punch} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

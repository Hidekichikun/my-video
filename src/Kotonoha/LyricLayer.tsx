import React, { useLayoutEffect } from 'react';
import {
  AbsoluteFill,
  Easing,
  continueRender,
  delayRender,
  interpolate,
  interpolateColors,
  random,
} from 'remotion';
import { KOTONOHA_ASSETS, KOTONOHA_FPS } from './assets';
import { soloStart } from './Effects';
import { KOTONOHA_LYRICS } from './lyricsData';
import type { LyricLayerProps } from './types';

const mincho = '"Kotonoha Shippori", "Yu Mincho", serif';
const italic = '"Kotonoha Cormorant", serif';
const ink = '"Kotonoha Genkai", ' + mincho;
const glitch = '"Kotonoha Toro", ' + ink;
const fonts = KOTONOHA_ASSETS.fonts;

// Load only when this composition mounts. Share the promise across Studio remounts.
let fontLoad: Promise<void[]> | undefined;
const loadFonts = () => {
  const faces: [string, string, FontFaceDescriptors][] = [
    ['Kotonoha Shippori', fonts.shipporiMedium, { weight: '500' }],
    ['Kotonoha Shippori', fonts.shipporiSemiBold, { weight: '600' }],
    ['Kotonoha Genkai', fonts.genkaiMincho, {}],
    ['Kotonoha Toro', fonts.glitchMincho, {}],
    ['Kotonoha Cormorant', fonts.cormorantItalic, { style: 'italic', weight: '300 700' }],
  ];
  return Promise.all(faces.map(async ([name, url, descriptors]) => {
    try {
      const face = new FontFace(name, `url("${url}")`, descriptors);
      document.fonts.add(await face.load());
    } catch (error) {
      console.error(`Unable to load ${url}`, error);
    }
  }));
};

const ease = Easing.out(Easing.cubic);
const reveal = (t: number, duration: number) =>
  interpolate(t, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });

const silver = '#e6ecf5';
const paper = '#fff4df';
const keyShadow = '0 2px 5px #09030ae6, 0 0 15px #050209cc';
const moonShadow = `${keyShadow}, 0 0 20px #b7d9ff66`;

const Title: React.FC<{ elapsed: number; closing: boolean }> = ({ elapsed, closing }) => {
  const duration = closing ? 8 : 8.5;
  const enter = reveal(elapsed, 2.3);
  const exit = reveal(duration - elapsed, 2.7);
  const spread = (closing ? 0.42 : 0.32) + 0.12 * elapsed / duration;
  return (
    <AbsoluteFill style={{
      alignItems: 'center', justifyContent: 'center',
      opacity: enter * exit * (closing ? 0.75 : 0.96),
      transform: `translateY(${10 - elapsed * 2}px)`,
      filter: `blur(${(1 - enter * exit) * 7}px)`,
      color: closing ? gold : silver, textShadow: closing ? warmShadow : moonShadow,
    }}>
      <div style={{
        fontFamily: mincho, fontWeight: 500, fontSize: closing ? 64 : 116,
        letterSpacing: `${spread}em`, paddingLeft: `${spread}em`, lineHeight: 1.35,
      }}>
        言の葉<span style={{ color: closing ? gold : '#ffc3ae' }}>葬</span>
      </div>
      {!closing && <div style={{
        marginTop: 23, display: 'flex', alignItems: 'center', gap: 20,
        opacity: reveal(elapsed - 0.6, 1.8), color: '#e1cfc3',
      }}>
        <div style={{ width: 78 * enter, height: 1, background: 'linear-gradient(90deg, transparent, #df9b80)' }} />
        <span style={{
          fontFamily: italic, fontStyle: 'italic', fontSize: 26,
          letterSpacing: '0.34em', paddingLeft: '0.34em',
        }}>KOTONOHA-SOU</span>
        <div style={{ width: 78 * enter, height: 1, background: 'linear-gradient(90deg, #df9b80, transparent)' }} />
      </div>}
    </AbsoluteFill>
  );
};

const smooth = (t: number, duration: number) => {
  const p = Math.min(1, Math.max(0, t / duration));
  return p * p * (3 - 2 * p);
};

const gold = '#ffefd1';
const warmShadow = `${keyShadow}, 0 0 5px #a64a2499, 0 0 23px #ffb66c61`;
type Line = (typeof KOTONOHA_LYRICS)[number];
type LineProps = LyricLayerProps & { line: Line; frame: number };

const echoTail = (line: Line) =>
  line.linger ? Math.min(1.55, (line.end - line.start) * 0.72) : 0;

const moonMist = 'rgb(235, 232, 240)';
const incense = 'rgb(255, 212, 175)';
const crimson = '#ff7470';

// Keep the noise field continuous across frames. Long, narrow eddies follow
// the rising column. Only the mist needs a filter once the ink has settled.
const Smoke: React.FC<{
  time: number;
  warm: boolean;
  wet: number;
  ash: number;
  strength?: number;
  layout?: React.CSSProperties;
  mist: React.ReactNode;
  children: React.ReactNode;
}> = ({ time, warm, wet, ash, strength = 1, layout, mist, children }) => {
  const id = 'smoke-' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const wave = time * (warm ? 1.65 : 0.92);
  const breath = Math.sin(wave);
  const distortion = 18 * wet + 24 * ash;
  const noise = (
    <feTurbulence type="fractalNoise" seed={17} numOctaves={2}
      baseFrequency={`${0.022 + 0.0014 * breath} ${0.009 + 0.0008 * Math.cos(wave)}`}
      result="eddies" />
  );
  const curl = (scale: number, source = 'SourceGraphic') => (
    <feDisplacementMap in={source} in2="eddies" scale={scale}
      xChannelSelector="R" yChannelSelector="G" />
  );
  const moving = distortion > 0.01;
  return (
    <div style={{ position: 'relative', display: 'grid' }}>
      <svg aria-hidden width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <filter id={`${id}-mist`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            {noise}
            <feGaussianBlur in="SourceGraphic" result="plume"
              stdDeviation={`${2 + wet + 1.5 * ash} ${6 + 2 * wet + 4 * ash}`} />
            {curl(25 + 4 * breath + distortion, 'plume')}
            <feGaussianBlur stdDeviation="0.85" />
          </filter>
          {moving && <filter id={`${id}-ink`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            {noise}
            {curl(distortion)}
          </filter>}
        </defs>
      </svg>
      {/* Fixed padding bounds the blur even on a single narrow column. */}
      <div aria-hidden style={{
        ...layout, position: 'absolute', inset: -52, padding: 52,
        color: warm ? incense : moonMist, textShadow: 'none',
        opacity: strength * (0.24 + 0.035 * breath + 0.22 * wet + 0.32 * ash),
        filter: `url(#${id}-mist)`,
        transform: `translate(${3 * breath}px, ${-4 - 1.6 * Math.cos(wave) - 9 * ash}px)`,
      }}>{mist}</div>
      <div style={{
        ...layout, position: 'relative', margin: -52, padding: 52,
        filter: moving ? `url(#${id}-ink)` : undefined,
      }}>{children}</div>
    </div>
  );
};

const EnglishEcho: React.FC<{ line: Line; elapsed: number }> = ({ line, elapsed }) => {
  const duration = line.end - line.start;
  const p = elapsed / duration;
  const enter = reveal(elapsed, 0.52);
  const leave = smooth(p - 0.71, 0.29);
  const tracking = 0.055 + 0.14 * smooth(p, 1);
  const alive = line.section === 'final_chorus';
  const wet = 1 - enter;
  const accent = line.accent ?? '';
  const [before, after] = line.text.split(accent);
  const curl = (wet * 7 + leave * 13) * Math.sin(4.5 * elapsed);
  return (
    <div style={{
      position: 'absolute', left: '50%', top: '78%', whiteSpace: 'pre',
      transform: `translate(-50%, -50%) translate(${curl}px, ${14 * wet - 26 * leave}px)`,
      fontFamily: italic, fontStyle: 'italic', fontWeight: 500, fontSize: 105, lineHeight: 1.2,
      letterSpacing: `${tracking}em`, paddingLeft: `${tracking}em`, textAlign: 'center',
      color: alive ? gold : '#fff4ed', textShadow: alive ? warmShadow : keyShadow,
      opacity: enter * (1 - leave),
    }}>
      <Smoke time={line.start + elapsed} warm wet={wet} ash={leave}
        mist={accent ? <>{before}<span style={{ color: crimson }}>{accent}</span>{after}</> : line.text}>
        <div style={{ filter: wet || leave ? `blur(${9 * wet + 12 * leave}px)` : undefined }}>
          {line.text}
        </div>
      </Smoke>
      <div style={{
        position: 'absolute', top: '112%', left: '8%', height: 1, width: '84%',
        transform: `scaleX(${reveal(elapsed, 0.92) * (1 - leave)})`,
        background: 'linear-gradient(90deg, transparent, #efd8c391, transparent)',
      }} />
    </div>
  );
};

// The red of the first lip stain returns only on the words she cannot say.
const wounds = new Set(['紅', '言の葉', 'ほどけない', '嘘', '死んでゆく', '腐ってゆく', '殺した', '殺して', '葬る']);
const folded = (line: Line) => line.style === 'verse_restrained' && line.text.includes('ように　');
const metric = (line: Line) => {
  const { style, text, position } = line;
  const vertical = line.orientation === 'vertical';
  const hero = position === 'center';
  const final = style === 'climax_blaze';
  const vow = text === '私を今日は' || text === '私が葬る';
  const split = style === 'breakdown_glitch' && !vertical && text.includes('　');
  const side = position === 'left' ? -1 : position === 'right' ? 1 : 0;
  let tracking = 0.24;
  let size = 62;
  let x = 50 + side * 29;
  let y = position === 'lower' ? 78 : 50;
  switch (style) {
    case 'bridge_fragile':
      tracking = 0.46;
      size = text === 'ねえ' ? 48 : 54;
      break;
    case 'verse_restrained':
      size = vertical ? 61 : 68;
      tracking = vertical ? 0.2 : 0.27;
      break;
    case 'pre_hypnotic':
      size = 75;
      tracking = 0.17;
      x = 50 + side * 33;
      break;
    case 'breakdown_glitch':
      size = vertical ? 138 : split ? 128 : hero ? 172 : 130;
      tracking = split ? 0.06 : 0.085;
      x = 50 + side * 33;
      y = vertical ? 50 : position === 'upper' ? 67 : 77;
      break;
    case 'climax_blaze':
    case 'chorus_release':
      x = 50 + side * 34;
      y = vertical ? 50 : hero ? 74 : 78;
      tracking = hero ? 0.19 : final ? 0.15 : 0.115;
      size = hero ? (final ? 172 : 150) : final ? 105 : 94;
      if (text === '咲き誇れ') size = 197;
      if (text === 'さようなら') {
        size = 84;
        tracking = 0.42;
      }
      if (vow) size = 139;
      break;
    case 'outro_solitary':
    case 'whisper_vertical':
      tracking = 0.32;
      size = 63;
      x = 50 + side * (text.length > 5 ? 30 : 25);
      y = side > 0 ? 45 : 55;
      break;
  }
  x = line.x ?? x;
  y = line.y ?? y;
  // Reserve a central opening between the two commands for the Hannya mask, keeping both halves safely inside 1920px.
  const gap = split ? 480 : 0;
  const count = folded(line) ? Math.max(...text.split('　').map(s => s.length))
    : text.length - (split ? 1 : 0);
  const budget = vertical ? Math.min(838, 21.6 * Math.min(y, 100 - y) - 156) : (split ? 1480 : 1570) - gap;
  size = Math.min(size, budget / (count + (count - 1) * tracking));
  return { x, y, size, tracking, gap };
};

// The two halves of the vow share one baseline. Only when the earlier "私"
// has dissolved can the last four characters occupy the centre by themselves.
const vowSeam = KOTONOHA_LYRICS.find(line => line.text === '私を今日は')!.end;
const vowReturn = (timeSec: number) => smooth(timeSec - vowSeam, 2.55);

const Calligraphy: React.FC<{ bloom: boolean; elapsed: number; remaining: number }> = ({
  bloom, elapsed, remaining,
}) => {
  const spread = reveal(elapsed, bloom ? 1.4 : 3.6);
  return (
    <div aria-hidden style={{
      position: 'absolute', left: bloom ? '26%' : '75%', top: '76%',
      fontFamily: ink, fontSize: 584, lineHeight: 1, color: '#ffd294',
      opacity: 0.062 * spread * smooth(remaining, bloom ? 0.4 : 1.4),
      transform: `translate(-50%, -50%) scale(${0.69 + spread * 0.36}) rotate(-7deg)`,
    }}>{bloom ? '咲' : '葬'}</div>
  );
};

const JapaneseLine: React.FC<LineProps> = ({ line, timeSec, intensity, frame }) => {
  const { id, start, end, text, style, accent } = line;
  const elapsed = timeSec - start;
  const duration = end - start;
  const p = Math.min(1, elapsed / duration);
  const vertical = line.orientation === 'vertical';
  const verse = style === 'verse_restrained';
  const pre = style === 'pre_hypnotic';
  const bridge = style === 'bridge_fragile';
  const outro = style === 'outro_solitary';
  const quiet = bridge || outro || verse || style === 'whisper_vertical';
  const broken = style === 'breakdown_glitch';
  // The last breakdown cue spans the 3:59 cut. Release the chromatic
  // separation in place, without starting the lyric a second time.
  const smoke = broken ? smooth(timeSec - soloStart, 0.55) : 1;
  const sharp = smoke === 0;
  const final = style === 'climax_blaze';
  const chorus = final || style === 'chorus_release';
  const warm = pre || chorus;
  const bloom = text === '咲き誇れ';
  const first = text === '私を今日は';
  const last = text === '私が葬る';
  const { x, y, size, tracking, gap } = metric(line);
  const groups = folded(line) ? text.split('　') : [text];
  const accentAt = accent ? text.indexOf(accent) : -1;
  const pain = accent && wounds.has(accent);
  const tail = echoTail(line);
  const distant = tail ? smooth(timeSec - end + 0.45, 0.45) : 0;
  const pause = bridge && text.length <= 4 ? Math.min(0.23, 0.12 * duration) : 0;
  const remaining = end + tail - timeSec - pause;
  const stagger = Math.min(duration * 0.29, quiet ? 1.23 : broken ? 0.068 : pre ? 0.26 : 0.43);
  const soak = Math.min(duration * 0.26, quiet ? 0.88 : broken ? 0.067 : 0.33);
  const exit = tail ? tail * 0.76 : Math.min(duration * 0.26, sharp ? 0.16 : warm && !last ? 0.64 : 1.16);
  const enter = reveal(elapsed, soak);
  const breath = Math.sin(Math.PI * p);

  // Short chromatic separation on the consonant, then let the type settle.
  // Pause breakdown strike/jitter during いろというの？ (227.86–230.16).
  const pauseLine = text === 'いろというの？';
  const seed = `${id}-${frame}`;
  const strike = broken && !pauseLine ? (1 - smooth(elapsed, 0.19)) : 0;
  const jitter = broken && !pauseLine ? (1 - smoke) * (strike * 8 + (random(seed) < 0.085 ? 3 : 0.55)) : 0;
  const split = pauseLine ? 0 : 1.6 * (1 - smoke) + jitter;
  const dx = broken ? (random(seed + 'x') * 2 - 1) * jitter
    : pre ? 9 * Math.sin(elapsed * 5.95) : 0;
  const dy = broken ? (random(seed + 'y') - 0.5) * jitter
    : bridge ? -10 + 25 * p : quiet ? -10 * p : 0;
  const scale = broken ? 1 + strike * 0.105
    : chorus ? 1 + 0.019 * breath + (1 - enter) * 0.043 : 1;
  const anchor = first ? -100 : last ? -50 * vowReturn(timeSec) : -50;
  const seam = first ? -38 : last ? 38 * (1 - vowReturn(timeSec)) : 0;
  const shadow = broken && smoke < 1
    ? `${keyShadow}, ${split}px 0 #eb1946b0, ${-split}px 0 #63cce16e`
    : final || outro ? warmShadow : quiet || broken ? moonShadow : keyShadow;
  const color = final || outro ? gold : quiet ? silver : paper;
  const rule = vertical && (verse || pre || outro || style === 'whisper_vertical');
  const lineDraw = reveal(elapsed, Math.min(duration * 0.48, 1.6)) * smooth(remaining, exit);

  const glyph = (char: string, i: number) => {
    if (char === '　') {
      const width = gap || size * 0.56;
      const space = <span key={i} style={{ display: 'inline-block', width, minWidth: width, flexShrink: 0 }} />;
      return { core: space, mist: space };
    }
    const marked = accentAt >= 0 && i >= accentAt && i < accentAt + (accent?.length ?? 0);
    const seedChar = `${id}:${i}`;
    // Give a full-width space the time of three syllables, not a blank glyph.
    const space = text.indexOf('　');
    const beat = space < 0 ? i : i + (i > space ? 2 : 0);
    const beats = Math.max(1, text.length - 1 + (space < 0 ? 0 : 2));
    const phase = beat / beats;
    const delay = stagger * (gap ? (i % 4) / 2 : phase);
    const wet = 1 - reveal(elapsed - delay, soak);
    const ash = smooth(1 - remaining / exit - phase * 0.23, 0.77);
    const drift = random(seedChar) * 2 - 1;
    const sway = pre ? 4 * Math.sin(elapsed * 5.95 - i * 0.55) : 0;
    const wave = elapsed * (warm ? 2.1 : 1.18) + i * 0.63 + drift * 0.35;
    const curl = 8 * wet * Math.sin(wave - 4.8 * wet) + 14 * ash * Math.sin(wave + 4.2 * ash);
    const tx = sharp
      ? drift * 5 * wet + (vertical ? drift * 23 : (phase - 0.5) * 57 + 11 * drift) * ash
      : sway + curl;
    const ty = sharp ? 10 * wet - (24 + 21 * random(seedChar + 'lift')) * ash : 14 * wet - 26 * ash;
    const bleed = sharp ? 3 * wet + 6 * ash : 9 * wet + 12 * ash + distant * 1.6;
    const wound = marked && pain && !last;
    const red = 0.24 + 0.13 * intensity + 0.19 * Math.sin(Math.PI * (1 - wet));
    const tint = broken ? interpolateColors(smoke, [0, 1], [marked ? '#ff8177' : paper, silver])
      : wound ? '#ffb5ab' : marked && (final || outro) ? '#fff6de'
      : marked && chorus ? '#ffd7b9' : marked && verse ? '#fff8ef' : color;
    const vapor = sharp ? '#ca6257' : !warm ? moonMist : marked ? crimson : incense;
    const glow = wound
      ? `${keyShadow}, 0 0 3px #e04850ad, 0 0 ${11 + wet * 9}px rgba(224,72,80,${red})`
      : marked && final ? `${warmShadow}, 0 0 28px #ffad505c` : shadow;
    const emphasis = marked && (broken || chorus) ? 1.065 : 1;
    const shape: React.CSSProperties = {
      flex: 'none', width: '1em', height: '1em', textAlign: 'center',
      writingMode: vertical ? 'vertical-rl' : 'horizontal-tb', textOrientation: 'upright',
      fontFamily: sharp && marked ? glitch : undefined,
      transform: `translate(${tx}px, ${ty}px) rotate(${ash * drift * 7}deg) scale(${emphasis})`,
    };
    const opacity = (1 - wet) * (1 - ash);
    return {
      core: (
        <span key={i} style={{
          ...shape, opacity,
          color: strike ? interpolateColors(strike, [0, 1], [tint, '#ff3941'])
            : ash ? interpolateColors(ash, [0, 1], [tint, vapor]) : tint,
          textShadow: glow, filter: bleed > 0.01 ? `blur(${bleed}px)` : undefined,
        }}>
          {broken && smoke > 0 && smoke < 1 ? (
            <>
              <span aria-hidden style={{
                position: 'absolute', inset: 0, fontFamily: marked ? glitch : ink,
                opacity: 1 - smoke, filter: `blur(${12 * smoke}px)`,
                transform: `translateY(${-20 * smoke}px)`,
              }}>{char}</span>
              <span style={{ opacity: Math.sqrt(smoke) }}>{char}</span>
            </>
          ) : char}
        </span>
      ),
      mist: !sharp && (
        <span key={i} style={{
          ...shape, color: vapor, opacity: Math.sqrt(opacity),
          transform: `${shape.transform} translate(${4 * Math.sin(wave)}px, ${-3 * Math.cos(wave)}px)`,
        }}>{char}</span>
      ),
    };
  };

  return (
    <>
      {(bloom || last) && <Calligraphy bloom={bloom} elapsed={elapsed} remaining={remaining} />}
      <div style={{
        position: 'absolute', left: `${x}%`, top: `${y}%`, display: 'flex', width: 'max-content',
        flexDirection: 'row-reverse', alignItems: 'center', gap: size * 0.8,
        fontFamily: sharp ? ink : mincho, fontWeight: sharp ? 400 : chorus ? 600 : 500,
        fontSize: size, lineHeight: 1, opacity: (bridge ? 0.91 : 1) * (1 - 0.78 * distant),
        transform: `translate(${anchor}%, -50%) translate(${dx + seam}px, ${dy}px) scale(${scale})`,
        transformOrigin: first ? 'right' : last ? 'left' : 'center',
      }}>
        {rule && <div aria-hidden style={{
          position: 'absolute', right: '-0.43em', top: '-4%', width: 1, height: '108%',
          background: 'linear-gradient(transparent, rgba(240,225,210,0.28) 32%, rgba(240,225,210,0.18) 75%, transparent)',
          transformOrigin: 'top', transform: `scaleY(${lineDraw})`,
        }} />}
        {groups.map((group, index) => {
          const glyphs = Array.from(group, (char, i) => glyph(char, i + (index ? groups[0].length + 1 : 0)));
          const layout: React.CSSProperties = {
            display: 'flex', flexDirection: vertical ? 'column' : 'row', gap: size * tracking,
          };
          const core = glyphs.map(g => g.core);
          if (sharp) return <div key={index} style={layout}>{core}</div>;
          return (
            <div key={index} style={{
              transform: groups.length > 1 ? `translateY(${index ? 1.25 : -1.25}em)` : undefined,
            }}>
              <Smoke time={timeSec} warm={warm} strength={smoke} layout={layout}
                wet={1 - enter} ash={smooth(1 - remaining / exit, 1)} mist={glyphs.map(g => g.mist)}>
                {core}
              </Smoke>
            </div>
          );
        })}
      </div>
    </>
  );
};

export const LyricLayer: React.FC<LyricLayerProps> = (props) => {
  // 文字のざらつき・揺れの乱数は、書き出しのfpsによらず30回/秒で切り替える
  const frame = Math.round(props.timeSec * KOTONOHA_FPS);
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const handle = delayRender('言の葉葬 • local lyric fonts');
    fontLoad ??= loadFonts();
    void fontLoad.finally(() => continueRender(handle));
  }, []);

  const { timeSec } = props;
  const active = KOTONOHA_LYRICS.filter(line => line.start <= timeSec && timeSec < line.end + echoTail(line));
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {timeSec >= 17.5 && timeSec < 26 && <Title elapsed={timeSec - 17.5} closing={false} />}
      {active.map((line) => line.style === 'english_echo'
        ? <EnglishEcho key={line.id} line={line} elapsed={timeSec - line.start} />
        : <JapaneseLine key={line.id} {...props} line={line} frame={frame} />)}
      {timeSec >= 376 && timeSec < 384 && <Title elapsed={timeSec - 376} closing />}
    </AbsoluteFill>
  );
};

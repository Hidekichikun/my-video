import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { FPS, LYRICS, LyricLine } from './data';
import { EN, JP, Shiro, renderSnowLine } from './index';

// 白 — 先行ショート（縦 1080x1920）
// MV本編（./index.tsx）の絵・雪・ホワイトアウトを visualOnly で描き、縦に切り出す。
// 歌詞・タイトル・告知はショート用に縦画面へ置き直す。from / to は曲の秒数。

export type ShiroShortProps = {
  from: number;
  to: number;
  /** 下に出す告知（④ 当日告知用） */
  announce?: boolean;
};

export const SHIRO_SHORT_CUTS = {
  // ① 12/18 サビ爆発：「自分の鼓動だけがうるさい」→ 無音ストップ → I breathe it out, WHITEOUT
  sabi: { from: 61.3, to: 80.0 },
  // ② 12/21 正面カット：「息に任せて」「今度は僕の声で」→ ラスサビ「ありがとう ごめんね そばにいて」
  front: { from: 202.0, to: 227.4 },
  // ③ 12/23 Aメロ雪降り：「透明な棘が」〜「外気温 マイナス1度」〜「口の中で溶けたのに」
  verse: { from: 26.4, to: 47.4 },
  // ④ 12/25 当日告知：アウトロ「君までの距離はゼロになった」＋配信・今夜20時MV公開
  release: { from: 253.6, to: 274.6, announce: true },
} satisfies Record<string, ShiroShortProps>;

export const shiroShortFrames = (p: ShiroShortProps) => Math.round((p.to - p.from) * FPS);

const W = 1080;
const H = 1920;
const SRC_W = 1920;
const SRC_H = 1080;
const SCALE = H / SRC_H; // 1.777…（縦いっぱいに拡大して左右を切る）

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// 切り出し位置（元画像の横位置 0〜1 を画面中央に）。キービジュアルごとに人物の位置が違うので時間で切り替える
const FOCUS: [number, number][] = [
  [0, 0.64], // kv-01 横顔の「僕」を右寄りに → 左の空に縦書き
  [67.98, 0.64],
  [68.02, 0.44], // kv-02 サビ：空を見上げる顔
  [92.6, 0.44],
  [93.6, 0.64],
  [149.48, 0.64],
  [149.52, 0.44],
  [174.0, 0.44],
  [177.0, 0.44],
  [198.4, 0.44],
  [199.2, 0.5], // kv-04 正面
  [215.96, 0.5],
  [216.02, 0.44], // ラスサビ
  [246.4, 0.44],
  [248.0, 0.4], // kv-03 アウトロ：雪の結晶を左に
];
const focusAt = (t: number) =>
  interpolate(
    t,
    FOCUS.map((p) => p[0]),
    FOCUS.map((p) => p[1]),
    { ...CLAMP, easing: Easing.inOut(Easing.sin) },
  );

const isLightAt = (t: number) => t >= 247.5;

// ───────── 歌詞（縦画面用の配置） ─────────
const placementFor = (line: LyricLine, idx: number): { vertical: boolean; windy: boolean; style: React.CSSProperties; fontSize: number; spacing: string } => {
  if (line.kind === 'whisper') {
    return {
      vertical: false,
      windy: false,
      style: { position: 'absolute', left: 0, right: 0, top: '56%', display: 'flex', justifyContent: 'center' },
      fontSize: 60,
      spacing: '0.2em',
    };
  }
  if (line.kind === 'whiteout') {
    return {
      vertical: false,
      windy: true,
      style: { position: 'absolute', left: 0, right: 0, top: '58%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' },
      fontSize: 56,
      spacing: '0.12em',
    };
  }
  if (line.kind === 'verse' || line.kind === 'pre') {
    // kv-01：左の空に縦書きで降る（2列を交互に）
    const lane = idx % 2;
    return {
      vertical: true,
      windy: line.kind === 'pre',
      style: {
        position: 'absolute',
        top: lane === 0 ? '17%' : '21%',
        left: lane === 0 ? '24%' : '9%',
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        whiteSpace: 'nowrap',
      },
      fontSize: line.text.length >= 13 ? 66 : 74,
      spacing: '0.16em',
    };
  }
  if (line.kind === 'outro') {
    // kv-03：右の白い余白に縦書き
    const lane = idx % 2;
    return {
      vertical: true,
      windy: false,
      style: {
        position: 'absolute',
        top: '16%',
        right: lane === 0 ? '12%' : '26%',
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        whiteSpace: 'nowrap',
      },
      fontSize: line.text.length >= 13 ? 62 : 70,
      spacing: '0.16em',
    };
  }
  // chorus / solo / bridge：下の帯に横書き（正面の顔・空を見上げる顔に被らない）。16文字以上は段に分ける
  return {
    vertical: false,
    windy: line.kind === 'chorus',
    style: {
      position: 'absolute',
      left: 40,
      right: 40,
      top: '73%',
      display: 'flex',
      justifyContent: 'center',
      textAlign: 'center',
      whiteSpace: 'nowrap',
    },
    fontSize: 66,
    spacing: '0.14em',
  };
};

const ShortLyrics: React.FC<{ t: number; from: number }> = ({ t, from }) => {
  const active = LYRICS.map((line, idx) => ({ line, idx })).filter(
    // 切り出し開始より前の行は出さない（途中から始まる行は中途半端に見えるので）
    ({ line }) => line.start >= from - 0.3 && t >= line.start - 0.18 && t <= line.end + 1.35,
  );
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {active.map(({ line, idx }) => {
        const light = isLightAt(t) && line.kind !== 'whiteout';
        const p = placementFor(line, idx);
        return (
          <div key={line.start} style={p.style}>
            <div
              style={{
                fontFamily: line.kind === 'whisper' || line.kind === 'whiteout' ? EN : JP,
                fontSize: p.fontSize,
                letterSpacing: p.spacing,
                lineHeight: 1.5,
                color: light ? '#182230' : '#f5f9ff',
                textShadow: light
                  ? '0 0 24px rgba(255,255,255,0.98), 0 2px 10px rgba(255,255,255,0.85)'
                  : '0 2px 26px rgba(4, 10, 22, 0.92), 0 0 20px rgba(175, 218, 255, 0.42)',
              }}
            >
              {!p.vertical && line.kind !== 'whiteout' && line.text.length >= 16 ? (
                // 横書きで長い行は全角スペースで段に分ける（縦画面の幅に収める）
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  {line.text.split('　').map((part, i) => (
                    <div key={i}>{renderSnowLine({ ...line, text: part, start: line.start + i * 0.35, accent: line.accent && part.includes(line.accent) ? line.accent : undefined }, t, false, p.windy, light)}</div>
                  ))}
                </div>
              ) : (
                renderSnowLine(line, t, p.vertical, p.windy, light)
              )}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ───────── タイトル（上） ─────────
const Title: React.FC<{ lt: number; light: boolean; outNow: boolean }> = ({ lt, light, outNow }) => {
  const big = 1 - interpolate(lt, [2.4, 3.2], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.sin) });
  const fg = light ? '#182230' : '#f5f9ff';
  const shadow = light ? '0 0 18px rgba(255,255,255,0.95)' : '0 2px 18px rgba(4,10,22,0.85)';
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 150 - 30 * (1 - big), textAlign: 'center', color: fg, textShadow: shadow }}>
      <div style={{ fontFamily: JP, fontSize: 88 + 60 * big, letterSpacing: '0.1em', lineHeight: 1.1 }}>白</div>
      <div style={{ fontFamily: JP, fontSize: 34 + 6 * big, letterSpacing: '0.5em', paddingLeft: '0.5em', marginTop: 10, opacity: 0.85 }}>六ツ扉</div>
      <div style={{ fontFamily: EN, fontSize: 36, letterSpacing: '0.3em', paddingLeft: '0.3em', marginTop: 14, opacity: 0.7 + 0.3 * big }}>
        {outNow ? 'Out Now' : '2026.12.25 Release'}
      </div>
    </div>
  );
};

// ④ 当日告知
const Announce: React.FC<{ lt: number; len: number }> = ({ lt, len }) => {
  const a = interpolate(lt, [len - 9, len - 8], [0, 1], CLAMP);
  const rise = (1 - a) * 30;
  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        right: 60,
        bottom: 250,
        padding: '34px 20px',
        textAlign: 'center',
        opacity: a,
        transform: `translateY(${rise}px)`,
        background: 'rgba(24, 34, 48, 0.82)',
        color: '#f5f9ff',
        fontFamily: JP,
        borderRadius: 10,
      }}
    >
      <div style={{ fontSize: 56, letterSpacing: '0.12em' }}>本日 配信スタート</div>
      <div style={{ fontSize: 34, letterSpacing: '0.08em', marginTop: 12, opacity: 0.85 }}>Spotify・Apple Music ほか</div>
      <div style={{ fontSize: 48, letterSpacing: '0.1em', marginTop: 22 }}>今夜20:00 MV公開</div>
    </div>
  );
};

// ───────── 本体 ─────────
export const ShiroShort: React.FC<ShiroShortProps> = ({ from, to, announce = false }) => {
  const local = useCurrentFrame();
  const startFrame = Math.round(from * FPS);
  const t = (startFrame + local) / FPS;
  const lt = local / FPS;
  const len = to - from;

  const focus = focusAt(t);
  const offsetX = W / 2 - focus * SRC_W * SCALE;

  const fadeIn = clamp01(lt / 0.3);
  const fadeOut = 1 - clamp01((lt - (len - 0.6)) / 0.6);
  const volume = (f: number) => {
    const s = f / FPS;
    return clamp01(s / 0.2) * (1 - clamp01((s - (len - 0.6)) / 0.6));
  };
  const light = isLightAt(t);

  return (
    <AbsoluteFill style={{ backgroundColor: '#06090f', overflow: 'hidden' }}>
      <Audio src={staticFile('shiro/shiro.mp3')} startFrom={startFrame} volume={volume} />
      <AbsoluteFill style={{ opacity: fadeIn * fadeOut }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: SRC_W,
            height: SRC_H,
            transformOrigin: '0 0',
            transform: `translateX(${offsetX}px) scale(${SCALE})`,
          }}
        >
          <Sequence from={-startFrame} layout="none">
            <AbsoluteFill style={{ width: SRC_W, height: SRC_H }}>
              <Shiro visualOnly />
            </AbsoluteFill>
          </Sequence>
        </div>
        {/* 下の歌詞帯を読みやすく（明るいアウトロでは出さない） */}
        {!light && (
          <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(4,8,16,0.45) 0%, transparent 18%, transparent 62%, rgba(4,8,16,0.55) 86%)' }} />
        )}
        <Title lt={lt} light={light} outNow={announce} />
        <ShortLyrics t={t} from={from} />
        {announce && <Announce lt={lt} len={len} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};


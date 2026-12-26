// December Lights — フル尺MV用 キネティック・リリック＆タイトルカード（1920×1080 / 30fps）
// 劇場版アニメMV風：セクションごとに配置と動きを変え、キャラの顔（画面中央）を避けて読みやすく見せる。
// 時刻はすべて曲全体の秒 t。Math.random() は使わない（揺らぎは mulberry32 で決定論的に作る）。
import React from "react";
import { AbsoluteFill } from "remotion";

const JP_FONT = "'DLF Shippori', 'Yu Mincho', 'Noto Serif CJK JP', serif";
const EN_FONT = "'DLF Cormorant Italic', 'DLF Shippori', Georgia, serif";
const EN_UPRIGHT = "'DLF Cormorant', 'DLF Shippori', Georgia, serif";
import {
  LYRICS,
  type Lyric,
  type SectionId,
  beatPulse,
  clamp01,
  easeInOut,
  easeOut,
  isChorus,
  lerp,
  lyricAt,
  mulberry32,
  sectionAt,
  smoothstep,
} from "./fullData";

/* ------------------------------------------------------------------ */
/* 共通                                                                  */
/* ------------------------------------------------------------------ */
const BAR = 54; // シネスコ帯（FullMV の Overlay と同じ高さ）
const INK = "2,3,10";
const GOLD = "255,214,150";
const ICE = "170,210,255";

type Layout = "vr" | "vl" | "pre" | "hook" | "chorusJp" | "bridge" | "outro";
type Guard = "bottom" | "right" | "left";

const layoutOf = (l: Lyric, idx: number): Layout => {
  const s: SectionId = sectionAt(l.sec + 0.1);
  if (l.english) return "hook";
  switch (s) {
    case "verse1":
    case "verse2":
      return idx % 2 === 0 ? "vr" : "vl";
    case "pre1":
    case "pre2":
      return "pre";
    case "bridgeA":
    case "bridgeB":
      return "bridge";
    case "outro":
      return "outro";
    default:
      return "chorusJp";
  }
};

const LAYOUTS: Layout[] = LYRICS.map((l, i) => layoutOf(l, i));

const guardOf = (k: Layout): Guard => (k === "vr" ? "right" : k === "vl" ? "left" : "bottom");
const guardStrength = (k: Layout): number => (k === "bridge" ? 0.7 : k === "outro" ? 0.85 : 1);

/** 行ごとの経過時間・尺・退場進行度 */
const clockOf = (l: Lyric, t: number, exitMax: number) => {
  const dur = l.hideAt - l.showAt;
  const ex = Math.min(exitMax, dur * 0.32);
  return { lt: t - l.showAt, dur, exitP: smoothstep(l.hideAt - ex, l.hideAt, t) };
};

/** 退場を文字順に少しずらす（0..1） */
const staggerExit = (exitP: number, i: number, n: number, spread: number): number =>
  clamp01(exitP * (1 + spread) - (n <= 1 ? 0 : (i / (n - 1)) * spread));

const glyphCount = (text: string) => Array.from(text.replace(/ /g, "")).length;

/**
 * 半角スペース区切りのフレーズ → 1文字ずつの inline-block。
 * styleFor(通し番号, 総文字数, フレーズ番号, フレーズ内番号)
 */
const GlyphPhrases: React.FC<{
  text: string;
  gap: string;
  vertical?: boolean;
  phraseStyle?: (phrase: number) => React.CSSProperties;
  styleFor: (i: number, n: number, phrase: number, j: number) => React.CSSProperties;
}> = ({ text, gap, vertical = false, phraseStyle, styleFor }) => {
  const phrases = text.split(" ").filter((p) => p.length > 0);
  const n = glyphCount(text);
  let ci = 0;
  return (
    <>
      {phrases.map((ph, pi) => (
        <span
          key={pi}
          style={{
            display: "inline-block",
            whiteSpace: "nowrap",
            ...(pi > 0 ? (vertical ? { marginTop: gap } : { marginLeft: gap }) : {}),
            ...(phraseStyle ? phraseStyle(pi) : {}),
          }}
        >
          {Array.from(ph).map((ch, j) => {
            const i = ci++;
            return (
              <span key={j} style={{ display: "inline-block", willChange: "transform", ...styleFor(i, n, pi, j) }}>
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </>
  );
};

/** 文字の上を駆け抜ける光沢シマー（ベース文字＋同形の background-clip:text 層を重ねる） */
const ShimmerText: React.FC<{
  text: string;
  style: React.CSSProperties;
  letterSpacingEm: number;
  pos: number; // シマー光帯の位置（%）。-30〜130 で画面外
  strength: number;
}> = ({ text, style, letterSpacingEm, pos, strength }) => {
  // 末尾の字間ぶんを左にも足して、光学的に中央へ揃える
  const padding = `0.05em 0.2em 0.12em calc(0.2em + ${letterSpacingEm}em)`;
  const band =
    `linear-gradient(105deg, rgba(255,255,255,0) ${pos - 16}%, rgba(255,226,160,0.5) ${pos - 6}%, ` +
    `rgba(255,255,255,1) ${pos}%, rgba(255,210,135,0.75) ${pos + 5}%, rgba(255,255,255,0) ${pos + 15}%)`;
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      <span style={{ ...style, display: "inline-block", whiteSpace: "nowrap", padding }}>{text}</span>
      {strength > 0.002 && pos > -30 && pos < 130 ? (
        <span
          aria-hidden
          style={{
            ...style,
            position: "absolute",
            left: 0,
            top: 0,
            display: "inline-block",
            whiteSpace: "nowrap",
            padding,
            color: "transparent",
            textShadow: "none",
            backgroundImage: band,
            backgroundClip: "text",
            WebkitBackgroundClip: "text",
            opacity: strength,
          }}
        >
          {text}
        </span>
      ) : null}
    </span>
  );
};

/** 中央から左右に伸びる極細ライン＋中央の ✦ */
const StarRule: React.FC<{ width: number; grow: number; glow: number; star?: boolean; starSize?: number; color?: string }> = ({
  width,
  grow,
  glow,
  star = true,
  starSize = 18,
  color = GOLD,
}) => {
  const half = (width / 2) * grow;
  const line = (dir: "left" | "right") => (
    <div
      style={{
        width: half,
        height: 1,
        background: `linear-gradient(${dir === "left" ? "270deg" : "90deg"}, rgba(${color},0.95) 0%, rgba(${color},0.55) 55%, rgba(${color},0) 100%)`,
        boxShadow: `0 0 ${4 + glow * 6}px rgba(${color},${0.35 + glow * 0.35})`,
      }}
    />
  );
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
      {line("left")}
      {star ? (
        <span
          style={{
            fontFamily: EN_UPRIGHT,
            fontSize: starSize,
            lineHeight: 1,
            margin: `0 ${starSize * 0.7}px`,
            color: `rgba(255,240,205,${0.55 + glow * 0.45})`,
            opacity: smoothstep(0.15, 0.6, grow),
            transform: `scale(${0.8 + grow * 0.2 + glow * 0.28})`,
            textShadow: `0 0 ${6 + glow * 14}px rgba(${color},${0.6 + glow * 0.4})`,
          }}
        >
          ✦
        </span>
      ) : (
        <span style={{ width: 0 }} />
      )}
      {line("right")}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 視認性ガード（歌詞が出ている間だけ、ふわっと暗くする）                 */
/* ------------------------------------------------------------------ */
const guardLevels = (t: number): Record<Guard, number> => {
  const g: Record<Guard, number> = { bottom: 0, right: 0, left: 0 };
  for (let i = 0; i < LYRICS.length; i++) {
    const l = LYRICS[i];
    if (t < l.showAt - 0.6 || t > l.hideAt + 1.0) continue;
    const env = smoothstep(l.showAt - 0.45, l.showAt + 0.3, t) * (1 - smoothstep(l.hideAt - 0.1, l.hideAt + 0.85, t));
    const k = guardOf(LAYOUTS[i]);
    g[k] = Math.max(g[k], env * guardStrength(LAYOUTS[i]));
  }
  return g;
};

const LyricGuard: React.FC<{ t: number }> = ({ t }) => {
  const g = guardLevels(t);
  return (
    <>
      {g.bottom > 0.001 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 420,
            opacity: g.bottom,
            background: `linear-gradient(to top, rgba(${INK},0.64) 0%, rgba(${INK},0.42) 28%, rgba(${INK},0.15) 62%, rgba(${INK},0) 100%)`,
          }}
        />
      ) : null}
      {(["right", "left"] as const).map((side) =>
        g[side] > 0.001 ? (
          <div
            key={side}
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              [side]: 0,
              width: 470,
              opacity: g[side],
              background: `linear-gradient(to ${side === "right" ? "left" : "right"}, rgba(${INK},0.58) 0%, rgba(${INK},0.34) 38%, rgba(${INK},0.1) 72%, rgba(${INK},0) 100%)`,
              WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%)",
              maskImage: "linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%)",
            }}
          />
        ) : null,
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Verse：縦書き（右端／左端）。雪の結晶が合焦するように浮かび、白い息のように溶ける */
/* ------------------------------------------------------------------ */
const VERSE_SIZE = 46;
const VERSE_LS = 0.16;

const VerseVertical: React.FC<{ l: Lyric; t: number; side: "right" | "left" }> = ({ l, t, side }) => {
  const { lt, dur, exitP } = clockOf(l, t, 0.55);
  const n = glyphCount(l.text);
  const phrases = l.text.split(" ").filter((p) => p.length > 0).length;
  const stg = Math.min(0.075, Math.min(1.0, dur * 0.35) / Math.max(1, n - 1));
  const charDur = 0.55;
  const rnd = mulberry32(Math.round(l.sec * 1000) + 17);
  const jitter = Array.from({ length: n }, () => (rnd() - 0.5) * 10);
  const tone = side === "right" ? GOLD : ICE;

  // 縦の光のヘアライン：頭が伸び、尾が追いかけて消える
  const L = n * VERSE_SIZE * (1 + VERSE_LS) + (phrases - 1) * VERSE_SIZE * 0.9 + 40;
  const head = easeOut(clamp01(lt / 1.0), 3) * L;
  const tail = easeInOut(clamp01((lt - 0.7) / 1.4)) * L;
  const lineOp = (1 - exitP) * smoothstep(0, 0.15, lt);
  const top = 150;
  const inner = 96 + VERSE_SIZE + 30;

  return (
    <>
      {head - tail > 0.5 ? (
        <div
          style={{
            position: "absolute",
            top: top - 20 + tail,
            [side]: inner,
            width: 1,
            height: head - tail,
            opacity: lineOp,
            background: `linear-gradient(to bottom, rgba(${tone},0) 0%, rgba(${tone},0.85) 70%, rgba(255,255,255,0.95) 100%)`,
            boxShadow: `0 0 6px rgba(${tone},0.55)`,
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          top,
          [side]: 96,
          writingMode: "vertical-rl",
          fontFamily: JP_FONT,
          fontSize: VERSE_SIZE,
          fontWeight: 600,
          letterSpacing: `${VERSE_LS}em`,
          lineHeight: 1,
          color: "#f6f8ff",
          whiteSpace: "nowrap",
        }}
      >
        <GlyphPhrases
          text={l.text}
          gap="0.9em"
          vertical
          styleFor={(i) => {
            const p = easeOut(clamp01((lt - i * stg) / charDur), 2.6);
            const ex = staggerExit(exitP, i, n, 0.5);
            const blur = (1 - p) * 7 + ex * 8;
            return {
              opacity: p * (1 - ex),
              transform: `translate(${jitter[i] * (1 - p)}px, ${(1 - p) * 12 - ex * 20}px) scale(${1.14 - 0.14 * p + ex * 0.04})`,
              filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
              textShadow: `0 0 ${10 + (1 - p) * 16}px rgba(${tone},${0.35 + (1 - p) * 0.4}), 0 2px 12px rgba(0,0,0,0.85)`,
            };
          }}
        />
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Pre-Chorus：下部オフセット配置。光のラインが走ってからフレーズが時間差で  */
/* ------------------------------------------------------------------ */
const PreChorus: React.FC<{ l: Lyric; t: number; idx: number }> = ({ l, t, idx }) => {
  const { lt, exitP } = clockOf(l, t, 0.45);
  const side: "left" | "right" = idx % 2 === 0 ? "left" : "right";
  const phrases = l.text.split(" ").filter((p) => p.length > 0);
  const n = glyphCount(l.text);
  const lineGrow = easeOut(clamp01(lt / 0.45), 3);
  const lineOp = (0.3 + 0.7 * (1 - smoothstep(0.55, 1.7, lt))) * (1 - exitP);
  const sweep = clamp01(lt / 0.6); // ライン上を走る光点
  const dir = side === "left" ? 1 : -1;
  const lineW = 560;

  // フレーズごとの開始時刻（前半 → 後半を時間差で）
  const phraseStart = (k: number) => 0.2 + k * 0.4;

  return (
    <div
      style={{
        position: "absolute",
        bottom: BAR + 78,
        [side]: 230,
        display: "flex",
        flexDirection: "column",
        alignItems: side === "left" ? "flex-start" : "flex-end",
      }}
    >
      <div style={{ position: "relative", width: lineW, height: 1, marginBottom: 22, opacity: lineOp }}>
        <div
          style={{
            position: "absolute",
            top: 0,
            [side]: 0,
            width: lineW * lineGrow,
            height: 1,
            background: `linear-gradient(${side === "left" ? "90deg" : "270deg"}, rgba(${GOLD},0.95) 0%, rgba(255,255,255,0.8) 35%, rgba(${ICE},0.35) 75%, rgba(${ICE},0) 100%)`,
            boxShadow: `0 0 6px rgba(${GOLD},0.5)`,
          }}
        />
        {sweep < 1 ? (
          <div
            style={{
              position: "absolute",
              top: -2,
              [side]: lineW * lineGrow - 40,
              width: 80,
              height: 5,
              borderRadius: 3,
              opacity: 1 - sweep,
              background: "radial-gradient(ellipse at center, rgba(255,255,255,0.95) 0%, rgba(255,226,170,0.5) 40%, rgba(255,226,170,0) 75%)",
            }}
          />
        ) : null}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: side === "left" ? "flex-start" : "flex-end",
          fontFamily: JP_FONT,
          fontSize: 48,
          fontWeight: 600,
          letterSpacing: "0.14em",
          lineHeight: 1.25,
          color: "#f6f8ff",
        }}
      >
        {phrases.map((ph, k) => (
          <div
            key={k}
            style={{
              whiteSpace: "nowrap",
              marginTop: k > 0 ? 6 : 0,
              [side === "left" ? "marginLeft" : "marginRight"]: k > 0 ? "2.2em" : 0,
            }}
          >
            <GlyphPhrases
              text={ph}
              gap="0"
              styleFor={(_i, m, _pi, j) => {
                const gi = phrases.slice(0, k).reduce((s, p) => s + Array.from(p).length, 0) + j;
                const p = easeOut(clamp01((lt - phraseStart(k) - j * Math.min(0.04, 0.4 / Math.max(1, m))) / 0.5), 2.8);
                const ex = staggerExit(exitP, gi, n, 0.45);
                const blur = (1 - p) * 6 + ex * 6;
                return {
                  opacity: p * (1 - ex),
                  transform: `translate(${-dir * 18 * (1 - p)}px, ${-ex * 12}px)`,
                  filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
                  textShadow: `0 0 14px rgba(${ICE},0.4), 0 2px 14px rgba(0,0,0,0.9)`,
                };
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Chorus 英語フック：斜体セリフ＋字間収束＋シマー＋上下ライン ✦          */
/* ------------------------------------------------------------------ */
const Hook: React.FC<{ l: Lyric; t: number; gentle: boolean }> = ({ l, t, gentle }) => {
  const { lt, exitP } = clockOf(l, t, gentle ? 1.3 : 0.45);
  const enterP = easeOut(clamp01(lt / 1.15), 3);
  const ls = lerp(0.24, 0.045, enterP);
  const blur = (1 - easeOut(clamp01(lt / 0.6), 2)) * 10 + exitP * (gentle ? 11 : 6);
  const op = smoothstep(0, 0.35, lt) * (1 - exitP);
  const pulse = beatPulse(t) * (isChorus(t) ? 1 : 0.45) * (gentle ? 0.5 : 1);
  const sweep = clamp01((lt - 0.3) / 1.35);
  const pos = lerp(-28, 128, easeInOut(sweep));
  const lineP = easeOut(clamp01((lt - 0.15) / 0.95), 3);
  const size = gentle ? 70 : 78;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: BAR + 54,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: op,
        transform: `translateY(${-exitP * (gentle ? 26 : 8)}px)`,
      }}
    >
      <StarRule width={720} grow={lineP} glow={pulse} starSize={18} />
      <div style={{ margin: "10px 0 8px", filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined }}>
        <ShimmerText
          text={l.text}
          letterSpacingEm={ls}
          pos={pos}
          strength={1 - exitP}
          style={{
            fontFamily: EN_FONT,
            fontStyle: "italic",
            fontWeight: 500,
            fontSize: size,
            lineHeight: 1.15,
            letterSpacing: `${ls}em`,
            color: "#fff3d6",
            textShadow:
              `0 0 ${14 + pulse * 16}px rgba(255,206,130,${0.5 + pulse * 0.32}), ` +
              `0 0 2px rgba(255,255,255,0.7), 0 3px 18px rgba(0,0,0,0.85)`,
          }}
        />
      </div>
      <StarRule width={520} grow={easeOut(clamp01((lt - 0.3) / 0.95), 3)} glow={pulse * 0.6} star={false} />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Chorus 日本語：フレーズ＋文字スタガー（浮上・ブラー解除・スケール収束）  */
/* ------------------------------------------------------------------ */
const ChorusJp: React.FC<{ l: Lyric; t: number }> = ({ l, t }) => {
  const { lt, dur, exitP } = clockOf(l, t, 0.45);
  const n = glyphCount(l.text);
  const stg = Math.min(0.05, Math.min(0.75, dur * 0.25) / Math.max(1, n - 1));
  const pulse = beatPulse(t);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: BAR + 76,
        display: "flex",
        justifyContent: "center",
        fontFamily: JP_FONT,
        fontSize: 52,
        fontWeight: 600,
        letterSpacing: "0.12em",
        lineHeight: 1.2,
        color: "#fbfaf6",
        whiteSpace: "nowrap",
      }}
    >
      <GlyphPhrases
        text={l.text}
        gap="0.85em"
        styleFor={(i, _n, pi) => {
          const p = easeOut(clamp01((lt - i * stg - pi * 0.12) / 0.55), 2.8);
          const ex = staggerExit(exitP, i, n, 0.4);
          const blur = (1 - p) * 6 + ex * 5;
          return {
            opacity: p * (1 - ex),
            transform: `translateY(${(1 - p) * 18 - ex * 10}px) scale(${1.1 - 0.1 * p})`,
            filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
            textShadow:
              `0 0 2px rgba(255,255,255,0.85), 0 0 ${16 + pulse * 10}px rgba(255,234,196,${0.42 + pulse * 0.2}), ` +
              `0 0 38px rgba(255,214,150,0.18), 0 2px 12px rgba(0,0,0,0.85)`,
          };
        }}
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Bridge：呼吸する広い字間、一文字ずつ光を宿して消えていく              */
/* ------------------------------------------------------------------ */
const Bridge: React.FC<{ l: Lyric; t: number }> = ({ l, t }) => {
  const { lt, dur, exitP } = clockOf(l, t, 1.0);
  const n = glyphCount(l.text);
  const stg = Math.min(0.14, (dur * 0.4) / Math.max(1, n));
  const breathe = 0.34 + 0.05 * Math.sin(lt * 1.6);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: BAR + 92,
        display: "flex",
        justifyContent: "center",
        fontFamily: JP_FONT,
        fontSize: 40,
        fontWeight: 600,
        letterSpacing: `${breathe}em`,
        paddingLeft: `${breathe}em`,
        lineHeight: 1.2,
        color: "#f4f6ff",
        whiteSpace: "nowrap",
      }}
    >
      <GlyphPhrases
        text={l.text}
        gap="0.6em"
        styleFor={(i) => {
          const d = lt - i * stg;
          const p = easeOut(clamp01(d / 0.9), 2.2);
          const flareIn = smoothstep(0, 0.3, d) * (1 - smoothstep(0.3, 1.3, d));
          const ex = staggerExit(exitP, i, n, 0.6);
          const flareOut = Math.sin(Math.PI * ex) * 0.7;
          const flare = Math.max(flareIn, flareOut);
          const blur = (1 - p) * 8 + ex * 6;
          return {
            opacity: p * (1 - ex),
            transform: `translateY(${(1 - p) * 8 - ex * 10}px)`,
            filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
            textShadow:
              `0 0 ${6 + flare * 22}px rgba(255,244,220,${0.28 + flare * 0.6}), ` + `0 2px 12px rgba(0,0,0,0.8)`,
          };
        }}
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Outro：白い息が光に溶ける（ゆっくり上へ漂いながらブラー＆フェード）     */
/* ------------------------------------------------------------------ */
const Outro: React.FC<{ l: Lyric; t: number }> = ({ l, t }) => {
  const { lt, dur, exitP } = clockOf(l, t, 1.5);
  const n = glyphCount(l.text);
  const stg = Math.min(0.09, (dur * 0.3) / Math.max(1, n - 1));
  const rnd = mulberry32(Math.round(l.sec * 1000) + 91);
  const drift = Array.from({ length: n }, () => (rnd() - 0.5) * 14);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: BAR + 92,
        display: "flex",
        justifyContent: "center",
        fontFamily: JP_FONT,
        fontSize: 46,
        fontWeight: 600,
        letterSpacing: "0.22em",
        paddingLeft: "0.22em",
        lineHeight: 1.2,
        color: "#f6f8ff",
        whiteSpace: "nowrap",
      }}
    >
      <GlyphPhrases
        text={l.text}
        gap="0.8em"
        styleFor={(i) => {
          const p = easeOut(clamp01((lt - i * stg) / 0.85), 2.2);
          const ex = easeInOut(staggerExit(exitP, i, n, 0.5));
          const blur = (1 - p) * 7 + ex * 12;
          return {
            opacity: p * (1 - ex),
            transform: `translate(${drift[i] * ex}px, ${(1 - p) * 10 - ex * 34}px) scale(${1 + ex * 0.08})`,
            filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
            textShadow: `0 0 ${12 + ex * 20}px rgba(235,242,255,${0.38 + ex * 0.3}), 0 2px 12px rgba(0,0,0,0.8)`,
          };
        }}
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 公開コンポーネント                                                    */
/* ------------------------------------------------------------------ */
export const DramaticLyricsWide: React.FC<{ t: number }> = ({ t }) => {
  const cur = lyricAt(t);
  let body: React.ReactNode = null;
  if (cur) {
    const l = cur.lyric;
    const idx = LYRICS.indexOf(l);
    const layout = LAYOUTS[idx];
    switch (layout) {
      case "vr":
        body = <VerseVertical l={l} t={t} side="right" />;
        break;
      case "vl":
        body = <VerseVertical l={l} t={t} side="left" />;
        break;
      case "pre":
        body = <PreChorus l={l} t={t} idx={idx} />;
        break;
      case "hook":
        body = <Hook l={l} t={t} gentle={sectionAt(l.sec + 0.1) === "outro"} />;
        break;
      case "bridge":
        body = <Bridge l={l} t={t} />;
        break;
      case "outro":
        body = <Outro l={l} t={t} />;
        break;
      default:
        body = <ChorusJp l={l} t={t} />;
    }
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <LyricGuard t={t} />
      {body}
    </AbsoluteFill>
  );
};

export const DramaticTitleCard: React.FC<{ t: number; from: number; to: number; scale: number; y?: string }> = ({
  t,
  from,
  to,
  scale,
  y = "46%",
}) => {
  if (t < from || t > to) return null;
  const a = Math.min(smoothstep(from, from + 1.4, t), 1 - smoothstep(to - 1.3, to, t));
  const lt = t - from;
  const p = easeOut((t - from) / (to - from), 1.6);
  const ls = 0.34 - p * 0.24;
  const titleBlur = (1 - smoothstep(0, 1.3, lt)) * 10;
  const lineP = easeOut(clamp01((lt - 0.6) / 1.7), 3);
  const sub = smoothstep(0.9, 2.3, lt);
  const sweep = clamp01((lt - 1.1) / 2.1);
  const pos = lerp(-28, 128, easeInOut(sweep));
  const pulse = beatPulse(t) * 0.6;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: a }}>
      {/* 楕円のソフトダークヴェール */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse ${1150 * scale}px ${440 * scale}px at 50% ${y}, rgba(${INK},0.6) 0%, rgba(${INK},0.36) 42%, rgba(${INK},0.12) 72%, rgba(${INK},0) 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: y,
          left: 0,
          right: 0,
          transform: "translateY(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div style={{ filter: titleBlur > 0.05 ? `blur(${titleBlur.toFixed(2)}px)` : undefined }}>
          <ShimmerText
            text="December Lights"
            letterSpacingEm={ls}
            pos={pos}
            strength={1}
            style={{
              fontFamily: EN_FONT,
              fontStyle: "italic",
              fontWeight: 500,
              fontSize: 150 * scale,
              lineHeight: 1.1,
              letterSpacing: `${ls}em`,
              color: "#fff4d8",
              textShadow:
                `0 0 ${30 * scale}px rgba(255,200,110,${0.75 + pulse * 0.2}), ` +
                `0 0 ${80 * scale}px rgba(255,170,80,0.4), 0 4px 18px rgba(0,0,0,0.6)`,
            }}
          />
        </div>
        <div style={{ marginTop: 6 * scale }}>
          <StarRule width={920 * scale} grow={lineP} glow={pulse} starSize={22 * scale} />
        </div>
        <div
          style={{
            marginTop: 16 * scale,
            fontFamily: JP_FONT,
            fontSize: 30 * scale,
            letterSpacing: "0.6em",
            paddingLeft: "0.6em",
            color: "rgba(240,236,255,0.9)",
            textShadow: "0 0 10px rgba(255,236,200,0.3), 0 2px 12px rgba(0,0,0,0.8)",
            opacity: sub,
            transform: `translateY(${(1 - sub) * 8}px)`,
            filter: sub < 0.99 ? `blur(${((1 - sub) * 4).toFixed(2)}px)` : undefined,
          }}
        >
          六ツ扉
        </div>
      </div>
    </AbsoluteFill>
  );
};

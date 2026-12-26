import React from "react";
import { random } from "remotion";
import { loadFont as loadZenKaku } from "@remotion/google-fonts/ZenKakuGothicNew";
import { audioData } from "./audioData";
import { LyricLine } from "./timeline";

/**
 * タイポグラフィ・グリッチの歌詞。
 * - 文字はノイズ記号から「解読」されるように1文字ずつ現れる（RGBずれのゴースト付き）
 * - Aメロ：小さめ・静か。ときどきキーワードが大きくなり、1行に1回くらい小細工（文字が落ちる／反転／再スクランブル／ずれ）
 * - サビ：大きく、句ごとに叩きつける。キックでずれ、背後に巨大な輪郭文字が漂う
 * - 英語のフック：単語ごとに叩きつけ、STRONG はドロップの瞬間に大きく
 */

const FONT_JP = "'INTS Glitch', 'INTS Shippori', serif";
const FONT_EN = "'INTS Cormorant', Georgia, serif";

// 手前の日本語の歌詞は読みやすいゴシック。英語と背後の輪郭文字は上の FONT_JP / FONT_EN のまま
const FRONT = {
  jp: process.env.REMOTION_ASTRA_PLATES === "1" ? "Zen Kaku Gothic New" : loadZenKaku("normal", { weights: ["700"], ignoreTooManyRequestsWarning: true }).fontFamily,
  en: FONT_EN,
  w: 700,
  wEn: 600,
};
const CYAN = "#52e8ff";
const PINK = "#ff2e93";
const SCRAMBLE = Array.from("▓▒░█#/|<>=+*01アイウカキクサシスタチツナニヌハヒフマミムヤユラリルワン");

type Mode = "verse" | "chorus" | "hookEn" | "quietEn";
type Trick = "drop" | "invert" | "rescramble" | "shift" | "none";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

interface Glyph {
  ch: string;
  i: number;
  word: number;
  accent: boolean;
  /** 行頭からの出現秒 */
  at: number;
}

const scrambleAt = (seed: string) => SCRAMBLE[Math.floor(random(seed) * SCRAMBLE.length)];

function buildGlyphs(line: LyricLine, mode: Mode): Glyph[] {
  const chars = Array.from(line.text);
  let aS = -1;
  let aE = -1;
  if (line.accent) {
    const idx = line.text.indexOf(line.accent);
    if (idx >= 0) {
      aS = Array.from(line.text.slice(0, idx)).length;
      aE = aS + Array.from(line.accent).length;
    }
  }
  let word = 0;
  const glyphs: Glyph[] = chars.map((ch, i) => {
    const g: Glyph = { ch, i, word, accent: i >= aS && i < aE, at: 0 };
    if (ch === " ") word++;
    return g;
  });
  const nWords = word + 1;
  const dur = line.end - line.start;

  if (mode === "hookEn") {
    // STRONG をドロップの瞬間に合わせ、前の単語はそこまでに均等に並べる
    const words = line.text.split(" ");
    const strongIdx = words.findIndex((w) => w.toLowerCase().startsWith("strong"));
    const strongAt = line.strongAt !== undefined ? line.strongAt - line.start : dur * 0.5;
    const before = Math.max(1, strongIdx);
    const wordAt = words.map((_, w) => {
      if (strongIdx < 0) return w * 0.22;
      if (w < strongIdx) return (w / before) * Math.max(0.2, strongAt - 0.18);
      if (w === strongIdx) return strongAt;
      return strongAt + 0.42 + (w - strongIdx - 1) * 0.16;
    });
    glyphs.forEach((g) => (g.at = wordAt[g.word] + (g.i % 3) * 0.008));
    if (strongIdx >= 0) glyphs.forEach((g) => (g.accent = g.word === strongIdx));
  } else if (mode === "chorus") {
    const step = Math.min(0.3, (dur * 0.45) / Math.max(1, nWords - 1));
    let k = 0;
    let lastWord = 0;
    glyphs.forEach((g) => {
      if (g.word !== lastWord) {
        k = 0;
        lastWord = g.word;
      }
      g.at = g.word * step + k * 0.022;
      k++;
    });
  } else {
    const stagger = mode === "quietEn" ? 0.05 : 0.042;
    glyphs.forEach((g) => (g.at = g.i * stagger));
  }
  return glyphs;
}

function pickTrick(line: LyricLine, mode: Mode): Trick {
  if (line.trick) return line.trick;
  if (mode === "hookEn" || mode === "quietEn") return "none";
  const r = random(`ints-trick-${line.start}`);
  if (mode === "chorus") return r < 0.35 ? "shift" : r < 0.6 ? "rescramble" : "none";
  return r < 0.22 ? "drop" : r < 0.42 ? "invert" : r < 0.6 ? "rescramble" : r < 0.75 ? "shift" : "none";
}

/** 1行ぶんの文字列（ゴースト層と本体で同じレイアウトになるよう同じ関数で描く） */
const GlyphRow: React.FC<{
  glyphs: Glyph[];
  local: number;
  frame: number;
  mode: Mode;
  fontSize: number;
  accentScale: number;
  color: string | null;
  textShadow?: string;
  trick: Trick;
  trickOn: number;
  trickIdx: number[];
  seed: string;
}> = ({ glyphs, local, frame, mode, fontSize, accentScale, color, textShadow, trick, trickOn, trickIdx, seed }) => {
  const k = Math.floor(frame / 2);
  const decode = mode === "verse" ? 0.15 : mode === "quietEn" ? 0.18 : 0.1;
  const isEn = mode === "hookEn" || mode === "quietEn";
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", whiteSpace: "pre" }}>
      {glyphs.map((g) => {
        const size = fontSize * (g.accent ? accentScale : 1);
        if (g.ch === " ") return <span key={g.i} style={{ width: size * (isEn ? 0.32 : 0.5) }} />;
        const l = local - g.at;
        const shown = l >= 0;
        const decoding = shown && l < decode;
        const rescr = trick === "rescramble" && trickOn > 0 && trickIdx.includes(g.i);
        const scr = decoding || rescr;
        // 句の叩きつけ（サビとフック）：出た瞬間に大きく、すぐ戻る
        const slam =
          (mode === "chorus" || mode === "hookEn") && shown && l < 0.14 ? 1 - easeOut(l / 0.14) : 0;
        const scale = 1 + slam * (g.accent ? 0.55 : 0.32);
        let dy = 0;
        let rot = 0;
        if (trick === "drop" && trickIdx.includes(g.i)) {
          dy = trickOn * size * 0.42;
          rot = -trickOn * 8;
        }
        const inverted = trick === "invert" && g.accent && trickOn > 0 && random(`ints-inv-${seed}-${k}`) > 0.35;
        const fg = color ?? (inverted ? "#0a0b10" : g.accent ? "#ffffff" : "rgba(244,246,252,0.95)");
        return (
          <span
            key={g.i}
            style={{
              position: "relative",
              display: "inline-block",
              fontSize: size,
              lineHeight: 1.08,
              transform: `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
              transformOrigin: "50% 85%",
              background: inverted && color === null ? "#f2f4fb" : undefined,
              boxShadow: inverted && color === null ? `0 0 18px ${PINK}` : undefined,
            }}
          >
            {/* 幅を保つための本物の文字（解読中は見えない） */}
            <span
              style={{
                color: fg,
                opacity: shown && !scr ? 1 : 0,
                textShadow: inverted ? undefined : textShadow,
              }}
            >
              {g.ch}
            </span>
            {shown && scr && (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  textAlign: "center",
                  color: color ?? (random(`ints-sc-c-${seed}-${g.i}-${k}`) > 0.5 ? CYAN : PINK),
                  opacity: 0.9,
                  fontFamily: "monospace",
                  fontSize: size * 0.82,
                  bottom: size * 0.08,
                }}
              >
                {scrambleAt(`ints-sc-${seed}-${g.i}-${k}`)}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
};

export const LyricTypo: React.FC<{
  line: LyricLine;
  t: number;
  frame: number;
  brightBg: number;
  chorus: boolean;
  extraGlitch?: number;
}> = ({ line, t, frame, brightBg, chorus, extraGlitch = 0 }) => {
  const dur = Math.max(0.4, line.end - line.start);
  const local = t - line.start;
  if (local < 0 || local > dur) return null;

  const mode: Mode =
    line.isEnglish && line.emphasis === "hook"
      ? "hookEn"
      : line.isEnglish
      ? "quietEn"
      : chorus || line.emphasis === "hook"
      ? "chorus"
      : "verse";
  const glyphs = buildGlyphs(line, mode);
  const trick = pickTrick(line, mode);
  const seed = `${line.start}`;
  const k = Math.floor(frame / 2);

  // 小細工のタイミング（行の真ん中あたりで約0.3秒）
  const tw0 = dur * 0.5;
  const tw = (local - tw0) / 0.3;
  const trickOn = tw > 0 && tw < 1 ? Math.sin(Math.PI * tw) : 0;
  const visible = glyphs.filter((g) => g.ch !== " ");
  const accentIdx = visible.filter((g) => g.accent).map((g) => g.i);
  const pool = accentIdx.length > 0 ? accentIdx : visible.map((g) => g.i);
  const trickIdx =
    trick === "rescramble"
      ? [pool[Math.floor(random(`ints-ti1-${seed}`) * pool.length)], pool[Math.floor(random(`ints-ti2-${seed}`) * pool.length)]]
      : [pool[Math.floor(random(`ints-ti-${seed}`) * pool.length)]];

  // グリッチ量
  const entry = local < 0.28 ? 1 - local / 0.28 : 0;
  const lastAt = Math.max(...glyphs.map((g) => g.at));
  let wordSlam = 0;
  if (mode === "chorus" || mode === "hookEn") {
    for (const g of glyphs) {
      const l = local - g.at;
      if (l >= 0 && l < 0.2) wordSlam = Math.max(wordSlam, 1 - l / 0.2);
    }
  }
  const kick = chorus && (audioData.bass[frame] ?? 0) > 88 ? 0.4 : 0;
  const shift = trick === "shift" ? trickOn : 0;
  const exitP = clamp01((local - (dur - 0.24)) / 0.24);
  const stillness = line.trick === "invert" ? easeOut((local - 0.85) / 0.5) * easeOut((line.end - t) / 0.3) : 0;
  const g = (1 - stillness) * Math.max(entry * (local < lastAt + 0.2 ? 1 : 0.6), wordSlam * 0.8, kick, shift, extraGlitch, exitP);

  const fontSize = mode === "hookEn" ? 122 : mode === "chorus" ? 70 : mode === "quietEn" ? 40 : 44;
  const accentScale = mode === "hookEn" ? 1.45 : mode === "chorus" ? 1.32 : 1.42;
  const bottom = mode === "hookEn" ? 96 : mode === "chorus" ? 92 : mode === "quietEn" ? 88 : 76;
  const isEnMode = mode === "hookEn" || mode === "quietEn";
  // 背後の輪郭文字はグリッチ明朝／Cormorant のまま、手前の歌詞は読みやすいゴシック
  const fontFamily = isEnMode ? FONT_EN : FONT_JP;
  const frontFamily = isEnMode ? FRONT.en : FRONT.jp;
  const frontWeight = isEnMode ? FRONT.wEn : FRONT.w;
  const letterSpacing = mode === "hookEn" ? "0.05em" : mode === "quietEn" ? "0.32em" : mode === "chorus" ? "0.06em" : "0.12em";

  const split = (1 - stillness) * (mode === "hookEn" ? 3 : 2) + g * (mode === "hookEn" ? 16 : 10);
  const jitterX = (random(`ints-jx-${seed}-${k}`) - 0.5) * 2 * g * (mode === "verse" ? 8 : 16);
  const opacity = 1 - exitP;

  const shadow =
    brightBg > 0.3
      ? "0 3px 18px rgba(6,6,12,0.98), 0 0 30px rgba(6,6,12,0.9), 0 0 6px rgba(6,6,12,0.95)"
      : "0 3px 20px rgba(0,0,0,0.95), 0 0 18px rgba(255,40,140,0.32)";

  const rowProps = { glyphs, local, frame, mode, fontSize, accentScale, trick, trickOn, trickIdx, seed };
  const stack = (
    <div style={{ position: "relative", fontFamily: frontFamily, letterSpacing, fontWeight: frontWeight }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.5 + g * 0.4,
          transform: `translate(${(-split).toFixed(1)}px, ${((random(`ints-gy-${seed}-${k}`) - 0.5) * g * 6).toFixed(1)}px)`,
          mixBlendMode: "screen",
        }}
      >
        <GlyphRow {...rowProps} color={CYAN} />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.55 + g * 0.4,
          transform: `translate(${split.toFixed(1)}px, 0px)`,
          mixBlendMode: "screen",
        }}
      >
        <GlyphRow {...rowProps} color={PINK} />
      </div>
      <div style={{ position: "relative" }}>
        <GlyphRow {...rowProps} color={null} textShadow={shadow} />
      </div>
    </div>
  );

  // 強いときは横に3分割してずらす
  const sliced =
    g > 0.32 ? (
      <div style={{ position: "relative" }}>
        <div style={{ visibility: "hidden" }}>{stack}</div>
        {[
          [0, 36],
          [36, 64],
          [64, 100],
        ].map(([a, b], i) => {
          const dx = (random(`ints-sl-${seed}-${k}-${i}`) - 0.5) * 2 * g * (mode === "hookEn" ? 46 : 26);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                clipPath: `inset(${a}% -200px ${100 - b}% -200px)`,
                transform: `translateX(${dx.toFixed(1)}px)`,
              }}
            >
              {stack}
            </div>
          );
        })}
      </div>
    ) : (
      stack
    );

  // サビ：背後に巨大な輪郭文字と、左右に伸びる細いライン
  const presence = mode === "chorus" || mode === "hookEn";
  const lineIn = easeOut(local / 0.4);
  // Cormorant 122px. Keep the visible words centred until the wings open.
  const hook = mode === "hookEn" && line.strongAt !== undefined;
  const at = line.strongAt ?? line.start;
  const beat = Math.max(0.2, at - line.start - 0.18) / 3;
  const shiftIn = (n: number) => easeOut((local - n * beat) / Math.min(0.13, beat * 0.8));
  const offset = hook ? (682 - 108 * shiftIn(1) - 113 * shiftIn(2)) * (1 - easeOut((t - at + 0.085) / 0.115)) : 0;
  const outline = hook ? easeOut((t - at) / 0.23) : line.start > 157 ? easeOut((line.end - t - 0.45) / 1.25) : 1;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity,
        pointerEvents: "none",
      }}
    >
      {presence && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: fontSize * 0.55,
            display: "flex",
            justifyContent: "center",
            fontFamily,
            fontWeight: 600,
            // 画面幅（約1800px）に収まる大きさまで
            fontSize: Math.min(
              fontSize * (mode === "hookEn" ? 1.7 : 2.0),
              1780 / Math.max(1, Array.from(line.text).length * (mode === "hookEn" ? 0.5 : 1.04))
            ),
            letterSpacing: mode === "hookEn" ? "0.02em" : "0.04em",
            color: "transparent",
            WebkitTextStroke: `1.2px rgba(255,255,255,${(0.16 + g * 0.18).toFixed(2)})`,
            whiteSpace: "nowrap",
            transform: `translateX(${((random(`ints-bg-${seed}-${k}`) - 0.5) * g * 40).toFixed(1)}px) scale(${(1 + local * 0.012).toFixed(4)})`,
            opacity: outline * easeOut(local / 0.25) * (1 - exitP),
          }}
        >
          {line.text}
        </div>
      )}
      <div style={{ position: "relative", transform: `translateX(${(jitterX + offset).toFixed(1)}px)` }}>{sliced}</div>
      {presence ? (
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 260 * lineIn,
              height: 2,
              background: `linear-gradient(90deg, transparent, ${CYAN})`,
              transform: `translateX(${(-jitterX * 2).toFixed(1)}px)`,
            }}
          />
          <div style={{ width: 6, height: 6, background: "#fff", transform: "rotate(45deg)", opacity: lineIn }} />
          <div
            style={{
              width: 260 * lineIn,
              height: 2,
              background: `linear-gradient(90deg, ${PINK}, transparent)`,
              transform: `translateX(${(jitterX * 2).toFixed(1)}px)`,
            }}
          />
        </div>
      ) : (
        g > 0.3 && (
          <div
            style={{
              marginTop: 6,
              width: 140,
              height: 1.5,
              background: `linear-gradient(90deg, transparent, ${CYAN}, #fff, ${PINK}, transparent)`,
              transform: `translateX(${(jitterX * 3).toFixed(1)}px)`,
              opacity: g,
            }}
          />
        )
      )}
    </div>
  );
};




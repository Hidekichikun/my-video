import React from "react";
import { random } from "remotion";
import { loadFont as loadZenKaku } from "@remotion/google-fonts/ZenKakuGothicNew";
import { audioData } from "./audioData";
import { LyricLine } from "./timeline";

/**
 * タイポグラフィ・グリッチの歌詞。
 * - 文字はノイズ記号から「解読」されるように1文字ずつ現れる（RGBずれのゴースト付き）
 * - 通常の日本語：行末で左から順に文字を横に返し、ゴシックから明朝へ
 * - サビ：歌い出しごとに手前へ押し出し、歌った部分は上段に残す
 * - 英語のフック：単語ごとに叩きつけ、STRONG はドロップの瞬間に大きく
 */

const FONT_JP = "'INTS Glitch', 'INTS Shippori', serif";
const FONT_EN = "'INTS Cormorant', Georgia, serif";
const FONT_BACK = "'INTS Shippori', serif";

// 最後の文字まで返ってから、明朝のまま余韻を残して消す（秒）
const TURN = 0.30;
const SWEEP = 0.27;
const HOLD = 0.31;

// 手前の日本語の歌詞は読みやすいゴシック。英語と背後の輪郭文字は上の FONT_JP / FONT_EN のまま
const FRONT = {
  jp: loadZenKaku("normal", { weights: ["700"], ignoreTooManyRequestsWarning: true }).fontFamily,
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
  vertical: boolean;
  windup: number;
  /** RGBの各層で回転角を共有する */
  turn: number;
}

const scrambleAt = (seed: string) => SCRAMBLE[Math.floor(random(seed) * SCRAMBLE.length)];

function buildGlyphs(line: LyricLine, mode: Mode, local: number): Glyph[] {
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
    const g: Glyph = { ch, i, word, accent: i >= aS && i < aE, at: 0, turn: 0, vertical: false, windup: 0 };
    if (ch === " ") word++;
    return g;
  });
  if (mode === "chorus" || mode === "hookEn") {
    const cues = [line.start, ...(line.phraseAt ?? [])];
    const active = cues.filter((at) => at <= line.start + local).length - 1;
    const hook = mode === "hookEn";
    // 英語は I'm not that / strong, / I know の3つのまとまりで見せる。
    const first = hook ? (active < 3 ? 0 : active === 3 ? 3 : 4) : active;
    const last = hook && active === 4 ? 5 : active;
    const current = glyphs.filter((g) => g.word >= first && g.word <= last);
    if (current[current.length - 1]?.ch === " ") current.pop();
    const duration = (cues[active + 1] ?? line.end) - cues[active];
    const hasAccent = current.some((g) => g.accent);
    current.forEach((g, i) => {
      g.at = cues[Math.min(g.word, active)] - line.start;
      if (hook) {
        g.accent = g.word === 3;
        if (g.accent) g.ch = g.ch.toUpperCase();
        return;
      }
      if (duration < 0.95) return;
      // 歌い出しの押し出しが収まってから、強調語だけを縦に回す。
      const delay = i / Math.max(1, current.length - 1);
      const start = Math.min(duration * 0.53, duration - 0.48);
      const vertical = g.accent || !hasAccent;
      turnGlyph(g, local - g.at - start - delay * (vertical ? 0.05 : 0.13),
        Math.min(0.32, duration * 0.32), vertical);
    });
    return current;
  }
  glyphs.forEach((g) => {
    g.at = g.i * (mode === "quietEn" ? 0.05 : 0.042);
  });
  return glyphs;
}

function turnGlyph(g: Glyph, elapsed: number, duration: number, vertical: boolean) {
  g.vertical = vertical;
  g.turn = 90 * (1 - Math.cos(Math.PI * clamp01(elapsed / duration)));
  if (vertical && elapsed < 0) {
    g.windup = Math.sin(Math.PI * clamp01(1 + elapsed / 0.13));
  }
}

function pickTrick(line: LyricLine, mode: Mode): Trick {
  if (line.trick) return line.trick;
  if (mode !== "verse") return "none";
  const r = random(`ints-trick-${line.start}`);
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
        const decoding = shown && l < decode && mode !== "chorus" && mode !== "hookEn";
        const rescr = trick === "rescramble" && trickOn > 0 && trickIdx.includes(g.i);
        const scr = decoding || rescr;
        const scale = 1 - 0.12 * g.windup;
        let dy = size * 0.1 * g.windup;
        let rot = 0;
        if (trick === "drop" && trickIdx.includes(g.i)) {
          dy = trickOn * size * 0.42;
          rot = -trickOn * 8;
        }
        const inverted = trick === "invert" && g.accent && trickOn > 0 && random(`ints-inv-${seed}-${k}`) > 0.35;
        const fg = color ?? (inverted ? "#0a0b10" : g.accent ? "#ffffff" : "rgba(244,246,252,0.95)");
        // 真横で裏面に切り替え、鏡文字にせず正面へ戻す。
        const back = g.turn >= 90;
        const angle = back ? g.turn - 180 : g.turn;
        const flip = angle ? ` perspective(${size * 4}px) rotate${g.vertical ? "X" : "Y"}(${angle}deg)` : "";
        return (
          <span
            key={g.i}
            style={{
              position: "relative",
              display: "inline-block",
              fontSize: size,
              lineHeight: 1.08,
              transform: `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})${flip}`,
              transformOrigin: g.vertical ? "center" : "50% 85%",
              background: inverted && color === null ? "#f2f4fb" : undefined,
              boxShadow: inverted && color === null ? `0 0 18px ${PINK}` : undefined,
            }}
          >
            {/* 幅を保つための本物の文字（解読中は見えない） */}
            <span
              style={{
                color: fg,
                fontFamily: back ? FONT_BACK : undefined,
                fontWeight: back ? 400 : undefined,
                opacity: shown && !scr ? 1 : 0,
                textShadow: g.windup > 0 && !color
                  ? `0 ${-size * 0.14 * g.windup}px ${CYAN}, 0 ${size * 0.09 * g.windup}px ${PINK}, ${textShadow}`
                  : inverted ? undefined : textShadow,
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
  const glyphs = buildGlyphs(line, mode, local);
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

  if (mode === "verse") {
    for (const glyph of glyphs) {
      const special = glyph.accent || ((trick === "drop" || trick === "rescramble") && trickIdx.includes(glyph.i));
      const delay = special ? SWEEP / 2 : SWEEP * glyph.i / Math.max(1, glyphs.length - 1);
      turnGlyph(glyph, local - (dur - HOLD - TURN - SWEEP + delay), TURN, special);
    }
  }

  const presence = mode === "chorus" || mode === "hookEn";
  const lastAt = Math.max(...glyphs.map((g) => g.at));
  const age = local - lastAt;
  const entry = clamp01(1 - local / 0.28);
  const shift = trick === "shift" ? trickOn : 0;
  const fade = presence ? 0.09 : mode === "verse" ? 0.14 : 0.24;
  const exitP = clamp01((local - (dur - fade)) / fade);
  const kick = (audioData.bass[frame] ?? 0) > 88 ? 0.09 : 0;
  const g = presence ? Math.max(0.27 * clamp01(1 - age / 0.14), kick)
    : Math.max(entry, shift, extraGlitch, exitP);

  const strong = mode === "hookEn" && accentIdx.length > 0;
  const fontSize = mode === "hookEn" ? (strong ? 180 : 144) : mode === "chorus" ? 122 : mode === "quietEn" ? 40 : 48;
  const accentScale = mode === "hookEn" ? 1 : mode === "chorus" ? 1.24 : 1.42;
  const bottom = presence ? 92 : mode === "quietEn" ? 88 : 76;
  const isEnMode = mode === "hookEn" || mode === "quietEn";
  // 背後の輪郭文字はグリッチ明朝／Cormorant のまま、手前の歌詞は読みやすいゴシック
  const fontFamily = isEnMode ? FONT_EN : FONT_JP;
  const frontFamily = isEnMode ? FRONT.en : FRONT.jp;
  const frontWeight = isEnMode ? FRONT.wEn : FRONT.w;
  const letterSpacing = mode === "hookEn" ? "0.05em" : mode === "quietEn" ? "0.32em" : mode === "chorus" ? "0.06em" : "0.12em";

  const split = (mode === "hookEn" ? 3 : 2) + g * (mode === "hookEn" ? 16 : 10);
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

  // 1句ごとに奥から前へ。文字が読める状態で最大になり、少し戻って止まる。
  const hit = strong ? 1.43 : accentIdx.length ? 1.28 : 1.17;
  const zoom = age < 0.12
    ? 0.62 + (hit - 0.62) * easeOut(age / 0.12)
    : hit - (hit - 1) * easeOut((age - 0.12) / 0.26);
  const phrase = glyphs.map((glyph) => glyph.ch).join("");
  const previous = line.text.split(" ").slice(0, glyphs[0].word).join(" ");
  const lineIn = easeOut(age / 0.28);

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
            bottom: 0,
            display: "flex",
            justifyContent: "center",
            fontFamily,
            fontWeight: 600,
            // 画面幅（約1800px）に収まる大きさまで
            fontSize: Math.min(
              fontSize * 1.75,
              1780 / Math.max(1, Array.from(phrase).length * (mode === "hookEn" ? 0.5 : 1.04))
            ),
            letterSpacing: mode === "hookEn" ? "0.02em" : "0.04em",
            color: "transparent",
            WebkitTextStroke: `1.2px rgba(255,255,255,${(0.16 + g * 0.18).toFixed(2)})`,
            whiteSpace: "nowrap",
            transform: `translateX(${((random(`ints-bg-${seed}-${k}`) - 0.5) * g * 40).toFixed(1)}px) scale(${(1 + local * 0.012).toFixed(4)})`,
            opacity: 0.7 * (1 - easeOut(age / 0.52)),
          }}
        >
          {phrase}
        </div>
      )}
      {presence && previous && (
        <div style={{
          position: "absolute", bottom: fontSize * accentScale * 1.25 + 24,
          fontFamily: isEnMode ? FONT_EN : FONT_BACK, fontSize: isEnMode ? 68 : 54,
          color: "#f4f6fc", letterSpacing: "0.12em", textShadow: shadow,
          opacity: 0.87 * lineIn, transform: `translateY(${(1 - lineIn) * 18}px)`,
        }}>{previous}</div>
      )}
      <div style={{
        position: "relative",
        transform: `translateX(${jitterX.toFixed(1)}px) scale(${presence ? zoom : 1})`,
      }}>{sliced}</div>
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

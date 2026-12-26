// 「世界はまだ途中」横型 16:9 フル MV（1920x1080 / 30fps / 4分28秒）
// 塗り絵（crayon_v1）→ アニメ（anime_v1）→ リアル（real_v1）＋ 3段階の 3D 紙破り突破
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Easing, staticFile, useCurrentFrame } from "remotion";
import {
  AUDIO_PATH,
  FONT_PATH,
  FPS,
  FULL_LYRICS,
  FULL_SECONDS,
  FullLyric,
  HITS,
  clamp01,
  isChorusTime,
  isDarkScene,
  lin,
} from "./data";
import { HeartFullScene3D } from "./Scene3D";

export { HEART_FULL_DURATION } from "./data";

const FONT = "'HeartFullShippori', 'Noto Serif CJK JP', serif";
const INK = [38, 40, 54];
const WHITE = [255, 255, 255];

const loadFont = async () => {
  const f = new FontFace("HeartFullShippori", `url(${staticFile(FONT_PATH)}) format('truetype')`);
  document.fonts.add(await f.load());
};

/* ------------------------------------------------------------------ */
/* 16:9 シネマティック歌詞表示（紙の上では墨色＋薄い白座布団、夜・サビは白発光＋暗座布団） */
/* ------------------------------------------------------------------ */
const LyricLineView: React.FC<{ l: FullLyric; t: number }> = ({ l, t }) => {
  if (t < l.start - 0.05 || t > l.end + 0.55) return null;
  const dark = isDarkScene(t);
  const climax = l.kind === "climax";
  const chorus = l.kind === "chorus" || climax;
  const bridge = l.kind === "bridge" || l.kind === "outro";

  const out = clamp01((t - l.end) / (chorus ? 0.25 : 0.45));
  const step = bridge ? 0.065 : climax ? 0.035 : 0.03;
  const charDur = bridge ? 0.55 : 0.28;
  const fontSize = climax ? 64 : chorus ? 52 : bridge ? 46 : 44;

  const rgb = dark ? WHITE : INK;
  const drift = bridge ? (t - l.start) * -2.2 : 0;
  const climaxScale = climax ? 1 + 0.045 * Math.exp(-(t - l.start) / 0.25) : 1;

  return (
    <div
      style={{
        position: "absolute",
        left: 120,
        right: 120,
        bottom: climax ? 88 : 68,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        opacity: 1 - out,
        filter: `blur(${out * 6}px)`,
        transform: `translateY(${drift}px) scale(${climaxScale})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontSize,
          lineHeight: 1.4,
          letterSpacing: chorus ? "0.14em" : "0.18em",
          padding: dark ? "8px 28px" : "8px 30px",
          borderRadius: 12,
          background: dark
            ? "rgba(8, 12, 26, 0.34)"
            : "rgba(251, 249, 244, 0.68)",
          backdropFilter: "blur(3px)",
          whiteSpace: "pre",
        }}
      >
        {[...l.text].map((ch, i) => {
          const p = clamp01((t - l.start - i * step) / charDur);
          const e = Easing.out(Easing.cubic)(p);
          const shadow = dark
            ? climax
              ? `0 0 ${16 + 24 * (1 - e)}px rgba(255,214,170,${0.8 * e}), 0 3px 12px rgba(12,10,28,0.75)`
              : `0 0 ${12 + 18 * (1 - e)}px rgba(200,225,255,${0.55 * e}), 0 2px 10px rgba(8,10,24,0.8)`
            : `0 1px 6px rgba(255,255,255,0.85)`;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                color: `rgb(${rgb.join(",")})`,
                opacity: e,
                filter: `blur(${(1 - e) * (chorus ? 5 : 7)}px)`,
                transform: `translateY(${(1 - e) * (chorus ? 12 : 7)}px)`,
                textShadow: shadow,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* オープニング & エンディングタイトル                                    */
/* ------------------------------------------------------------------ */
const OpeningTitle: React.FC<{ t: number }> = ({ t }) => {
  if (t < 8.2 || t > 14.8) return null;
  const aIn = clamp01((t - 8.5) / 1.1);
  const aOut = 1 - clamp01((t - 13.4) / 1.1);
  const a = Easing.inOut(Easing.sin)(Math.min(aIn, aOut));
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT,
        color: `rgb(${INK.join(",")})`,
        opacity: a,
        filter: `blur(${(1 - a) * 6}px)`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          padding: "24px 56px",
          borderRadius: 16,
          background: "rgba(251, 249, 244, 0.72)",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 78, letterSpacing: "0.34em", paddingLeft: "0.34em" }}>世界はまだ途中</div>
        <div style={{ fontSize: 28, letterSpacing: "0.22em", marginTop: 18, fontStyle: "italic", opacity: 0.72 }}>
          We&apos;re still on our way.
        </div>
      </div>
    </div>
  );
};

const EndingTitle: React.FC<{ t: number }> = ({ t }) => {
  if (t < 256.2) return null;
  const aIn = clamp01((t - 256.5) / 1.4);
  const aOut = 1 - clamp01((t - (FULL_SECONDS - 1.5)) / 1.4);
  const a = Easing.inOut(Easing.sin)(Math.min(aIn, aOut));
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT,
        color: `rgb(${INK.join(",")})`,
        opacity: a,
        filter: `blur(${(1 - a) * 5}px)`,
        pointerEvents: "none",
      }}
    >
      <div style={{ fontSize: 74, letterSpacing: "0.36em", paddingLeft: "0.36em" }}>世界はまだ途中</div>
      <div style={{ fontSize: 28, letterSpacing: "0.2em", marginTop: 22, fontStyle: "italic", opacity: 0.72 }}>
        We&apos;re still on our way.
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* メインコンポジション                                                 */
/* ------------------------------------------------------------------ */
export const SekaiMadaTochuHeartFull: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const [handle] = useState(() => delayRender("heart-full font"));

  useEffect(() => {
    loadFont()
      .catch((e) => console.error(e))
      .finally(() => continueRender(handle));
  }, [handle]);

  // 打点フラッシュ（白飛びさせず上品に光らせる）
  const hitFlash = HITS.reduce((acc, h) => {
    if (t >= h - 0.05 && t <= h + 0.65) {
      const v = t < h ? lin(t, h - 0.05, h, 0, 0.34) : lin(t, h, h + 0.65, 0.34, 0, Easing.out(Easing.cubic));
      return Math.max(acc, v);
    }
    return acc;
  }, 0);

  // 紙破り直前の裏からの光漏れ（3回）
  const tearLights = [57.2, 123.2, 199.6];
  const tearGlow = tearLights.reduce((acc, tl) => {
    if (t >= tl - 0.8 && t <= tl + 0.9) {
      const v = t < tl ? lin(t, tl - 0.8, tl, 0, 0.24) : lin(t, tl, tl + 0.9, 0.24, 0);
      return Math.max(acc, v);
    }
    return acc;
  }, 0);

  // サビの逆光ライトリーク
  const inChorus = isChorusTime(t);
  const isEyeBreath = t >= 216.25 && t < 217.24;
  const leak = inChorus && !isEyeBreath ? 0.2 + 0.07 * Math.sin(t * 1.6) : 0;

  // 無音ブレイク（瞳のアップ）の暗転ビネット
  const breathDark =
    t >= 216.1 && t <= 217.35
      ? t < 216.3
        ? lin(t, 216.1, 216.3, 0, 0.55)
        : t < 217.2
          ? 0.45
          : lin(t, 217.2, 217.35, 0.45, 0)
      : 0;

  // 最初と最後のフェード
  const fadeIn = clamp01(frame / 18);
  const fadeOut = 1 - clamp01((t - (FULL_SECONDS - 1.2)) / 1.2);
  const masterOpacity = Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill style={{ backgroundColor: "#050914" }}>
      <Audio
        src={staticFile(AUDIO_PATH)}
        volume={(f) => {
          const tt = f / FPS;
          return clamp01((f + 1) / 10) * (1 - clamp01((tt - (FULL_SECONDS - 0.8)) / 0.8));
        }}
      />

      <AbsoluteFill style={{ opacity: masterOpacity }}>
        <HeartFullScene3D t={t} />

        {/* サビの温かい逆光 */}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(ellipse at 82% 18%, rgba(255,214,160,0.85) 0%, rgba(255,170,120,0.32) 32%, rgba(255,170,120,0) 64%)",
            opacity: leak,
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />

        {/* 紙が破れるときの光漏れ */}
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at 48% 42%, rgba(190,215,255,1) 0%, rgba(190,215,255,0) 48%)",
            opacity: tearGlow,
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />

        {/* 瞳の無音ブレイク用ビネット */}
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 28%, rgba(0,0,0,1) 100%)",
            opacity: breathDark,
            pointerEvents: "none",
          }}
        />

        {/* 映画風の軽い周辺減光 */}
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 58%, rgba(5,6,18,0.34) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* 打点フラッシュ */}
        <AbsoluteFill
          style={{
            backgroundColor: "#fff9ef",
            opacity: hitFlash,
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />

        {/* 歌詞 */}
        {FULL_LYRICS.map((l, i) => (
          <LyricLineView key={i} l={l} t={t} />
        ))}

        {/* オープニング / エンディングタイトル */}
        <OpeningTitle t={t} />
        <EndingTitle t={t} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

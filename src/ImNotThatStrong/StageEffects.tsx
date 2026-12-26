import React from "react";
import { AbsoluteFill } from "remotion";

const BG_FEATHER_COUNT = 34;
const FG_FEATHER_COUNT = 12;
const SPARK_COUNT = 38;

const hash = (i: number, n: number) => {
  const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const BG_FEATHERS = Array.from({ length: BG_FEATHER_COUNT }, (_, i) => ({
  id: i,
  x0: hash(i, 1) * 1920,
  y0: hash(i, 2) * 1240,
  speedY: 36 + hash(i, 3) * 72,
  speedX: -24 + hash(i, 4) * 48,
  size: 11 + hash(i, 5) * 22,
  rotSpeed: -38 + hash(i, 6) * 76,
  phase: hash(i, 7) * Math.PI * 2,
  alpha: 0.45 + hash(i, 8) * 0.45,
}));

const FG_FEATHERS = Array.from({ length: FG_FEATHER_COUNT }, (_, i) => ({
  id: i,
  x0: hash(i + 50, 1) * 1920,
  y0: hash(i + 50, 2) * 1240,
  speedY: 55 + hash(i + 50, 3) * 80,
  speedX: -32 + hash(i + 50, 4) * 64,
  size: 18 + hash(i + 50, 5) * 26,
  rotSpeed: -48 + hash(i + 50, 6) * 96,
  phase: hash(i + 50, 7) * Math.PI * 2,
}));

const SPARKS = Array.from({ length: SPARK_COUNT }, (_, i) => ({
  id: i,
  x0: hash(i, 11) * 1920,
  y0: hash(i, 12) * 1160,
  speedY: 32 + hash(i, 13) * 76,
  drift: 16 + hash(i, 14) * 30,
  r: 1.3 + hash(i, 15) * 3.0,
  phase: hash(i, 16) * Math.PI * 2,
}));

const RAYS = Array.from({ length: 12 }, (_, i) => ({
  angle: i * 30,
  width: i % 2 === 0 ? 50 : 22,
  alpha: i % 2 === 0 ? 0.2 : 0.1,
}));

/**
 * 背景レイヤー（女神の後ろ）：
 * - 全編を通して「お気に入りのザラザラしたグレー背景」のまま！色（ピンクや青）は足さない。
 * - サビではモノトーンの柔らかい光・回転幾何学ハロー・舞い降りる白い羽根で明るさと迫力を出す。
 */
export const DynamicBackdrop: React.FC<{
  t: number;
  smoothRms: number;
  brightBg: number;
  impact: number;
  /** 背景の羽根が落ちた量（速さを積み上げた秒数）。渡すと速さが変わっても位置が跳ばず、枚数もなめらかに増減する */
  fall?: number;
}> = ({ t, smoothRms, brightBg, impact, fall }) => {
  const rotOuter = t * 7.5 + brightBg * 20;
  const rotMid = -(t * 12.0 + brightBg * 32);
  const rotInner = t * 18.0 + brightBg * 42;
  const rotRays = t * 3.0;

  const haloScale = 0.78 + brightBg * 0.34 + smoothRms * 0.05 + impact * 0.05;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* サビのモノトーングレー光（ザラザラしたグレー背景をそのまま明るく持ち上げるだけ） */}
      {brightBg > 0.01 && (
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(ellipse 72% 65% at 50% 42%, rgba(175, 178, 184, 0.44) 0%, rgba(112, 114, 122, 0.26) 50%, rgba(36, 37, 42, 0.08) 100%)",
            opacity: Math.min(1, brightBg),
            mixBlendMode: "screen",
          }}
        />
      )}

      {/* 放射状のモノトーン光柱（サビで出現） */}
      {brightBg > 0.02 && (
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{
            position: "absolute",
            inset: 0,
            opacity: Math.min(0.8, brightBg * 0.6 + impact * 0.2),
            mixBlendMode: "screen",
          }}
        >
          <defs>
            <linearGradient id="greyRayGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e8eaef" stopOpacity="0.68" />
              <stop offset="55%" stopColor="#b8bcc6" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g transform={`translate(960, 390) rotate(${rotRays.toFixed(2)})`}>
            {RAYS.map((r, idx) => (
              <polygon
                key={idx}
                points={`0,0 ${-r.width * 2.2},980 ${r.width * 2.2},980`}
                fill="url(#greyRayGrad)"
                opacity={r.alpha}
                transform={`rotate(${r.angle})`}
              />
            ))}
          </g>
        </svg>
      )}

      {/* 回転する幾何学ハロー（グレー＆ホワイトの繊細なライン） */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.08 + brightBg * 0.62,
        }}
      >
        <g transform={`translate(960, 410) scale(${haloScale.toFixed(4)})`}>
          <g transform={`rotate(${rotOuter.toFixed(2)})`}>
            <circle
              cx={0}
              cy={0}
              r={435}
              fill="none"
              stroke="rgba(235, 237, 242, 0.38)"
              strokeWidth={1.2}
              strokeDasharray="10 14"
            />
            <circle
              cx={0}
              cy={0}
              r={412}
              fill="none"
              stroke="rgba(220, 224, 232, 0.52)"
              strokeWidth={2}
              strokeDasharray="190 120 70 130"
            />
          </g>
          <g transform={`rotate(${rotMid.toFixed(2)})`}>
            <circle
              cx={0}
              cy={0}
              r={335}
              fill="none"
              stroke="rgba(240, 242, 248, 0.45)"
              strokeWidth={1.4}
            />
            <circle
              cx={0}
              cy={0}
              r={320}
              fill="none"
              stroke="rgba(255, 255, 255, 0.56)"
              strokeWidth={2.6}
              strokeDasharray="240 420"
            />
          </g>
          <g transform={`rotate(${rotInner.toFixed(2)})`}>
            <circle
              cx={0}
              cy={0}
              r={235 + smoothRms * 16}
              fill="none"
              stroke="rgba(255, 255, 255, 0.48)"
              strokeWidth={1.4}
              strokeDasharray="5 10"
            />
          </g>
        </g>
      </svg>

      {/* 背景で舞い降りる白い羽根 */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0 }}
      >
        {BG_FEATHERS.map((f) => {
          const amount = 12 + brightBg * (BG_FEATHER_COUNT - 12);
          const limit = Math.ceil(amount);
          const appear = fall === undefined ? 1 : Math.min(1, amount - f.id);
          if (f.id >= limit) return null;
          const y = ((f.y0 + (fall ?? t * (0.75 + brightBg * 0.55)) * f.speedY) % 1240) - 80;
          const x =
            ((f.x0 + t * f.speedX + Math.sin(t * 1.15 + f.phase) * 34) % 2040) - 60;
          const rot = t * f.rotSpeed + Math.sin(t * 1.4 + f.phase) * 22;
          return (
            <g
              key={f.id}
              transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`}
              opacity={(f.alpha * (0.62 + brightBg * 0.36) * appear).toFixed(2)}
            >
              <path
                d={`M 0 ${-f.size} C ${f.size * 0.42} ${-f.size * 0.35}, ${f.size * 0.32} ${
                  f.size * 0.55
                }, 0 ${f.size} C ${-f.size * 0.28} ${f.size * 0.45}, ${-f.size * 0.36} ${
                  -f.size * 0.4
                }, 0 ${-f.size} Z`}
                fill="#ffffff"
                stroke="rgba(215, 220, 230, 0.7)"
                strokeWidth={0.8}
              />
              <line
                x1={0}
                y1={-f.size * 0.85}
                x2={0}
                y2={f.size * 0.9}
                stroke="rgba(180, 185, 195, 0.55)"
                strokeWidth={0.7}
              />
            </g>
          );
        })}
      </svg>

      {/* サビで昇る白い光の粒子 */}
      {brightBg > 0.05 && (
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{
            position: "absolute",
            inset: 0,
            opacity: brightBg * 0.65,
            mixBlendMode: "screen",
          }}
        >
          {SPARKS.map((s) => {
            const y = 1140 - ((s.y0 + t * s.speedY) % 1200);
            const x = s.x0 + Math.sin(t * 0.9 + s.phase) * s.drift;
            const twinkle = 0.45 + 0.55 * Math.sin(t * 2.4 + s.phase);
            return (
              <circle
                key={s.id}
                cx={x.toFixed(1)}
                cy={y.toFixed(1)}
                r={s.r}
                fill="#ffffff"
                opacity={(twinkle * 0.72).toFixed(2)}
              />
            );
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};

/**
 * もやもやと霧のように立ち込めて消えるトランジション用ミストレイヤー。
 * mist = 0..1（切り替えの瞬間に 0 -> 1 -> 0 と霧が立ち込めて晴れる）
 */
export const MistTransition: React.FC<{ t: number; mist: number }> = ({ t, mist }) => {
  if (mist <= 0.01) return null;
  const drift1 = Math.sin(t * 1.1) * 90;
  const drift2 = Math.cos(t * 0.9) * 110;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: Math.min(1, mist),
      }}
    >
      {/* 画面全体を包む柔らかいスモーキーグレーの霧 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 68% 58% at ${(50 + drift1 * 0.06).toFixed(
            1
          )}% 46%, rgba(168, 172, 182, 0.42) 0%, rgba(58, 60, 68, 0.52) 55%, rgba(28, 30, 36, 0.35) 100%)`,
        }}
      />
      {/* 流れる2層の霧の塊 */}
      <div
        style={{
          position: "absolute",
          left: `${-120 + drift1}px`,
          top: "12%",
          width: 1450,
          height: 760,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(205,210,220,0.34) 0%, rgba(110,115,126,0.16) 52%, transparent 75%)",
          filter: "blur(55px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: `${-140 + drift2}px`,
          bottom: "8%",
          width: 1400,
          height: 740,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(185,190,202,0.32) 0%, rgba(88,92,102,0.18) 54%, transparent 76%)",
          filter: "blur(60px)",
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * 前景エフェクト（白い羽根・サビ突入の白い閃光・ビネット・古印刷ザラザラ感）。
 */
export const StageEffects: React.FC<{
  t: number;
  brightBg: number;
  impact: number;
}> = ({ t, brightBg, impact }) => {
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* 前景を横切る大きめの白い羽根 */}
      {brightBg > 0.1 && (
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: "absolute", inset: 0, opacity: brightBg * 0.72 }}
        >
          {FG_FEATHERS.map((f) => {
            const y = ((f.y0 + t * f.speedY) % 1260) - 90;
            const x =
              ((f.x0 + t * f.speedX + Math.sin(t * 1.2 + f.phase) * 40) % 2060) - 70;
            const rot = t * f.rotSpeed + Math.sin(t * 1.5 + f.phase) * 24;
            return (
              <g
                key={f.id}
                transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`}
                opacity={0.78}
              >
                <path
                  d={`M 0 ${-f.size} C ${f.size * 0.42} ${-f.size * 0.35}, ${f.size * 0.32} ${
                    f.size * 0.55
                  }, 0 ${f.size} C ${-f.size * 0.28} ${f.size * 0.45}, ${-f.size * 0.36} ${
                    -f.size * 0.4
                  }, 0 ${-f.size} Z`}
                  fill="#ffffff"
                  stroke="rgba(210, 215, 224, 0.65)"
                  strokeWidth={1}
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* サビ突入の白い閃光＆リング（モノトーン・純白） */}
      {impact > 0.02 && (
        <>
          <AbsoluteFill
            style={{
              background: `radial-gradient(circle at 50% 42%, rgba(255, 255, 255, ${(
                impact * 0.45
              ).toFixed(3)}) 0%, rgba(220, 224, 232, ${(impact * 0.16).toFixed(
                3
              )}) 38%, rgba(255,255,255,0) 74%)`,
              mixBlendMode: "screen",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "42%",
              width: `${(1 - impact) * 1550 + 260}px`,
              height: `${(1 - impact) * 1550 + 260}px`,
              transform: "translate(-50%, -50%)",
              borderRadius: "50%",
              border: `2px solid rgba(255, 255, 255, ${(impact * 0.6).toFixed(3)})`,
              boxShadow: `0 0 34px rgba(255, 255, 255, ${(impact * 0.45).toFixed(3)})`,
            }}
          />
        </>
      )}

      {/* 暗い余韻を残すシネマティックビネット */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 74% 72% at 50% 46%, rgba(0,0,0,0) 42%, rgba(8,9,14,${(
            0.78 -
            brightBg * 0.12
          ).toFixed(2)}) 100%)`,
        }}
      />

      {/* 微細スキャンライン＆古印刷ザラザラ感 */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.016) 0px, rgba(255,255,255,0.016) 1px, transparent 1px, transparent 4px)",
        }}
      />
    </AbsoluteFill>
  );
};

// December Lights — Bridge 専用：並木道イルミネーションの「消灯 → 暗闇 → ランダム瞬き → 奥から手前へ連続点灯」
//   mode="fadeOut"（192.0〜200.98）：奥（タワー・消失点）から手前へ灯りが順に消え、暗闇へ沈む
//   mode="waveOn" （222.4〜224.6、時刻は fullData の BRIDGE_* ＝波形実測）：
//     1) 静寂ホールドの黒から、暗い並木道がじわっと戻りつつランダムに純白の光がチカチカッと瞬き始める（222.4〜224.0、223.4 のフィルで密に）
//     2) 224.0 楽器隊の入りに合わせて、最奥の東京タワー＆消失点から手前へ一気に連続点灯（223.95〜224.45）
//     3) 手前まで迫り来てダーン！と白金の大解放へ、224.6 のラスサビへ接続（224.3〜224.6）
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import {
  BRIDGE_PICKUP,
  BRIDGE_RELIGHT_START,
  BRIDGE_SLAM,
  BRIDGE_WAVE_END,
  beatPulse,
  clamp01,
  easeOut,
  lerp,
  mulberry32,
  smoothstep,
} from "./fullData";

export type BridgeIllumWaveProps = {
  mode: "fadeOut" | "waveOn";
  /** 0..1 セクション内の進行度 */
  progress: number;
  /** 曲全体の秒数 */
  t: number;
  W: number;
  H: number;
  vertical: boolean;
  opacity?: number;
};

const SRC_NORMAL = staticFile("december-lights/hd/kf_empty_avenue.jpg");
const SRC_DARK = staticFile("december-lights/hd/kf_empty_avenue_dark.jpg");
const SRC_BRIGHT = staticFile("december-lights/hd/kf_empty_avenue_bright.jpg");

const IMG_ASPECT = 16 / 9;
// 画像に対する比率（グリッドで実測）
const VP = { x: 0.505, y: 0.615 }; // 並木道の消失点
const TOWER = { x: 0.6, y: 0.36 }; // 東京タワーの中心

const SEC_FADE_OUT = 200.98 - 192.0;
const SEC_WAVE_ON = BRIDGE_WAVE_END - BRIDGE_RELIGHT_START;

// waveOn の進行区間（progress）。曲の秒数から換算する
const ps = (sec: number) => (sec - BRIDGE_RELIGHT_START) / SEC_WAVE_ON;
const TWINKLE_END = ps(BRIDGE_SLAM); // ランダムなチカチカ瞬きフェーズ（楽器隊の入りまで）
const TOWER_P0 = ps(BRIDGE_SLAM - 0.2); // 最奥・東京タワーと消失点が最初にパッと灯る
const TOWER_P1 = ps(BRIDGE_SLAM + 0.15);
const RUSH_P0 = ps(BRIDGE_SLAM - 0.05); // 奥(s=0) → 手前(s=sStart) へ一気に押し寄せる連続点灯
const RUSH_P1 = ps(BRIDGE_SLAM + 0.45);
const BURST_P0 = ps(BRIDGE_SLAM + 0.3); // 手前到達〜ダーン！の大解放
// チカチカの出現範囲：灯り始め → 「バーン」直前のフィルで密度ピーク
const BLINK_P0 = ps(BRIDGE_RELIGHT_START + 0.08);
const BLINK_P1 = ps(BRIDGE_PICKUP + 0.35);

// fadeOut の進行区間（従来通り：奥から手前へ静かに消える）
const OFF_SKY_P0 = 0.03;
const OFF_SKY_P1 = 0.16;
const OFF_P0 = 0.1;
const OFF_P1 = 0.92;

const PERSP_K = 3;

/**
 * 奥行き s（0 = 消失点/最奥, sStart = カメラ最手前）の計算。
 * waveOn（奥→手前）：z=1（奥）から z=0（手前）へ等速で近づけると、
 * 最初は奥でズラズラズラッと細かく進み、手前に来るほどグワッと加速して迫り来る！
 */
const rushS = (q: number, sStart: number): number => {
  const z = 1 - Math.pow(clamp01(q), 0.92);
  const inv = 1 / (1 + PERSP_K * z);
  const lo = 1 / (1 + PERSP_K);
  return (sStart * (inv - lo)) / (1 - lo);
};

const fadeOutS = (q: number, sStart: number): number => {
  const z = Math.pow(clamp01(1 - q), 1.1);
  const inv = 1 / (1 + PERSP_K * z);
  const lo = 1 / (1 + PERSP_K);
  return (sStart * (inv - lo)) / (1 - lo);
};

const waveFrontS = (mode: BridgeIllumWaveProps["mode"], p: number, sStart: number): number => {
  if (mode === "waveOn") {
    if (p <= RUSH_P0) return 0;
    return rushS((p - RUSH_P0) / (RUSH_P1 - RUSH_P0), sStart);
  }
  return fadeOutS((p - OFF_P0) / (OFF_P1 - OFF_P0), sStart);
};

const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

/** 奥行き s の断面（消失点まわりに縮小した画面枠）の左右端・下端 */
const sectionEdges = (s: number) => ({
  L: VP.x * (1 - s),
  R: VP.x + s * (1 - VP.x),
  B: VP.y + s * (1 - VP.y),
});

/** fadeOut 用：断面 s より手前（左右の並木＋足元）を 1 にするマスク */
const outerLitMask = (s: number, sky: number): string => {
  const { L, R, B } = sectionEdges(s);
  const f = 0.018 + 0.07 * s;
  const side = `linear-gradient(90deg, #000 0%, #000 ${pct(L - f)}, transparent ${pct(L)}, transparent ${pct(R)}, #000 ${pct(R + f)}, #000 100%)`;
  const fb = f * 1.3;
  const ground = `linear-gradient(180deg, transparent 0%, transparent ${pct(B + fb * 0.35)}, #000 ${pct(B + fb * 1.35)}, #000 100%)`;
  const layers = [side, ground];
  if (sky > 0.001) {
    const r = lerp(0, 1.35, sky);
    layers.push(
      `radial-gradient(ellipse ${pct(r * 0.75)} ${pct(r)} at ${pct(TOWER.x)} ${pct(TOWER.y)}, #000 0%, #000 55%, transparent 100%)`,
    );
  }
  return layers.join(", ");
};

/** fadeOut 用：タワーの柱を最初に消すガード */
const towerGuard = (sky: number): string => {
  const xa = 0.4;
  const xb = 0.7;
  const fe = 0.09;
  const col = `linear-gradient(90deg, #000 0%, #000 ${pct(xa - fe)}, transparent ${pct(xa)}, transparent ${pct(xb)}, #000 ${pct(xb + fe)}, #000 100%)`;
  const below = `linear-gradient(180deg, transparent 0%, transparent ${pct(VP.y - 0.11)}, #000 ${pct(VP.y - 0.03)}, #000 100%)`;
  const layers = [col, below];
  if (sky > 0.001) {
    const r = lerp(0, 1.35, sky);
    layers.push(
      `radial-gradient(ellipse ${pct(r * 0.75)} ${pct(r)} at ${pct(TOWER.x)} ${pct(TOWER.y)}, #000 0%, #000 55%, transparent 100%)`,
    );
  }
  return layers.join(", ");
};

/** waveOn（奥→手前）用：断面 s より奥（内側：消失点〜s）を 1 にする横・縦マスク */
const innerH = (s: number) => {
  if (s <= 0.001) return "linear-gradient(90deg, transparent 0%, transparent 100%)";
  if (s >= 1.05) return "linear-gradient(90deg, #000 0%, #000 100%)";
  const { L, R } = sectionEdges(s);
  const f = 0.02 + 0.065 * s;
  return `linear-gradient(90deg, transparent 0%, transparent ${pct(L - f)}, #000 ${pct(L)}, #000 ${pct(R)}, transparent ${pct(R + f)}, transparent 100%)`;
};

const innerV = (s: number) => {
  if (s <= 0.001) return "linear-gradient(180deg, transparent 0%, transparent 100%)";
  if (s >= 1.05) return "linear-gradient(180deg, #000 0%, #000 100%)";
  const { B } = sectionEdges(s);
  const f = 0.02 + 0.075 * s;
  // 奥(s小)は地平線付近の木々の高さだけ、手前(s大)になるにつれて高い枝まで自然に広がる
  const T = Math.max(-0.08, VP.y - 0.08 - s * 0.92);
  return `linear-gradient(180deg, transparent 0%, transparent ${pct(T)}, #000 ${pct(T + 0.12)}, #000 ${pct(B)}, transparent ${pct(B + f)}, transparent 100%)`;
};

/** waveOn の光の波頭リング（sInner..sOuter の帯だけ抜く）用の外側マスク */
const outsideBandH = (sInner: number) => {
  const { L, R } = sectionEdges(sInner);
  const f = 0.018 + 0.05 * sInner;
  return `linear-gradient(90deg, #000 0%, #000 ${pct(L - f)}, transparent ${pct(L)}, transparent ${pct(R)}, #000 ${pct(R + f)}, #000 100%)`;
};

const maskStyle = (m: string): React.CSSProperties => ({
  maskImage: m,
  WebkitMaskImage: m,
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
  maskSize: "100% 100%",
  WebkitMaskSize: "100% 100%",
});

/* ------------------------------------------------------------------ */
/* フェーズ1：ランダムなチカチカ瞬き（街路樹・枝・石畳のあちこちから）      */
/* ------------------------------------------------------------------ */
type RandomBlink = {
  x: number;
  y: number;
  size: number;
  startP: number;
  freq: number;
  ph: number;
  star: boolean;
  ice: boolean;
  spot: boolean;
};

const RANDOM_BLINKS: RandomBlink[] = (() => {
  const rnd = mulberry32(122577);
  const list: RandomBlink[] = [];
  for (let i = 0; i < 52; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    // パース上の街路樹〜石畳エリアにランダム分布
    const ds = 0.08 + Math.pow(rnd(), 0.85) * 0.88;
    const isGround = rnd() < 0.22;
    const xBase = side < 0 ? VP.x * (1 - ds) : VP.x + ds * (1 - VP.x);
    const x = clamp01(xBase + (rnd() - 0.5) * (0.06 + 0.12 * ds));
    const y = isGround
      ? clamp01(VP.y + ds * (0.1 + rnd() * 0.28))
      : clamp01(VP.y - ds * (0.08 + rnd() * 0.65));
    list.push({
      x,
      y,
      size: (0.45 + rnd() * 1.15) * (0.4 + ds * 0.9),
      // 灯り始めはまばら → 「バーン」直前のフィルに向けて一気に増える
      startP: BLINK_P0 + Math.pow(rnd(), 0.75) * (BLINK_P1 - BLINK_P0),
      freq: 9 + rnd() * 16,
      ph: rnd() * 6.28,
      star: rnd() < 0.45,
      ice: rnd() < 0.45,
      spot: i < 16, // 一部は実際に SRC_BRIGHT の局所パッチをチカッと光らせる
    });
  }
  return list;
})();

/* ------------------------------------------------------------------ */
/* 街路樹ごとの「点灯の瞬間」：奥(s小) → 手前(s大) へズラズラズラッと弾ける  */
/* ------------------------------------------------------------------ */
type Flare = { s: number; side: -1 | 1; idx: number };
// 奥から手前まで12対（24本）の木でズラズラズラッと連続スパーク！
const TREE_DEPTHS = Array.from({ length: 12 }, (_, k) => 0.88 * Math.pow(0.76, 11 - k));
const FLARES: Flare[] = TREE_DEPTHS.flatMap((s, k) => [
  { s, side: -1 as const, idx: k * 2 },
  { s: s * 1.03, side: 1 as const, idx: k * 2 + 1 }, // 左右わずかにずらしてズラズラ感
]);

type Spark = { a: number; v: number; size: number; life: number; tw: number; star: boolean; ice: boolean };
const SPARKS_PER_FLARE = 8;
const SPARKS: Spark[][] = FLARES.map((f) => {
  const rnd = mulberry32(9011 + f.idx * 131);
  return Array.from({ length: SPARKS_PER_FLARE }, () => ({
    a: rnd() * Math.PI * 2,
    v: 0.25 + rnd() * 0.95,
    size: 0.5 + rnd() * 1.1,
    life: 0.55 + rnd() * 0.85,
    tw: rnd() * 6.28,
    star: rnd() < 0.38,
    ice: rnd() < 0.5,
  }));
});

// 終盤の大解放で画面を包む光の粒
type Mote = { x: number; y: number; vy: number; vx: number; size: number; tw: number; delay: number; star: boolean };
const MOTES: Mote[] = (() => {
  const rnd = mulberry32(216216);
  return Array.from({ length: 90 }, () => ({
    x: rnd(),
    y: rnd(),
    vy: -(0.018 + rnd() * 0.055),
    vx: (rnd() - 0.5) * 0.035,
    size: 0.4 + rnd() * 1.4,
    tw: rnd() * 6.28,
    delay: rnd(),
    star: rnd() < 0.32,
  }));
})();

const crossingP = (front: (p: number) => number, sTarget: number, increasing: boolean): number => {
  let lo = 0;
  let hi = 1;
  const f0 = front(0);
  const f1 = front(1);
  if (increasing ? sTarget <= f0 : sTarget >= f0) return 0;
  if (increasing ? sTarget >= f1 : sTarget <= f1) return 2;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    const v = front(mid);
    if (increasing ? v < sTarget : v > sTarget) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

const ICE = "220,238,255";
const WHITE = "255,255,255";
const PLATINUM = "255,247,228";
const WARM = "255,214,150";

export const BridgeIllumWave: React.FC<BridgeIllumWaveProps> = ({ mode, progress, t, W, H, vertical, opacity = 1 }) => {
  if (opacity <= 0.001) return null;
  const p = clamp01(progress);
  const waveOn = mode === "waveOn";
  const durSec = waveOn ? SEC_WAVE_ON : SEC_FADE_OUT;

  /* ---------------- レイアウト（16:9 を cover、消失点を中心にスローズーム＋呼吸） ---------------- */
  const coverH = Math.max(H, W / IMG_ASPECT);
  const Hd = coverH;
  const Wd = coverH * IMG_ASPECT;
  const left = vertical ? Math.min(0, Math.max(W - Wd, W / 2 - VP.x * Wd)) : (W - Wd) / 2;
  const top = (H - Hd) / 2;

  let zoom: number;
  if (waveOn) {
    // ランダム瞬き中は静かに構え → 奥からの光の奔流に合わせてグッと前進 → バーンで押し込む
    zoom =
      1.02 +
      0.02 * smoothstep(0, RUSH_P0, p) +
      0.075 * Math.pow(smoothstep(RUSH_P0, RUSH_P1, p), 1.35) +
      0.045 * Math.pow(smoothstep(BURST_P0, 1, p), 1.8);
  } else {
    zoom = lerp(1.03, 1.075, p);
  }
  const swayX = Math.sin(t * 0.61 + 1.3) * 0.0016 + Math.sin(t * 0.23) * 0.0012;
  const swayY = Math.cos(t * 0.49 + 0.4) * 0.0013;
  const u = Hd / 1080;

  /* ---------------- 波頭 ---------------- */
  const xl = (-left / Wd - VP.x) / zoom + VP.x;
  const xr = ((W - left) / Wd - VP.x) / zoom + VP.x;
  const yb = ((H - top) / Hd - VP.y) / zoom + VP.y;
  const sVis = Math.max((VP.x - xl) / VP.x, (xr - VP.x) / (1 - VP.x), (yb - VP.y) / (1 - VP.y));
  const sStart = Math.min(1.14, sVis + 0.12);

  const front = (pp: number) => waveFrontS(mode, pp, sStart);
  const s = front(p);
  const pulse = beatPulse(t);

  // タワー＆最奥の点灯（waveOn は最初に奥のタワーがパッと点いてから手前へ流れる！）
  const towerReveal = waveOn ? smoothstep(TOWER_P0, TOWER_P1, p) : 1 - smoothstep(OFF_SKY_P0, OFF_SKY_P1, p);
  const release = waveOn ? smoothstep(BURST_P0, 1, p) : 0;
  const brightBoost = waveOn ? 1.06 + 0.06 * pulse * smoothstep(RUSH_P0, RUSH_P1, p) + 0.32 * Math.pow(release, 1.3) : 1;
  const sink = waveOn ? lerp(0.88, 1.02, smoothstep(0, RUSH_P1, p)) : lerp(1, 0.78, smoothstep(0.55, 1, p));
  // 静寂ホールドの黒から、暗い並木道がチカチカと一緒にじわっと戻ってくる
  //   チカチカ中は暗いまま（最大 0.5 程度）にして光の粒を際立たせ、奥→手前の奔流で一気に全開へ
  const darkBase = waveOn
    ? 0.04 + 0.48 * Math.pow(smoothstep(0, TWINKLE_END, p), 2.2) + 0.48 * smoothstep(RUSH_P0, RUSH_P1, p)
    : 1;

  /* ---------------- waveOn フェーズ1：ランダム局所パッチ点灯（チカチカッ！） ---------------- */
  const randomSpotMask = (() => {
    if (!waveOn || p > RUSH_P1) return "";
    const fadeAll = 1 - smoothstep(TWINKLE_END, ps(BRIDGE_SLAM + 0.25), p);
    if (fadeAll <= 0.01) return "";
    const parts: string[] = [];
    for (const b of RANDOM_BLINKS) {
      if (!b.spot || p < b.startP) continue;
      // 鋭いチカチカパルス（不規則に点滅）
      const raw = 0.5 + 0.5 * Math.sin(t * b.freq + b.ph) * Math.cos(t * (b.freq * 0.43) + b.ph * 1.7);
      const flick = Math.pow(clamp01((raw - 0.35) / 0.65), 1.8) * fadeAll;
      if (flick < 0.08) continue;
      const rad = (0.045 + 0.06 * b.size) * (0.7 + flick * 0.5);
      parts.push(
        `radial-gradient(ellipse ${pct(rad)} ${pct(rad * 1.75)} at ${pct(b.x)} ${pct(b.y)}, rgba(0,0,0,${flick.toFixed(3)}) 0%, rgba(0,0,0,${(flick * 0.45).toFixed(3)}) 48%, transparent 100%)`,
      );
    }
    return parts.join(", ");
  })();

  /* ---------------- waveOn 波頭バンド（奥→手前へ走る光の壁） ---------------- */
  const bandW = 0.06 + 0.18 * s;
  const sInner = Math.max(0, s - bandW);
  const bandOn = waveOn && p > RUSH_P0 && p < RUSH_P1 + 0.05;
  const bandA = bandOn
    ? (0.62 + 0.32 * pulse) * smoothstep(RUSH_P0, RUSH_P0 + 0.06, p) * (1 - smoothstep(RUSH_P1 - 0.03, RUSH_P1 + 0.05, p))
    : 0;

  /* ---------------- ランダム・チカチカ光点（フェーズ1） ---------------- */
  const blinkEls: React.ReactNode[] = [];
  if (waveOn && p < RUSH_P1) {
    const fadeAll = 1 - smoothstep(ps(BRIDGE_SLAM + 0.1), RUSH_P1, p);
    RANDOM_BLINKS.forEach((b, bi) => {
      if (p < b.startP) return;
      const ramp = smoothstep(b.startP, b.startP + 0.03, p);
      // チカチカッ！と鋭く瞬くエンベロープ
      const wave = Math.sin(t * b.freq + b.ph) * 0.6 + Math.sin(t * b.freq * 1.73 + b.ph * 2.1) * 0.4;
      const spark = Math.pow(clamp01((wave + 0.25) / 1.25), 2.4);
      const a = ramp * fadeAll * spark * 0.95;
      if (a < 0.05) return;
      const cx = b.x * Wd;
      const cy = b.y * Hd;
      const d = u * b.size * 13 * (0.7 + spark * 0.6);
      const col = b.ice ? ICE : WHITE;
      blinkEls.push(
        <React.Fragment key={`rb${bi}`}>
          <div
            style={{
              position: "absolute",
              left: cx - d,
              top: cy - d,
              width: d * 2,
              height: d * 2,
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(${WHITE},${a.toFixed(3)}) 0%, rgba(${col},${(a * 0.55).toFixed(3)}) 32%, rgba(${col},0) 72%)`,
            }}
          />
          {b.star ? (
            <>
              <div
                style={{
                  position: "absolute",
                  left: cx - d * 3.8,
                  top: cy - u * 0.9,
                  width: d * 7.6,
                  height: u * 1.8,
                  background: `linear-gradient(90deg, rgba(${col},0), rgba(${WHITE},${(a * 0.95).toFixed(3)}), rgba(${col},0))`,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: cx - u * 0.9,
                  top: cy - d * 2.4,
                  width: u * 1.8,
                  height: d * 4.8,
                  background: `linear-gradient(180deg, rgba(${col},0), rgba(${WHITE},${(a * 0.85).toFixed(3)}), rgba(${col},0))`,
                }}
              />
            </>
          ) : null}
        </React.Fragment>,
      );
    });
  }

  /* ---------------- 街路樹ごとのフレア（waveOn = 奥→手前、fadeOut = 奥→手前） ---------------- */
  const flareEls: React.ReactNode[] = [];
  FLARES.forEach((fl, fi) => {
    const pk = crossingP(front, fl.s, waveOn);
    if (pk > 1) return;
    const age = (p - pk) * durSec;
    if (age < -0.04) return;
    const life = waveOn ? 1.35 : 1.1;
    if (age > life) return;
    const env = waveOn
      ? smoothstep(-0.04, 0.04, age) * Math.exp(-Math.max(0, age) * 2.8)
      : smoothstep(-0.04, 0.03, age) * Math.exp(-Math.max(0, age) * 4.5) * 0.45;
    if (env < 0.004) return;
    const ds = fl.s;
    const cx = fl.side < 0 ? VP.x * (1 - ds) + 0.02 * ds : VP.x + ds * (1 - VP.x) - 0.02 * ds;
    const cy = VP.y - ds * 0.52;
    const gx = fl.side < 0 ? VP.x * (1 - ds * 0.72) : VP.x + ds * 0.72 * (1 - VP.x);
    const gy = VP.y + ds * 0.34;
    const sz = 0.28 + ds;
    const key = `fl${fi}`;
    if (waveOn) {
      const bloomD = Wd * (0.09 + 0.34 * ds);
      const streakW = Wd * (0.16 + 0.9 * ds);
      const streakH = u * (2.8 + 7.5 * ds);
      flareEls.push(
        <React.Fragment key={key}>
          <div
            style={{
              position: "absolute",
              left: cx * Wd - (bloomD * (1 + age * 0.65)) / 2,
              top: cy * Hd - (bloomD * (1 + age * 0.65)) / 2,
              width: bloomD * (1 + age * 0.65),
              height: bloomD * (1 + age * 0.65),
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(${WHITE},${(0.95 * env).toFixed(3)}) 0%, rgba(${ICE},${(0.52 * env).toFixed(3)}) 22%, rgba(${PLATINUM},${(0.18 * env).toFixed(3)}) 48%, rgba(${PLATINUM},0) 70%)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: cx * Wd - (streakW * 1.25 * (1 + age * 0.8)) / 2,
              top: cy * Hd - streakH / 2,
              width: streakW * 1.25 * (1 + age * 0.8),
              height: streakH,
              background: `linear-gradient(90deg, rgba(${ICE},0) 0%, rgba(${ICE},${(0.55 * env).toFixed(3)}) 30%, rgba(${WHITE},${env.toFixed(3)}) 50%, rgba(${ICE},${(0.55 * env).toFixed(3)}) 70%, rgba(${ICE},0) 100%)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: gx * Wd - (streakW * 0.72) / 2,
              top: gy * Hd - streakH * 0.4,
              width: streakW * 0.72,
              height: streakH * 0.8,
              background: `linear-gradient(90deg, rgba(${ICE},0) 0%, rgba(${WHITE},${(0.65 * env).toFixed(3)}) 50%, rgba(${ICE},0) 100%)`,
              filter: `blur(${(1.5 * u).toFixed(2)}px)`,
            }}
          />
          {SPARKS[fi].map((sp, si) => {
            if (age < 0 || age > sp.life) return null;
            const k = age / sp.life;
            const dist = sp.v * easeOut(k, 2.2) * Wd * 0.095 * sz;
            const x = cx * Wd + Math.cos(sp.a) * dist;
            const y = cy * Hd + Math.sin(sp.a) * dist * 0.75 + k * k * Hd * 0.02;
            const a = (1 - k) * (0.6 + 0.4 * Math.sin(t * 19 + sp.tw)) * smoothstep(0, 0.04, age);
            const d = u * sp.size * (3 + 5 * sz);
            const col = sp.ice ? ICE : WHITE;
            return (
              <React.Fragment key={si}>
                <div
                  style={{
                    position: "absolute",
                    left: x - d,
                    top: y - d,
                    width: d * 2,
                    height: d * 2,
                    borderRadius: "50%",
                    background: `radial-gradient(circle, rgba(${WHITE},${a.toFixed(3)}) 0%, rgba(${col},${(a * 0.5).toFixed(3)}) 35%, rgba(${col},0) 70%)`,
                  }}
                />
                {sp.star ? (
                  <>
                    <div style={{ position: "absolute", left: x - d * 3, top: y - u * 0.6, width: d * 6, height: u * 1.2, background: `linear-gradient(90deg, rgba(${col},0), rgba(${WHITE},${(a * 0.9).toFixed(3)}), rgba(${col},0))` }} />
                    <div style={{ position: "absolute", left: x - u * 0.6, top: y - d * 2.2, width: u * 1.2, height: d * 4.4, background: `linear-gradient(180deg, rgba(${col},0), rgba(${WHITE},${(a * 0.8).toFixed(3)}), rgba(${col},0))` }} />
                  </>
                ) : null}
              </React.Fragment>
            );
          })}
        </React.Fragment>,
      );
    } else {
      const d = Wd * (0.04 + 0.12 * ds);
      flareEls.push(
        <div
          key={key}
          style={{
            position: "absolute",
            left: cx * Wd - d / 2,
            top: cy * Hd - d / 2,
            width: d,
            height: d,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(${WARM},${(0.5 * env).toFixed(3)}) 0%, rgba(${WARM},${(0.12 * env).toFixed(3)}) 45%, rgba(${WARM},0) 70%)`,
          }}
        />,
      );
    }
  });

  /* ---------------- 東京タワー点灯の光芒（waveOn では最初に奥から火が点く起点！） ---------------- */
  const towerAge = (p - TOWER_P0) * durSec;
  const towerEnv =
    waveOn && towerAge > -0.05
      ? smoothstep(-0.05, 0.12, towerAge) * (0.45 + 0.55 * Math.exp(-Math.max(0, towerAge) * 1.2) + 0.4 * release)
      : 0;

  /* ---------------- 大解放：ハレーション・白金ヴェール・光の粒 ---------------- */
  const halation = waveOn
    ? 0.22 * smoothstep(RUSH_P0, RUSH_P1, p) + 0.65 * Math.pow(release, 1.25)
    : 0.2 * (1 - smoothstep(0, 0.6, p));
  const veil = waveOn ? 0.36 * Math.pow(smoothstep(BURST_P0, 1, p), 1.6) : 0;
  const moteAmt = waveOn ? smoothstep(RUSH_P0, 1, p) : 0;
  const vignette = waveOn ? lerp(0.64, 0.1, smoothstep(RUSH_P0, 0.95, p)) : lerp(0.2, 0.6, smoothstep(0.2, 1, p));

  const layerImg: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: Wd, height: Hd };

  // waveOn 時の最奥タワー＆消失点スポットマスク（奥から光が立ち上がる起点）
  const towerRadial =
    towerReveal > 0.005
      ? `radial-gradient(ellipse ${pct(lerp(0.06, 0.55, towerReveal))} ${pct(lerp(0.08, 0.62, towerReveal))} at ${pct(lerp(TOWER.x, VP.x, 0.35))} ${pct(lerp(TOWER.y, VP.y, 0.35))}, #000 0%, #000 45%, transparent 100%)`
      : "";

  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden", backgroundColor: "#03060f" }}>
      <div
        style={{
          position: "absolute",
          left,
          top,
          width: Wd,
          height: Hd,
          transformOrigin: `${pct(VP.x)} ${pct(VP.y)}`,
          transform: `translate(${(swayX * W).toFixed(2)}px, ${(swayY * H).toFixed(2)}px) scale(${zoom.toFixed(5)})`,
          filter: `brightness(${sink.toFixed(3)})`,
        }}
      >
        {/* 1. 暗闇（完全消灯）。waveOn では静寂ホールドの黒からじわっと戻る */}
        <Img src={SRC_DARK} style={{ ...layerImg, opacity: darkBase }} />

        {/* 2. 灯り本体 */}
        {waveOn ? (
          <>
            {/* 2a. フェーズ1：ランダムにチカッと部分点灯する SRC_BRIGHT パッチ */}
            {randomSpotMask ? (
              <div style={{ ...layerImg, ...maskStyle(randomSpotMask) }}>
                <Img src={SRC_BRIGHT} style={{ ...layerImg, filter: "brightness(1.18)" }} />
              </div>
            ) : null}

            {/* 2b. 最奥（東京タワー＆消失点）の起点点灯 */}
            {towerRadial ? (
              <div style={{ ...layerImg, ...maskStyle(towerRadial) }}>
                <Img
                  src={SRC_BRIGHT}
                  style={{ ...layerImg, filter: `brightness(${brightBoost.toFixed(3)}) saturate(${lerp(1, 0.85, release).toFixed(3)})` }}
                />
              </div>
            ) : null}

            {/* 2c. フェーズ2：奥(s=0) → 手前(s=sStart) へズラズラズラッと広がる連続点灯 */}
            {s > 0.002 ? (
              <div style={{ ...layerImg, ...maskStyle(innerH(s)) }}>
                <div style={{ ...layerImg, ...maskStyle(innerV(s)) }}>
                  <Img
                    src={SRC_BRIGHT}
                    style={{ ...layerImg, filter: `brightness(${brightBoost.toFixed(3)}) saturate(${lerp(1, 0.82, release).toFixed(3)})` }}
                  />
                </div>
              </div>
            ) : null}
          </>
        ) : (
          /* fadeOut：従来通り奥から手前へ静かに消灯 */
          <div style={{ ...layerImg, ...maskStyle(towerGuard(towerReveal)) }}>
            <div style={{ ...layerImg, ...maskStyle(outerLitMask(s, towerReveal)) }}>
              <Img src={SRC_NORMAL} style={layerImg} />
            </div>
          </div>
        )}

        {/* 3. 光の波頭：奥→手前へ押し寄せる「光の壁」（空に柱が立たないよう高コントラストで光源だけ発光） */}
        {bandA > 0.003 ? (
          <div style={{ ...layerImg, mixBlendMode: "screen", opacity: bandA }}>
            <div style={{ ...layerImg, ...maskStyle(innerH(s)) }}>
              <div style={{ ...layerImg, ...maskStyle(innerV(s)) }}>
                <div style={{ ...layerImg, ...maskStyle(outsideBandH(sInner)) }}>
                  <Img src={SRC_BRIGHT} style={{ ...layerImg, filter: `brightness(1.85) contrast(1.35) saturate(0.55) blur(${(2.6 * u).toFixed(2)}px)` }} />
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* 4. ハレーション：点いた灯りが白金に滲む */}
        {halation > 0.003 ? (
          waveOn ? (
            <div style={{ ...layerImg, mixBlendMode: "screen", opacity: halation, ...maskStyle(innerH(s)) }}>
              <div style={{ ...layerImg, ...maskStyle(innerV(s)) }}>
                <Img src={SRC_BRIGHT} style={{ ...layerImg, filter: `blur(${(22 * u).toFixed(1)}px) brightness(1.3) saturate(0.65)` }} />
              </div>
            </div>
          ) : (
            <div style={{ ...layerImg, mixBlendMode: "screen", opacity: halation, ...maskStyle(towerGuard(towerReveal)) }}>
              <div style={{ ...layerImg, ...maskStyle(outerLitMask(s, towerReveal)) }}>
                <Img src={SRC_NORMAL} style={{ ...layerImg, filter: `blur(${(22 * u).toFixed(1)}px) brightness(1.25) saturate(0.7)` }} />
              </div>
            </div>
          )
        ) : null}

        {/* 5a. ランダム・チカチカ瞬き粒子（フェーズ1） */}
        {blinkEls.length > 0 ? <div style={{ ...layerImg, mixBlendMode: "screen" }}>{blinkEls}</div> : null}

        {/* 5b. 街路樹フレア・粒子（奥→手前へズラズラズラッと弾ける） */}
        <div style={{ ...layerImg, mixBlendMode: "screen" }}>{flareEls}</div>

        {/* 6. 東京タワー点灯の光芒 */}
        {towerEnv > 0.003 ? (
          <div style={{ ...layerImg, mixBlendMode: "screen" }}>
            <div
              style={{
                position: "absolute",
                left: TOWER.x * Wd - Wd * 0.22,
                top: TOWER.y * Hd - Wd * 0.22,
                width: Wd * 0.44,
                height: Wd * 0.44,
                borderRadius: "50%",
                background: `radial-gradient(circle, rgba(${WHITE},${(0.85 * towerEnv).toFixed(3)}) 0%, rgba(${PLATINUM},${(0.35 * towerEnv).toFixed(3)}) 20%, rgba(${PLATINUM},0) 62%)`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: TOWER.x * Wd - Wd * 0.75,
                top: TOWER.y * Hd - u * 5,
                width: Wd * 1.5,
                height: u * 10,
                background: `linear-gradient(90deg, rgba(${ICE},0) 0%, rgba(${ICE},${(0.6 * towerEnv).toFixed(3)}) 35%, rgba(${WHITE},${towerEnv.toFixed(3)}) 50%, rgba(${ICE},${(0.6 * towerEnv).toFixed(3)}) 65%, rgba(${ICE},0) 100%)`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: TOWER.x * Wd - u * 3,
                top: TOWER.y * Hd - Hd * 0.32,
                width: u * 6,
                height: Hd * 0.64,
                background: `linear-gradient(180deg, rgba(${WHITE},0) 0%, rgba(${WHITE},${(0.7 * towerEnv).toFixed(3)}) 50%, rgba(${WHITE},0) 100%)`,
              }}
            />
          </div>
        ) : null}
      </div>

      {/* 7. 解放の光の粒（画面全体を包む） */}
      {moteAmt > 0.003 ? (
        <AbsoluteFill style={{ mixBlendMode: "screen" }}>
          {MOTES.map((m, i) => {
            const appear = smoothstep(m.delay * 0.7, m.delay * 0.7 + 0.25, moteAmt);
            if (appear <= 0.003) return null;
            const tt = (p - RUSH_P0) * durSec;
            const x = (((m.x + m.vx * tt) % 1) + 1) % 1;
            const y = (((m.y + m.vy * tt) % 1) + 1) % 1;
            const a = appear * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 7.3 + m.tw)));
            const d = (W / 1920) * (vertical ? 1.4 : 1) * m.size * 9;
            const col = i % 3 === 0 ? ICE : PLATINUM;
            return (
              <React.Fragment key={i}>
                <div
                  style={{
                    position: "absolute",
                    left: x * W - d,
                    top: y * H - d,
                    width: d * 2,
                    height: d * 2,
                    borderRadius: "50%",
                    background: `radial-gradient(circle, rgba(${WHITE},${a.toFixed(3)}) 0%, rgba(${col},${(a * 0.45).toFixed(3)}) 35%, rgba(${col},0) 70%)`,
                  }}
                />
                {m.star ? (
                  <div style={{ position: "absolute", left: x * W - d * 3.5, top: y * H - 0.7, width: d * 7, height: 1.4, background: `linear-gradient(90deg, rgba(${col},0), rgba(${WHITE},${(a * 0.85).toFixed(3)}), rgba(${col},0))` }} />
                ) : null}
              </React.Fragment>
            );
          })}
        </AbsoluteFill>
      ) : null}

      {/* 8. 白金のヴェール（224.6 のラスサビへ受け渡す） */}
      {veil > 0.003 ? (
        <AbsoluteFill
          style={{
            mixBlendMode: "screen",
            background: `radial-gradient(ellipse 85% 75% at ${pct((left + VP.x * Wd) / W)} ${pct((top + VP.y * Hd) / H)}, rgba(${WHITE},${veil.toFixed(3)}) 0%, rgba(${PLATINUM},${(veil * 0.78).toFixed(3)}) 45%, rgba(${PLATINUM},${(veil * 0.48).toFixed(3)}) 100%)`,
          }}
        />
      ) : null}

      {/* 9. ビネット */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 75% 70% at 50% 55%, rgba(0,0,0,0) 45%, rgba(2,4,12,${vignette.toFixed(3)}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

export default BridgeIllumWave;

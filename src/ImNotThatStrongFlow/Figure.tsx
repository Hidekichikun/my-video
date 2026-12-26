import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Camera, Draw, H, W, WING_STEPS, paint } from "./gl";
import { wingOpenAt } from "./motion";

const RIG = 1120;
const RECT: Draw["rect"] = [(W - RIG) / 2, (H - RIG) / 2, RIG, RIG];

const LEFT = ["03_wing_L_base", "04_wing_L_upper", "05_wing_L_middle", "06_wing_L_primary", "07_wing_L_detail"];
const RIGHT = ["08_wing_R_base", "09_wing_R_upper", "10_wing_R_middle", "11_wing_R_primary", "12_wing_R_detail"];
/** 羽の層ごとの遅れ（秒）。先端の長い羽ほど後から付いてくる */
const LAYER_LAG = [0, 0.01, 0.025, 0.05, 0.035];
/** 付け根から羽先までの遅れ（秒） */
const TIP_LAG = 0.2;

const black = (n: string) => `layers/${n}.png`;
/** 白い翼は羽の模様を戻した作り直し版（scripts/ints_flow_assets.py） */
const white = (n: string) => (/wing_L_(base|upper|middle|primary)/.test(n) ? `flow/${n}_white.png` : `layers_white/${n}.png`);
const hd = (n: string) => `layers_hd/${n}.png`;

const HAIR = ["24_hair_front_L", "25_hair_front_R", "26_hair_side_L", "27_hair_side_R", "28_hair_strands"];
const ANGLES = {
  left: { file: "flow/angle_left.png", aspect: 853 / 1280, amp: 0.034 },
  right: { file: "flow/angle_right.png", aspect: 1, amp: 0.034 },
  rear: { file: "flow/angle_rear.png", aspect: 853 / 1280, amp: 0.028 },
  shield1: { file: "flow/shield_1.png", aspect: 1, amp: 0.012 },
  shield2: { file: "flow/shield_2.png", aspect: 1, amp: 0.012 },
} as const;
export type AngleName = keyof typeof ANGLES;

export const TEXTURES = [
  ...[...LEFT, ...RIGHT].flatMap((n) => [black(n), white(n)]),
  black("02_pedestal"),
  black("19_leg"),
  ...["16_dress_lower", "17_dress_fabric_L", "18_dress_fabric_R"].flatMap((n) => [black(n), white(n)]),
  ...["13_body", "14_arm_L", "15_arm_R", "20_head", "20_head_white_eyes", "21_eyes_closed", "23_hair_back", ...HAIR].map(hd),
  "layers_white_hd/13_body.png",
  "flow/angle_rear_white.png",
  ...Object.values(ANGLES).map((a) => a.file),
];

const Stage: React.FC<{ draws: Draw[]; filter?: string }> = ({ draws, filter }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) paint(ref.current, draws);
  });
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: W, height: H, filter }} />;
};

function wingParams(t: number, side: "L" | "R", lag: number, grow: number): Float32Array {
  const out = new Float32Array(WING_STEPS * 4);
  for (let i = 0; i < WING_STEPS; i++) {
    const l = lag + (TIP_LAG * i) / (WING_STEPS - 1);
    const open = wingOpenAt(t, l);
    const breath = Math.sin((t - l * 2) * 1.15) * (1.2 + open * 1.8);
    const deg = side === "L" ? -11 + open * 51 + breath : 11 - open * 34 - breath;
    out[i * 4] = (deg * Math.PI) / 180;
    out[i * 4 + 1] = (0.56 + open * 0.72) * grow;
    out[i * 4 + 2] = (0.88 + open * 0.22) * grow;
    out[i * 4 + 3] = (1 - open) * 0.035 - open * 0.018;
  }
  return out;
}

export const Goddess: React.FC<{
  t: number;
  cam: Camera;
  whiteMode: number;
  whiteEyes: number;
  eyesClosed: number;
  rimGlow: number;
  gust: number;
  light: number;
}> = ({ t, cam, whiteMode, whiteEyes, eyesClosed, rimGlow, gust, light }) => {
  // 白い姿はもともと明るいので、光を重ねすぎると白く飛ぶ
  const base = { t, cam, rect: RECT, light: light * (1 - whiteMode * 0.86) };
  // 翼は体より少し奥にあるので、カメラの寄りにわずかに遅れて見える
  const wingCam: Camera = { ...cam, x: cam.x * 0.9, scale: 1 + (cam.scale - 1) * 0.92 };
  const skin: Draw["tone"] = [1.04 + whiteMode * 0.24, 1 - whiteMode * 0.06, 1 - whiteMode * 0.28];
  const hair: Draw["tone"] = [1 + whiteMode * 0.16, 1 - whiteMode * 0.02, 1];
  const wingWave = 0.022 + gust * 0.02;
  const wing = (names: string[], side: "L" | "R", mirror: boolean): Draw[] =>
    names.map((n, i) => ({
      ...base,
      cam: wingCam,
      kind: "wing",
      tex: black(n),
      tex2: white(n),
      mix: whiteMode,
      // 輪郭の光は翼全体の形を持つ層だけに当てる（ばらの羽が浮いて見えないように）
      light: n.endsWith("middle") ? base.light : n.endsWith("primary") ? -base.light : 0,
      // ばらの羽の層は、白くなると貼り紙のように浮くので消していく
      opacity: n.endsWith("detail") ? 1 - whiteMode : 1,
      pivot: side === "L" ? [0.458, 0.335] : [0.542, 0.335],
      wing: wingParams(t, side, LAYER_LAG[i], mirror ? 1.02 : 1),
      amp: side === "L" ? wingWave : -wingWave,
      phase: -LAYER_LAG[i] * 5,
      mirror,
    }));

  const back: Draw[] = [
    { ...base, kind: "still", tex: black("02_pedestal") },
    ...wing(LEFT, "L", false),
    // 白い覚醒のあとは左翼を鏡写しにして左右対称にする（元の版と同じ）
    ...(whiteMode < 0.5 ? wing(RIGHT, "R", false) : wing(LEFT, "L", true)),
  ];
  const dress = (n: string): Draw => ({
    ...base, kind: "dress", tex: black(n), tex2: white(n), mix: whiteMode, amp: 1 + gust,
  });
  const still = (n: string, opacity = 1): Draw => ({ ...base, kind: "still", tex: hd(n), tone: skin, opacity });
  const hairLayer = (n: string, i: number): Draw => ({
    ...base, kind: "hair", tex: hd(n), tone: hair, amp: 1 + gust * 0.9, phase: i * 0.35,
  });
  const front: Draw[] = [
    hairLayer("23_hair_back", 0),
    { ...base, kind: "still", tex: black("19_leg"), tone: skin },
    dress("16_dress_lower"),
    dress("17_dress_fabric_L"),
    dress("18_dress_fabric_R"),
    { ...still("13_body"), tex2: "layers_white_hd/13_body.png", mix: whiteMode },
    still("14_arm_L"),
    still("15_arm_R"),
    still("20_head"),
    still("20_head_white_eyes", whiteEyes * (1 - eyesClosed)),
    still("21_eyes_closed", eyesClosed),
    ...HAIR.map((n, i) => hairLayer(n, i + 1)),
  ];
  const glow = `drop-shadow(0 0 ${(12 + rimGlow * 20 + whiteMode * 14).toFixed(2)}px rgba(${
    whiteMode > 0.35 ? "235, 242, 255" : "255, 130, 195"
  }, ${(rimGlow * 0.35 + whiteMode * 0.38).toFixed(3)}))`;
  return (
    <AbsoluteFill>
      <Stage draws={back} filter={glow} />
      <Stage draws={front} />
    </AbsoluteFill>
  );
};

export const Angle: React.FC<{ name: AngleName; t: number; cam: Camera; whiteWipe?: number }> = ({
  name, t, cam, whiteWipe,
}) => {
  const a = ANGLES[name];
  const h = H * 1.04;
  const w = h * a.aspect;
  const lo = whiteWipe === undefined ? 0 : -0.35 + whiteWipe * 1.4;
  return (
    <Stage
      draws={[
        {
          kind: "angle", tex: a.file, t, cam, amp: a.amp, pivot: [0.48, 0.36], mask: true,
          rect: [(W - w) / 2, (H - h) / 2, w, h], tone: [0.92, 1, 1],
          ...(whiteWipe === undefined ? {} : { tex2: "flow/angle_rear_white.png", grad: [lo, lo + 0.34] as [number, number] }),
        },
      ]}
    />
  );
};

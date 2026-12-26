import React from 'react';
import { AngelPuppet } from './AngelPuppet';
import { Print } from './LyricPrint';
import { clamp, easeIn, easeInOut, easeOut, lerp, PALETTE, PrintFrame, PrintStage, prog, stepped } from './PrintStage';
import { FeatherFall, FeatherFloor } from './Props';
import { at02, Slot, Still } from './Stills';
import { beat, level, punch } from './timeline';
import type { Cut, CutProps } from './types';

// Bridge（2:52.0〜3:23.7）。タイポの叩きつけ・版ズレの跳ね・スタンプは一切使わない。
// 動くのは呼吸・落ちる羽根・涙・転がる光輪だけ。文字は小さく、置くだけ。

const { ink, paper } = PALETTE;
const Fill: React.FC<{ bg: string; opacity?: number }> = ({ bg, opacity }) => <div style={{ position: 'absolute', left: -1500, top: -900, width: 3000, height: 1800, background: bg, opacity }} />;

/** 静かな文字：ふわりと濃くなり、静かに消える */
const Quiet: React.FC<{ t: number; at: number; out?: number; x: number; y: number; size?: number; hand?: boolean; children: React.ReactNode }> = ({ t, at, out = 1e9, x, y, size = 76, hand, children }) => {
  if (t < at - 0.02 || t > out) return null;
  return <Print t={t} at={0} x={x} y={y} size={size} kind={hand ? 'hand' : 'mincho'} vertical={!hand} stamp={0} wear={false} leading={hand ? 0.95 : 1.6} tracking={hand ? 0.01 : 0.12} opacity={Math.min(prog(t, at - 0.05, at + 0.35), 1 - prog(t, out - 0.3, out))} ghosts={[[3, 3, ink]]}>{children}</Print>;
};

/** ピンクの横顔が、息をしている */
const Breath: React.FC<CutProps> = ({ t }) => {
  const s = stepped(t, 172.15, 15);
  const breath = 0.5 - 0.5 * Math.cos(((s - 172.3) / 4.2) * Math.PI * 2);
  return (
    <PrintStage t={t} cam={{ zoom: 1.03 + (t - 172) * 0.008, x: 10, y: -8 }} deskColor={ink}>
      <Slot name="clip_03_bridge_pink_breath" at={172.0}>
        <Still id="03" pink={[2 + breath * 2, 1]} breath={breath} chest={0.66} />
      </Slot>
      <FeatherFall t={t} from={172.4} n={9} speed={74} turn={0.35} seed={3} size={0.72} />
      <Fill bg={ink} opacity={1 - prog(t, 172.05, 173.1)} />
      <Quiet t={t} at={172.3} out={181.2} x={660} y={-90}>{'もしも神様が\nいるのなら'}</Quiet>
      <Quiet t={t} at={176.3} out={181.2} x={-660} y={90}>{'ひとつだけ聞いても\nいいですか？'}</Quiet>
    </PrintStage>
  );
};

/** 愛する横顔と、憎む正面が、同じ紙に重ね刷りされる */
const Double: React.FC<CutProps> = ({ t }) => {
  const s = stepped(t, 181.4, 15);
  const hate = easeInOut(prog(t, 183.7, 185.0));
  const k = prog(t, 181.3, 186.6);
  const layer = (x: number, o: number, node: React.ReactNode) => (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: o, mixBlendMode: 'lighten' }}>
      <div style={{ transform: `translateX(${x}px) scale(1.04)` }}><div style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080, maskImage: 'linear-gradient(90deg, transparent 14%, #000 30%, #000 70%, transparent 86%)', WebkitMaskImage: 'linear-gradient(90deg, transparent 14%, #000 30%, #000 70%, transparent 86%)' }}><div style={{ position: 'absolute', left: 960, top: 540 }}>{node}</div></div></div>
    </div>
  );
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + k * 0.03 }} deskColor={ink}>
      <Fill bg="#161314" />
      <div style={{ position: 'absolute', left: 0, top: 0, isolation: 'isolate' }}>
        {layer(lerp(-150, -250, k), 1, <Still id="03" breath={0.5 + 0.5 * Math.sin(s * 1.5)} chest={0.66} />)}
        {layer(lerp(330, 250, k), 0.12 + hate * 0.88, <Still id="04" pinkOpacity={0} />)}
      </div>
      <FeatherFall t={t} from={180.6} n={8} speed={80} turn={0.4} seed={12} size={0.72} />
      <Quiet t={t} at={181.63} x={-800} y={-60}>誰かを愛するこの私も</Quiet>
      <Quiet t={t} at={184.15} x={800} y={60}>誰かを憎むこの私も</Quiet>
    </PrintStage>
  );
};

/** 白い顔から、ピンクの涙がひとすじ */
const Tear: React.FC<CutProps> = ({ t }) => {
  // 目の縁にたまる → 一度止まって → 頬を落ちる
  const y = lerp(248, 272, easeInOut(prog(t, 186.9, 187.9))) + lerp(0, 60, easeInOut(prog(t, 188.1, 189.0))) + lerp(0, 96, easeIn(prog(t, 189.3, 190.5)));
  const pct = (y / 756) * 100;
  const s = stepped(t, 186.67, 15);
  const breath = 0.5 - 0.5 * Math.cos(((s - 186.7) / 4.2) * Math.PI * 2);
  const [gx, gy] = at02(554 + (y > 340 ? 0 : 3), y - 5);
  return (
    <PrintStage t={t} cam={{ zoom: 1.04 + easeInOut(prog(t, 186.6, 192.2)) * 0.13, x: -40 * prog(t, 186.6, 192.2), y: -30 * prog(t, 186.6, 192.2) }} deskColor={ink}>
      <Slot name="clip_04_bridge_white_tear" at={186.55}>
        <Still id="04" breath={breath * 0.7} chest={0.74} ghost={[1.5, 0]} pinkMask={`linear-gradient(180deg, #000 ${pct - 0.8}%, transparent ${pct}%)`}>
          {/* 滴の光沢 */}
          <div style={{ position: 'absolute', left: gx - 6, top: gy - 9, width: 12, height: 18, borderRadius: '50% 50% 50% 50% / 62% 62% 38% 38%', background: PALETTE.pink, opacity: prog(t, 187.3, 187.8) }} />
          <div style={{ position: 'absolute', left: gx - 3, top: gy - 4, width: 4, height: 6, borderRadius: 3, background: '#fff0f6', opacity: prog(t, 187.3, 187.8) }} />
        </Still>
      </Slot>
      <FeatherFall t={t} from={185.8} n={7} speed={70} turn={0.4} seed={21} size={0.7} />
      <Quiet t={t} at={186.67} out={192.1} x={650} y={-70}>{'こんなに綺麗な\n間違いを'}</Quiet>
      <Quiet t={t} at={189.2} out={192.1} x={-680} y={10} size={70}>{'どうして消さなきゃ\nいけないの？'}</Quiet>
    </PrintStage>
  );
};

/** 頭から外れた光輪が、硬貨のように紙の上を転がって、回って、伏せる */
const HaloCoin: React.FC<CutProps> = ({ t }) => {
  const FX = 380;
  const fall = prog(t, 192.7, 193.5); // 頭 → 床
  const roll = easeInOut(prog(t, 193.4, 195.2)); // 床を左へ
  const spin = prog(t, 195.0, 197.1); // その場で回って伏せる
  const headY = -430, floor = 400;
  let x = FX - 14, y = headY, rx = 78, ry = 20, rot = -12;
  const R = 104;
  if (fall > 0) {
    y = lerp(headY, floor - R, easeIn(fall)); x = lerp(FX - 14, FX - 220, fall);
    rx = lerp(78, R, fall); ry = lerp(20, R * 0.72, fall); rot = lerp(-12, -120, fall);
  }
  if (roll > 0) {
    x = lerp(FX - 220, -470, roll);
    y = floor - R - Math.abs(Math.sin(prog(t, 193.5, 194.3) * Math.PI * 2)) * 60 * (1 - prog(t, 193.5, 194.3));
    rx = R; ry = R * lerp(0.72, 0.9, roll); rot = -120 - roll * 360;
  }
  if (spin > 0) {
    const down = easeIn(spin);
    const a = spin * spin * 34; // 倒れるほど速く回る
    ry = lerp(R * (0.2 + 0.7 * Math.abs(Math.cos(a * 0.9 + 0.4))), R * 0.3, down);
    rot = Math.sin(a) * 16 * (1 - down);
    y = floor - lerp(R, 6, down);
  }
  const light = 0.7 + level(t, 'all') * 0.3;
  return (
    <PrintStage t={t} cam={{ zoom: 1.03 + (t - 192.1) * 0.006 }} deskColor={ink}>
      <PrintFrame open={1}>
        <div style={{ transform: `translateX(${FX}px)` }}><AngelPuppet full wings={-0.25 + Math.sin(t * 1.2) * 0.04} pink={{ x: 0 }} parts={{ halo: { hide: true }, whiteFace: { rot: -3 * easeInOut(prog(t, 193.0, 194.6)) } }} eyes={1} /></div>
        <div style={{ position: 'absolute', left: -1100, top: 250, width: 2200, height: 400, background: 'linear-gradient(180deg, transparent, rgba(20,17,19,.86) 40%)' }} />
        {/* 床の影 */}
        <div style={{ position: 'absolute', left: x - 120, top: floor + 2, width: 240, height: 26, borderRadius: '50%', background: '#000', opacity: 0.6 * prog(t, 193.1, 193.5), filter: 'blur(8px)' }} />
        <svg style={{ position: 'absolute', left: x, top: y, width: 1, height: 1, overflow: 'visible' }}>
          <g transform={`rotate(${rot})`} opacity={light}><ellipse rx={rx} ry={Math.max(8, ry)} fill="none" stroke={ink} strokeWidth={20} opacity={0.6} /><ellipse rx={rx} ry={Math.max(8, ry)} fill="none" stroke={paper} strokeWidth={10} /></g>
        </svg>
      </PrintFrame>
      <Quiet t={t} at={192.23} out={197.3} x={-500} y={-200} size={104} hand>{'Maybe heaven\nhas no room for me'}</Quiet>
      <Quiet t={t} at={194.88} out={197.3} x={-500} y={50} size={88} hand>{"Maybe that's exactly\nhow it should be"}</Quiet>
    </PrintStage>
  );
};

/** 翼を、自分で外す */
const LetGo: React.FC<CutProps> = ({ t }) => {
  const [a, b] = [beat(220.4), beat(221.4)];
  const off = (at: number, s: number) => {
    const d = Math.max(0, stepped(t, at, 24) - at);
    return { x: s * d * 180, y: 900 * d * d, rot: s * d * 34 };
  };
  const free = easeOut(prog(t, b, b + 0.8));
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + free * 0.04, y: -free * 24 }} deskColor={ink}>
      <PrintFrame open={1}>
        <div style={{ position: 'absolute', left: -960, top: -700, width: 1920, height: 1400, background: `radial-gradient(ellipse 40% 55% at 50% 38%, rgba(233,228,218,${0.1 + free * 0.24}), transparent)` }} />
        <AngelPuppet full pink={{ x: free * 26 }} parts={{ halo: { hide: true }, wingL: off(a, -1), wingR: off(b, 1), whiteFace: { rot: -2 - free * 2, y: -free * 10 } }} eyes={1} />
        <FeatherFall t={t} from={a - 0.6} n={46} speed={330} turn={0.55} seed={33} size={1.05} />
      </PrintFrame>
      <Quiet t={t} at={197.41} x={-30} y={140} size={92} hand>{"I don't need a pair of"}</Quiet>
      <Quiet t={t} at={198.95} x={0} y={290} size={170} hand>perfect wings</Quiet>
    </PrintStage>
  );
};

/** 床一面の黒い羽根。裏は全部ピンクだった */
const Everything: React.FC<CutProps> = ({ t }) => {
  const wave = easeInOut(prog(t, 200.5, 203.0)) * 1.25;
  const roll = prog(t, 202.47, 203.74);
  const p = punch(t, Array.from({ length: 9 }, (_, i) => 202.47 + i * 0.158), 0.06);
  return (
    <PrintStage t={t} cam={{ zoom: 1.06 + (t - 199.9) * 0.012 + roll * 0.05 }} deskColor={paper} grain={0.42}>
      <Fill bg="#d4cec1" />
      <FeatherFloor n={300} wave={wave} t={t} shake={roll * (6 + p * 16)} settle={clamp(0.72 + (t - 199.9) * 0.6)} />
      <div style={{ position: 'absolute', left: -900, top: -330, width: 1800, height: 660, background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(20,17,19,.86) 40%, transparent)' }} />
      <Quiet t={t} at={199.94} x={0} y={-86} size={150} hand>I just wanna</Quiet>
      <Quiet t={t} at={200.9} x={0} y={78} size={230} hand>feel everything</Quiet>
    </PrintStage>
  );
};

export const BRIDGE_CUTS: Cut[] = [
  { from: 172.0, name: 'ピンクの呼吸', view: Breath },
  { from: 181.3, name: '愛と憎の重ね刷り', view: Double },
  { from: 186.6, name: 'ピンクの涙', view: Tear },
  { from: 192.12, name: '転がる光輪', view: HaloCoin },
  { from: 197.33, name: '翼を手放す', view: LetGo },
  { from: 199.88, name: '羽根の裏のピンク', view: Everything },
];

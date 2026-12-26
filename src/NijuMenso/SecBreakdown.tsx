import React from 'react';
import { AbsoluteFill } from 'remotion';
import { AngelPuppet } from './AngelPuppet';
import { Print } from './LyricPrint';
import { clamp, easeIn, easeOut, InkMap, jitter, overshoot, PALETTE, PrintFrame, PrintStage, prog, rand, stepped } from './PrintStage';
import { FluidStroke, Pencil } from './ProofreadMarks';
import { Bust, StampMark, StampTool } from './Props';
import { BURST, FACE, hideAll } from './Proto';
import { at02, Face02, Slot, Still } from './Stills';
import { beat, level, punch, V } from './timeline';
import type { Cut, CutProps } from './types';

// Breakdown（2:28.7〜2:52.0）。カメラは完全に固定し、重さは「落ちてくるもの」と「残る跡」で出す。
// 寄りはカメラ移動ではなくカットで切り替える。

const { ink, paper, pink, ash } = PALETTE;
const Fill: React.FC<{ bg: string; opacity?: number }> = ({ bg, opacity }) => <div style={{ position: 'absolute', left: -1500, top: -900, width: 3000, height: 1800, background: bg, opacity }} />;
const FIX = { zoom: 1 };

// ---------------------------------------------------------------- 検品プレス
const PressPlate: React.FC<{ y: number }> = ({ y }) => (
  <div style={{ position: 'absolute', left: -960, top: y - 1200, width: 1920, height: 1200 }}>
    <div style={{ position: 'absolute', left: -20, top: 0, width: 1960, height: 1200, background: 'linear-gradient(180deg, #2a282a, #3a383a 70%, #4a4848 92%, #1a181a 92.2%)', boxShadow: '0 60px 90px rgba(0,0,0,.85)' }} />
    <div style={{ position: 'absolute', left: 60, top: 560, width: 1800, height: 470, border: `8px solid ${ash}`, boxSizing: 'border-box' }} />
    {Array.from({ length: 14 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 40 + (i % 7) * 296, top: i < 7 ? 480 : 1052, width: 46, height: 46, borderRadius: 23, background: `radial-gradient(circle at 35% 30%, ${ash}, #2a282a 70%)`, border: `3px solid ${ink}` }} />)}
    <div style={{ position: 'absolute', left: 960, top: 790 }}>
      <Print t={9} at={0} x={0} y={-10} size={270} color="#8d8a82" stamp={0} tracking={0.14}>INSPECT</Print>
    </div>
    {/* 押しつぶした面に残ったピンク */}
    {Array.from({ length: 13 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 620 + i * 52 + rand(i) * 20, top: 1196, width: 10 + rand(i + 3) * 26, height: 20 + rand(i + 6) * 90, background: pink, borderRadius: '0 0 20px 20px' }} />)}
  </div>
);

const Press: React.FC<CutProps> = ({ t }) => {
  // 落ちた瞬間が最初のコマ。歯車1つ分ずつ、拍で上がっていく
  const steps = [beat(144), beat(145), beat(146), beat(147), beat(148)];
  let y = 400;
  steps.forEach((s, i) => { y -= [90, 150, 200, 290, 420][i] * overshoot(prog(t, s - 0.02, s + 0.2), 0.8); });
  const slam = punch(t, [148.78], 0.1);
  const flat = clamp(1 - prog(t, 148.7, 151.9));
  return (
    <PrintStage t={t} cam={FIX} deskColor={ink}>
      <Fill bg="#2c2b2b" />
      <div style={{ transformOrigin: '0 540px', transform: `scale(${1 + flat * 0.12}, ${1 - flat * 0.22})` }}>
        <AngelPuppet full wings={-0.9 + (1 - flat) * 0.6} pink={{ hide: true }} parts={{ halo: { rot: 8 } }} />
      </div>
      <InkMap map="ink_drop" box={[-1100, 180, 2200, 640]} amount={0.16 + 0.12 * easeOut(prog(t, 148.76, 149.3))} />
      <PressPlate y={y + slam * 26} />
      {/* 風圧で飛ぶ紙くず */}
      {t < 149.9 && Array.from({ length: 34 }, (_, i) => {
        const a = t - 148.76, s = i % 2 ? 1 : -1, v = 500 + rand(i) * 1500;
        return <div key={i} style={{ position: 'absolute', left: s * (200 + v * a * (1 - a * 0.4)), top: 400 - rand(i + 4) * 420 * Math.sin(Math.min(3.1, a * 3)) + a * 60, width: 10 + rand(i + 8) * 40, height: 6 + rand(i + 9) * 16, background: i % 5 ? paper : pink, transform: `rotate(${rand(i) * 360 + a * 600}deg)`, opacity: a < 1.1 ? 1 : 0 }} />;
      })}
      {slam > 0.35 && <Fill bg={paper} opacity={(slam - 0.35) * 0.9} />}
    </PrintStage>
  );
};

// ---------------------------------------------------------------- 押印。跡は Breakdown の最後まで消えない
type Mark = [string, number, number, number, number];
const MARKS: Mark[] = [['不良品', -600, -290, -12, 176], ['規格外', 590, -300, 9, 176], ['想定外', -630, 20, 6, 170], ['論外', 640, 40, -11, 208], ['例外', -560, 340, -7, 214], ['例外', 560, 350, 10, 236]];
const Marks: React.FC<{ t: number; opacity?: number; color?: string }> = ({ t, opacity = 1, color }) => (
  <div style={{ opacity }}>{MARKS.map(([text, x, y, rot, size], i) => <StampMark key={i} t={t} at={V.furyo[i]} x={x} y={y} rot={rot} size={size} text={text} color={color} />)}</div>
);

const Stamps: React.FC<CutProps> = ({ t }) => {
  const p = punch(t, V.furyo, 0.07);
  const n = V.furyo.filter((h) => t >= h - 0.017).length;
  // 押されるたびに、体だけが反対側へよろける（カメラは動かない）
  const side = n ? -Math.sign(MARKS[n - 1][1]) : 0;
  return (
    <PrintStage t={t} cam={FIX}>
      <PrintFrame open={1}>
        <AngelPuppet full wings={-0.35 - p * 0.35} pink={{ hide: true }} whiteK={[side * p * 12, 0]} parts={{ whiteFace: { rot: side * p * 7, y: p * 10 }, halo: { rot: side * p * 20, y: p * 26 }, coat: { rot: side * p * 0.6 } }} />
        <Marks t={t} />
        {MARKS.map(([, x, y, rot, size], i) => <StampTool key={i} t={t} at={V.furyo[i]} x={x} y={y} w={size * (MARKS[i][0].length + 1.3)} h={size * 1.6} rot={rot} />)}
      </PrintFrame>
    </PrintStage>
  );
};

/** 修正液の帯で伏せた語が、下からピンクで染み返す */
const SoWhat: React.FC<CutProps> = ({ t }) => {
  const f = V.fucking;
  const p = punch(t, [V.so, f, V.what], 0.08);
  const soak = easeOut(prog(t, f + 0.12, 157.25));
  return (
    <PrintStage t={t} cam={FIX} deskColor={ink}>
      <Fill bg="#161415" />
      <Marks t={t} opacity={0.2} />
      <Print t={t} at={V.so} x={-560} y={-316} size={330} stamp={0.14}>SO</Print>
      <Print t={t} at={f} out={f + 0.1} x={0} y={0} size={330} tracking={0.03}>F<span style={{ color: pink }}>*****</span>G</Print>
      {t >= f - 0.017 && (
        <>
          <FluidStroke map="fluid_b" amount={easeOut(prog(t, f - 0.03, f + 0.16))} box={[-900, -190, 1800, 380]} />
          <FluidStroke map="fluid_a" amount={easeOut(prog(t, f, f + 0.2))} box={[-900, -190, 1800, 380]} flip />
          {[-560, -190, 190, 560].map((x, i) => <InkMap key={x} map="ink_drop" box={[x - 330, -260, 660, 520]} amount={soak * (0.2 + (i % 2) * 0.05)} flip={i % 2 === 1} />)}
          <Print t={t} at={f + 0.1} x={0} y={0} size={330} color={ink} stamp={0} tracking={0.03} opacity={0.12 + soak * 0.88} wear>FUCKING</Print>
        </>
      )}
      <Print t={t} at={V.what} x={440} y={330} size={330} stamp={0.14} rot={p * -1}>WHAT?</Print>
    </PrintStage>
  );
};

/** 表裏・善悪・純白・漆黒・聖人・悪党：1拍ごとに地と文字が入れ替わる */
const Pairs: React.FC<CutProps> = ({ t }) => {
  const n = Math.max(0, V.pairs.filter((h) => t >= h - 0.017).length - 1);
  const at = V.pairs[n];
  const p = punch(t, [...V.pairs], 0.07);
  const big = (text: string, x: number, color: string, size = 560, ghosts: [number, number, string][] = []) => <Print t={t} at={at} x={x} y={-14} size={size} kind="mincho" color={color} stamp={0.09} tracking={0} ghosts={ghosts}>{text}</Print>;
  const face = (x: number, rot = 0, s = 1.9) => <div style={{ transform: `translate(${x - FACE[0] * s}px, ${-FACE[1] * s - 20}px) scale(${s})` }}><AngelPuppet pink={{ hide: true }} parts={{ ...hideAll, whiteFace: { rot } }} /></div>;
  const prof = (x: number, s = 1.9) => <div style={{ transform: `translate(${x - 50 * s}px, ${250 * s}px) scale(${s})` }}><AngelPuppet parts={{ ...hideAll, pinkBody: { hide: true } }} pinkK={[p * 10, 0]} /></div>;
  let view: React.ReactNode;
  if (n <= 1) {
    const [a, b] = n ? ['善', '悪'] : ['表', '裏'];
    const [l, r] = n ? [ink, paper] : [paper, ink];
    view = (
      <>
        <div style={{ position: 'absolute', left: -960, top: -540, width: 960, height: 1080, background: l }} />
        <div style={{ position: 'absolute', left: 0, top: -540, width: 960, height: 1080, background: r }} />
        {big(a, -480, r, 700)}
        <div style={{ position: 'absolute', left: 480, top: -14, transform: n ? undefined : 'scaleX(-1)' }}><Print t={t} at={at} x={0} y={0} size={700} kind="mincho" color={l} stamp={0.09} tracking={0}>{b}</Print></div>
      </>
    );
  } else if (n === 2) view = <><Fill bg={paper} /><Marks t={t} opacity={0.14} color={ink} />{face(0, 0, 3.2)}{big('純', -620, ink)}{big('白', 620, ink)}</>;
  else if (n === 3) view = <><Fill bg={ink} /><div style={{ transform: 'translateY(60px)' }}><AngelPuppet full wings={0.5} pink={{ hide: true }} parts={{ whiteFace: { hide: true }, whiteNeck: { hide: true }, halo: { hide: true } }} /></div>{big('漆', -500, paper, 600)}{big('黒', 500, paper, 600)}</>;
  else if (n === 4) view = <><Fill bg="#5c5c57" /><Bust x={0} y={230} h={1050} /><svg style={{ position: 'absolute', left: 0, top: -400, width: 1, height: 1, overflow: 'visible' }}><ellipse rx={280} ry={74} fill="none" stroke={paper} strokeWidth={26} transform="rotate(-10)" /></svg>{big('聖', -640, paper, 520)}{big('人', 640, paper, 520)}</>;
  else view = <><Fill bg={pink} />{prof(0, 3)}{big('悪', -620, ink, 540)}{big('党', 660, ink, 540)}</>;
  return <PrintStage t={t} cam={FIX} deskColor={ink}>{view}</PrintStage>;
};

// ---------------------------------------------------------------- 二つの顔が、初めて同時にこちらを見る
/** 顔を囲む検品の枠 */
const Bracket: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; color: string }> = ({ t, at, x, y, w, h, color }) => {
  if (t < at - 0.017) return null;
  const k = 1 + 0.35 * Math.exp(-(t - at) / 0.05);
  const L = 60;
  return (
    <svg style={{ position: 'absolute', left: x, top: y, width: 1, height: 1, overflow: 'visible' }}>
      <g transform={`scale(${k})`} fill="none" stroke={color} strokeWidth={10}>{[-1, 1].map((sx) => [-1, 1].map((sy) => <path key={`${sx}${sy}`} d={`M ${(sx * w) / 2} ${(sy * h) / 2 - sy * L} V ${(sy * h) / 2} H ${(sx * w) / 2 - sx * L}`} />))}</g>
    </svg>
  );
};

const TwoFaced: React.FC<CutProps> = ({ t }) => {
  const hits = [V.twoFaced, V.damn, V.right, V.real, V.fake];
  const p = punch(t, hits, 0.09);
  if (t >= 161.62 && t < 161.71) return <AbsoluteFill style={{ background: '#000' }} />; // 2:41.64〜の実測の無音
  const settle = Math.exp(-(t - V.twoFaced) / 0.16);
  const s = stepped(t, V.twoFaced);
  const [wx, wy] = at02(620, 255), [px, py] = at02(774, 262);
  const text: [string, number, number, string][] = [['TWO-FACED?', V.twoFaced, 230, paper], ['DAMN', V.damn, 280, paper], ['RIGHT.', V.right, 300, pink]];
  return (
    <PrintStage t={t} cam={FIX} deskColor={ink}>
      <Slot name="clip_02_two_faces_front" at={V.twoFaced}>
        <div style={{ transform: 'scale(1.04)' }}><Still id="02" pink={[settle * 90 + p * 16, -settle * 20]} ghost={[Math.sin(s * 3) * 2 + 5, 3]} breath={0.5 + 0.5 * Math.sin(s * 2.4)} chest={0.55} /></div>
      </Slot>
      <Marks t={t} opacity={0.2} />
      {text.map(([w, at, size, c], i) => <Print key={w} t={t} at={at} out={text[i + 1]?.[1] ?? V.real} x={0} y={392} size={size} color={c} stamp={0.12} ghosts={[[9, 9, ink], [-3, -3, ink]]}>{w}</Print>)}
      {t >= V.real - 0.017 && (
        <>
          <Print t={t} at={V.real} x={0} y={290} size={110} stamp={0.05} ghosts={[[6, 6, ink], [-2, -2, ink]]}>{"WHICH ONE'S"}</Print>
          <Print t={t} at={V.real} out={V.fake} x={0} y={440} size={210} stamp={0.1} ghosts={[[8, 8, ink]]}>REAL?</Print>
          <Print t={t} at={V.fake} x={0} y={440} size={210} color={pink} stamp={0.1} ghosts={[[8, 8, ink]]}>FAKE?</Print>
          {t < V.fake - 0.017 ? <Bracket t={t} at={V.real} x={wx * 1.04} y={wy * 1.04} w={310} h={380} color={paper} /> : <Bracket t={t} at={V.fake} x={px * 1.04} y={py * 1.04} w={290} h={400} color={pink} />}
        </>
      )}
    </PrintStage>
  );
};

/** 02 への寄り（カットで切る。動かない）。白い顔の瞳を刷れる */
const Crop: React.FC<{ t: number; c: [number, number]; z: number; iris?: number; children?: React.ReactNode; rot?: number; dim?: number; pinkShift?: number }> = ({ t, c, z, iris = 0, children, rot = 0, dim = 0, pinkShift = 0 }) => {
  const [x, y] = at02(...c);
  const [ix, iy] = at02(634, 284);
  return (
    <PrintStage t={t} cam={{ zoom: 1, rot }} deskColor={ink}>
      <div style={{ transform: `scale(${z}) translate(${-x}px, ${-y}px)` }}>
        <Still id="02" pink={[3 + pinkShift, 1]}>
          {iris > 0 && <div style={{ transformOrigin: `${ix}px ${iy}px`, transform: `scale(${iris})` }}><Face02 file="iris02" /></div>}
        </Still>
      </div>
      <div style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080, background: 'radial-gradient(circle at 50% 50%, rgba(20,17,19,.5) 18%, transparent 44%)', backgroundSize: '9px 9px', mixBlendMode: 'multiply', opacity: 0.35 }} />
      {dim > 0 && <Fill bg={ink} opacity={dim} />}
      {children}
    </PrintStage>
  );
};
const Strip: React.FC<{ y?: number; h?: number }> = ({ y = 420, h = 240 }) => <div style={{ position: 'absolute', left: -1000, top: y - h / 2, width: 2000, height: h, background: ink }} />;

const BothMine: React.FC<CutProps> = ({ t }) => {
  const on = t >= V.mine - 0.017;
  const p = punch(t, [V.both, V.mine, V.mistake], 0.09);
  return (
    <Crop t={t} c={[690, 292]} z={2.75} iris={on ? 1 + 0.5 * Math.exp(-(t - V.mine) / 0.05) : 0} pinkShift={p * 6}>
      <Strip />
      <Print t={t} at={V.both} out={V.mistake} x={0} y={424} size={196} stamp={0.06}>{on ? <>BOTH ARE <span style={{ color: pink }}>MINE</span></> : 'BOTH ARE'}</Print>
      <Print t={t} at={V.mistake} x={0} y={424} size={196} stamp={0.06}>{t < 164.25 ? 'MAKE NO' : 'MAKE NO MISTAKE'}</Print>
    </Crop>
  );
};

/** 許可・訂正・救済・完璧のスタンプを、主人公側から押し返す */
const NOS: [string, number, number, number][] = [['PERMISSION', -1, 0, -9], ['CORRECTION', 1, 0, 8], ['SALVATION', 0, -1, 5], ['PERFECTION', 0, -1, -6]];
const Refuse: React.FC<CutProps> = ({ t }) => {
  const n = Math.max(0, V.no.filter((h) => t >= h - 0.017).length - 1);
  const at = V.no[n];
  const [word, dx, dy, rot] = NOS[n];
  const d = t - at;
  const k = overshoot(clamp((d + 0.03) / 0.16), 1.5); // 押し返す勢い
  const away = easeIn(clamp((d - 0.24) / 0.36));
  const W = 1180, H = 380;
  const x = dx * (120 + 170 * k + away * 1500) - dx * 60, y = dy ? -(60 + 160 * k + away * 1000) : -90;
  return (
    <Crop t={t} c={[690, 330]} z={1.35} iris={1} dim={0.45}>
      <div style={{ transform: `translate(${x}px, ${y}px) rotate(${rot * (0.4 + k * 0.6) + away * dx * 50 + (dx ? 0 : away * 30)}deg)` }}>
        <div style={{ position: 'absolute', left: -W / 2, top: -H / 2, width: W, height: H, background: '#262326', border: `8px solid ${ash}`, boxSizing: 'border-box', boxShadow: '34px 50px 60px rgba(0,0,0,.7), inset 0 0 0 16px #1a181a' }} />
        <div style={{ position: 'absolute', left: -W / 2 + 50, top: -H / 2 + 50, width: W - 100, height: H - 100, border: `12px solid ${paper}`, boxSizing: 'border-box' }} />
        <Print t={t} at={0} x={0} y={4} size={232} stamp={0}>{word}</Print>
      </div>
      <div style={{ transform: `translate(${dx * 30 * k}px, ${dy * 20 * k}px)` }}>
        <Print t={t} at={at} x={dx ? -dx * 480 : 0} y={dx ? 262 : 280} size={560} color={pink} stamp={0.3} rot={-rot * 0.7} ghosts={[[12, 12, ink]]}>NO</Print>
      </div>
    </Crop>
  );
};

const ImNot: React.FC<CutProps> = ({ t }) => {
  const n = Math.max(0, V.imNot.filter((h) => t >= h - 0.017).length - 1);
  const at = V.imNot[n];
  const c: [number, number][] = [[618, 268], [630, 118], [778, 306]];
  const z = [4.1, 3.1, 4.1][n] + punch(t, [at], 0.08) * 0.12;
  const [hx, hy] = [30, -130];
  return (
    <Crop t={t} c={c[n]} z={z} iris={1} pinkShift={punch(t, [at], 0.08) * 8}>
      {n === 1 && <Pencil t={t} at={at + 0.12} width={30} color={pink} paths={[{ d: `M ${hx - 420} ${hy + 150} Q ${hx} ${hy - 40}, ${hx + 430} ${hy - 210}`, len: 0.16 }]} />}
      <Strip />
      <Print t={t} at={at} x={0} y={424} size={196} stamp={0.06}>{"I'M NOT "}<span style={{ color: pink }}>{['BROKEN', 'HOLY', 'YOURS'][n]}</span></Print>
    </Crop>
  );
};

/** 彼女のスタンプがカメラに向かって来て、レンズに押される。黒インクで暗転 */
const OwnMe: React.FC<CutProps> = ({ t }) => {
  const [a, b, c, d] = V.own;
  const hit = t >= d - 0.017;
  const lines = ["YOU DON'T", 'OWN ME'];
  if (!hit) {
    const s = [a, b, c].filter((h) => t >= h - 0.017).length;
    const z = [0.3, 0.42, 0.58, 0.58][s] + (s === 3 ? easeIn(prog(t, c + 0.1, d)) * 1.3 : 0);
    const p = punch(t, [a, b, c, 170.15, 170.47], 0.08);
    const [jx, jy] = jitter(t, 3 + s * 2, 6);
    return (
      <Crop t={t} c={[690, 330]} z={1.35} iris={1} dim={0.72}>
        <div style={{ transform: `translate(${jx}px, ${jy}px) scale(${z + p * 0.03}) rotate(${-5 + s * 1.5}deg)` }}>
          {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: 'absolute', left: -1000 + (8 - i) * 9, top: -560 + (8 - i) * 13, width: 2000, height: 1120, background: i === 8 ? pink : i % 2 ? '#a92568' : '#8f1d57', borderRadius: 26 }} />)}
          <div style={{ position: 'absolute', left: -940, top: -500, width: 1880, height: 1000, border: `20px solid ${ink}`, boxSizing: 'border-box' }} />
          <Print t={t} at={a} x={0} y={-214} size={460} color={ink} stamp={0.05}>{t < b - 0.017 ? 'YOU' : lines[0]}</Print>
          <Print t={t} at={c} x={0} y={232} size={460} color={ink} stamp={0.05}>OWN</Print>
        </div>
      </Crop>
    );
  }
  const f = punch(t, [d], 0.1);
  const flood = easeIn(prog(t, 171.0, 171.95));
  const low = level(t, 'low');
  return (
    <PrintStage t={t} cam={FIX} deskColor={pink} grain={0.4}>
      <Fill bg={pink} />
      <div style={{ transform: `scale(${1 + f * 0.1 + low * 0.01})` }}>
        <Print t={t} at={d} x={0} y={-236} size={496} color={ink} stamp={0}>{lines[0]}</Print>
        <Print t={t} at={d} x={0} y={260} size={520} color={ink} stamp={0}>{lines[1]}</Print>
      </div>
      <InkMap map="ink_gutter" box={[-1100, -640, 2200, 1280]} amount={flood * 0.98} color={ink} dot={12} />
      <InkMap map="ink_burst" box={BURST} amount={flood * 0.98} color={ink} dot={12} />
      {t > 171.75 && <Fill bg={ink} opacity={prog(t, 171.75, 172.0)} />}
    </PrintStage>
  );
};

export const BREAKDOWN_CUTS: Cut[] = [
  { from: 148.76, name: '検品プレス', view: Press },
  { from: 152.13, name: '押印', view: Stamps },
  { from: V.so - 0.02, name: 'So what', view: SoWhat },
  { from: V.pairs[0] - 0.02, name: '表裏善悪', view: Pairs },
  { from: V.twoFaced - 0.02, name: 'Two-faced', view: TwoFaced },
  { from: V.both - 0.02, name: 'Both are mine', view: BothMine },
  { from: V.no[0] - 0.02, name: '押し返す', view: Refuse },
  { from: V.imNot[0] - 0.02, name: "I'm not", view: ImNot },
  { from: V.own[0] - 0.02, name: 'レンズへ押印', view: OwnMe },
];

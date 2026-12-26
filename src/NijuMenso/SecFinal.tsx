import React from 'react';
import { Img } from 'remotion';
import { AngelPuppet, PINK_HIDDEN } from './AngelPuppet';
import { Print } from './LyricPrint';
import { asset, clamp, easeIn, easeInOut, easeOut, InkMap, JacketEdge, jitter, lerp, overshoot, PALETTE, PrintFrame, PrintStage, prog, rand, stepped } from './PrintStage';
import { FluidStroke, Pencil, Toru } from './ProofreadMarks';
import { Bust, BustEyes, FeatherFall, Gilded, HandWrite, StampMark, TypeBlock } from './Props';
import { Box, BURST, COAT_X, Desk, FACE } from './Proto';
import { at02, Face02, Slot, Still } from './Stills';
import { beat, level, punch, TO_FINAL, V, W } from './timeline';
import type { Cut, CutProps } from './types';

// Final Chorus（3:23.7〜4:06.0）。枠はもう無い。これまで「直される側」だった記号を、本人が使う。

const { ink, paper, pink, charcoal, ash } = PALETTE;
const D = TO_FINAL;
const Fill: React.FC<{ bg: string; opacity?: number }> = ({ bg, opacity }) => <div style={{ position: 'absolute', left: -1700, top: -1000, width: 3400, height: 2000, background: bg, opacity }} />;
/** 地がピンクの刷り（02 / 05） */
const OnPink: React.FC<{ id: '02' | '05' }> = ({ id }) => <Img src={asset(`stills/${id}_onpink.jpg`)} style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080, maxWidth: 'none' }} />;
const Bar: React.FC<{ y: number; h: number; rot?: number }> = ({ y, h, rot = 0 }) => <div style={{ position: 'absolute', left: -1100, top: y - h / 2, width: 2200, height: h, background: ink, transform: `rotate(${rot}deg)` }} />;

// ---------------------------------------------------------------- 枠が割れる
const CRACK_HITS = [203.74, 204.08, 204.2, 204.38, 204.7];
const Crack: React.FC<CutProps> = ({ t }) => {
  const n = CRACK_HITS.filter((h) => t >= h - 0.017).length;
  const p = punch(t, CRACK_HITS, 0.08);
  const [jx, jy] = jitter(t, n * 2.4, 2);
  const swell = easeIn(prog(t, 203.74, 204.99));
  return (
    <PrintStage t={t} cam={{ zoom: 0.84 + swell * 0.1 + p * 0.02, x: jx, y: jy, rot: (n % 2 ? 1 : -1) * p * 0.8 }} desk={<Desk round="REV.02" pinkOn />}>
      <PrintFrame open={0}>
        <AngelPuppet pink={{ x: PINK_HIDDEN + n * 34 }} pinkK={[p * 14, 0]} eyes={1} parts={{ halo: { hide: true } }} />
      </PrintFrame>
      <JacketEdge />
      <svg style={{ position: 'absolute', left: -540, top: -540, width: 1080, height: 1080, overflow: 'hidden' }} viewBox="-540 -540 1080 1080" fill="none">
        {Array.from({ length: 15 }, (_, i) => {
          if (i >= n * 3) return null;
          const a = (i * 137.5 * Math.PI) / 180; let x = 70, y = -60;
          const pts = [`M ${x} ${y}`];
          for (let k = 0; k < 9; k++) { const b = a + (rand(i * 9 + k) - 0.5) * 1.9, L = 40 + rand(i * 5 + k) * 110; x += Math.cos(b) * L; y += Math.sin(b) * L; pts.push(`L ${x} ${y}`); }
          return <React.Fragment key={i}><path d={pts.join(' ')} stroke={ink} strokeWidth={13} /><path d={pts.join(' ')} stroke={pink} strokeWidth={5 + p * 7} /></React.Fragment>;
        })}
      </svg>
    </PrintStage>
  );
};

/** 4枚の札は、分類のためでなく、自分の舞台装置として並べる */
const SPOT: [number, number, number][] = [[-660, -262, -7], [660, -262, 6], [-650, 262, 5], [650, 262, -6]];
const Smash: React.FC<CutProps> = ({ t }) => {
  const hits = [W.white, W.black, W.right, W.wrong].map((v) => v + D);
  const kick = 206.25;
  const k = easeOut(prog(t, V.smash - 0.02, V.smash + 0.4));
  const f = easeIn(prog(t, kick - 0.02, kick + 0.45));
  const p = punch(t, [...hits, kick, 206.63, 207.05], 0.1);
  const s = stepped(t, V.smash);
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + p * 0.035, rot: p * 0.5 }}>
      <PrintFrame open={1} />
      <AngelPuppet full wings={lerp(-0.2, 0.6, k) + Math.sin(s * 3) * 0.05 + p * 0.15} eyes={1} pink={{ x: 60 + p * 26, rot: 1 + p }} pinkK={[p * 18, -4]} parts={{ halo: { y: -p * 18, rot: p * 8 }, whiteFace: { rot: -2 } }} behind={<InkMap map="ink_burst" box={BURST} amount={0.13 + k * 0.1 + f * 0.05} />} />
      {/* 割れたジャケットの枠が四方へ飛ぶ */}
      {k < 1 && [0, 1, 2, 3].map((i) => {
        const [sx, sy] = [i % 2 ? 1 : -1, i > 1 ? 1 : -1];
        return <div key={i} style={{ position: 'absolute', left: sx < 0 ? -540 : 0, top: sy < 0 ? -540 : 0, width: 540, height: 540, boxSizing: 'border-box', [sx < 0 ? 'borderLeft' : 'borderRight']: `34px solid ${ash}`, [sy < 0 ? 'borderTop' : 'borderBottom']: `34px solid ${ash}`, transform: `translate(${sx * k * 760}px, ${sy * k * 460}px) rotate(${sx * sy * k * 50}deg)` } as React.CSSProperties} />;
      })}
      {f < 1 && hits.map((h, i) => {
        if (t < h - 0.017) return null;
        const [x, y, r] = SPOT[i];
        const z = 0.98 + 0.35 * Math.exp(-(t - h) / 0.05);
        return <div key={i} style={{ position: 'absolute', left: x, top: y, transform: `translate(${Math.sign(x) * f * 900}px, ${Math.sign(y) * f * 500}px) rotate(${r + Math.sign(x) * f * 70}deg) scale(${z})` }}><CenterBox i={i} t={t} at={h} /></div>;
      })}
      <Print t={t} at={kick} x={0} y={300} size={210} stamp={0.12} ghosts={[[-9, 7, pink], [8, 8, ink]]}>NEVER CARED</Print>
      <Print t={t} at={206.86} x={0} y={456} size={128} stamp={0.06} ghosts={[[7, 7, ink]]}>WHERE I BELONG</Print>
    </PrintStage>
  );
};
/** Box は自分の持ち場の座標に描かれるので、中央へ戻して使う */
const CenterBox: React.FC<{ i: number; t: number; at: number }> = ({ i, t, at }) => {
  const c = 243;
  return <div style={{ position: 'absolute', left: i % 2 ? -c : c, top: i > 1 ? -c : c }}><Box i={i} at={at} t={t} label={['WHITE', 'BLACK', 'RIGHT', 'WRONG'][i]} kind={i as 0 | 1 | 2 | 3} /></div>;
};

/** Saint / sin / fake / real：全部の札を、同じ1人が次々に着る */
const Wear: React.FC<CutProps> = ({ t }) => {
  const hits = [W.saint, W.sin, W.fake, W.real].map((v) => v + D);
  const n = Math.max(0, hits.filter((h) => t >= h - 0.017).length - 1);
  const p = punch(t, hits, 0.08);
  const [bg, fg] = [[paper, ink], [ink, pink], [ash, paper], [pink, ink]][n];
  const word = ['SAINT', 'SIN', 'FAKE', 'REAL'][n];
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + p * 0.05, rot: p * (n % 2 ? 1 : -1) }} deskColor={bg}>
      <Fill bg={bg} />
      <Print t={t} at={hits[n]} x={0} y={-10} size={n === 1 ? 1000 : 860} color={fg} stamp={0.08} tracking={0.01}>{word}</Print>
      <div style={{ transform: 'translateY(30px)' }}>
        <AngelPuppet full wings={0.2 + n * 0.2} eyes={n >= 1 ? 1 : 0} pink={n === 0 ? { hide: true } : { x: [0, 40, PINK_HIDDEN + 40, 120][n], rot: n }} pinkK={[p * 16, 0]} parts={{ wingL: { opacity: 0.96 }, whiteFace: { rot: [0, -6, 5, -3][n] }, halo: { rot: [0, 24, -14, 8][n], y: [0, 18, 6, -14][n] } }} />
      </div>
      <Print t={t} at={hits[n]} x={0} y={424} size={230} color={paper} stamp={0.08} ghosts={[[-8, 7, pink], [8, 8, ink]]}>{word}</Print>
    </PrintStage>
  );
};

/** 白い「トル」の上に、本人の字で STET（そのまま残せ） */
const Stet: React.FC<CutProps> = ({ t }) => {
  const s0 = V.stet;
  const p = punch(t, [s0, 209.1, 209.41, 209.73], 0.1);
  const z = 1.75;
  const [fx, fy] = FACE;
  const pos = (x: number, y: number): [number, number] => [(x - fx) * z + 430, (y - fy) * z - 110];
  const dots = Array.from({ length: 13 }, (_, i) => ({ d: `M ${-860 + i * 64} 60 l 5 3`, len: 0.022 }));
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + (t - s0) * 0.02 + p * 0.015 }}>
      <PrintFrame open={1} />
      <div style={{ transform: `translate(${430 - fx * z}px, ${-110 - fy * z}px) scale(${z})` }}><AngelPuppet full wings={0.1} eyes={1} pink={{ x: 56 + p * 12 }} pinkK={[8, -3]} parts={{ whiteFace: { rot: -3 } }} /></div>
      <Toru t={99} at={0} target={pos(fx + 20, fy)} r={[250, 270]} label={[-470, -290]} size={250} />
      <HandWrite t={t} at={s0 + 0.06} dur={0.3} x={-450} y={-130} w={900} size={430} kind="hand" rot={-7}>STET</HandWrite>
      <div style={{ transform: 'rotate(-7deg) translateY(36px)' }}><Pencil t={t} at={s0 + 0.4} width={22} color={pink} halo={false} paths={dots} /></div>
      <HandWrite t={t} at={209.36} dur={0.3} x={-430} y={210} w={960} size={146} rot={-4}>そのまま残せ</HandWrite>
      <Bar y={440} h={176} />
      <Print t={t} at={s0} x={0} y={444} size={138} stamp={0.05}>{t < 209.38 ? 'ONLY I DECIDE' : 'ONLY I DECIDE WHAT I FEEL'}</Print>
    </PrintStage>
  );
};

/** 印刷機のローラーを、自分で押す */
const Roller: React.FC<CutProps> = ({ t }) => {
  const go = 211.31;
  const x = lerp(-1300, -330, easeOut(prog(t, 210.12, 210.6))) + easeIn(prog(t, go - 0.06, go + 0.3)) * 1900;
  const p = punch(t, [210.18, go, 211.5], 0.12);
  const s = stepped(t, 210.1, 15);
  const R = 190;
  return (
    <PrintStage t={t} cam={{ zoom: 1.03 + p * 0.03, rot: -p * 0.5 }}>
      <PrintFrame open={1} />
      <div style={{ transform: 'rotate(7deg)' }}>
        <div style={{ position: 'absolute', left: -2300, top: -1000, width: 2300 + x, height: 2000, background: pink }} />
        {Array.from({ length: 26 }, (_, i) => <div key={i} style={{ position: 'absolute', left: x - 300 - rand(i) * 900, top: -900 + i * 70, width: 200 + rand(i + 4) * 500, height: 5 + rand(i + 8) * 12, background: charcoal, opacity: 0.5 }} />)}
        <div style={{ position: 'absolute', left: x - R, top: -1000, width: R * 2, height: 2000, background: 'linear-gradient(90deg, #7d1448, #ff4fa0 26%, #ff9cc9 40%, #ff4fa0 56%, #8f1d57 90%)', boxShadow: '60px 10px 60px rgba(0,0,0,.6)' }}>
          {Array.from({ length: 5 }, (_, i) => { const a = ((x / R + i * 1.2566) % 6.283 + 6.283) % 6.283; return a < Math.PI && <div key={i} style={{ position: 'absolute', left: R - Math.cos(a) * R, top: 0, width: 5, height: 2000, background: 'rgba(20,17,19,.35)' }} />; })}
        </div>
      </div>
      <AngelPuppet full wings={0.3 + p * 0.3 + Math.sin(s * 3) * 0.05} eyes={1} pink={{ x: 50 + p * 22 }} pinkK={[p * 16, -4]} parts={{ halo: { y: -p * 16 }, whiteFace: { rot: 3 } }} />
      <Print t={t} at={210.18} out={211.19} x={0} y={380} size={250} ghosts={[[9, 9, ink]]}>{t < 210.5 ? "I'M" : "I'M THE COLOR"}</Print>
      <Print t={t} at={211.19} x={0} y={390} size={230} ghosts={[[9, 9, ink]]}>{t < 211.5 ? "YOU CAN'T" : "YOU CAN'T DEFINE"}</Print>
    </PrintStage>
  );
};

/** 16面付け。打つたびに版のズレが大きくなり、全部ちがう刷りになる */
const Sheets: React.FC<CutProps> = ({ t }) => {
  const m = W.misprint + D; // 212.57
  const hits = [m, 212.9, 213.71, 214.18];
  const n = hits.filter((h) => t >= h - 0.017).length;
  const p = punch(t, hits, 0.1);
  const one = t < m - 0.017;
  const S = 0.25;
  return (
    <PrintStage t={t} cam={one ? { zoom: 3.9 - (t - 211.9) * 0.3, x: 240, y: -135 } : { zoom: 1.02 + p * 0.03, rot: p * 0.6 }} deskColor={paper}>
      <Fill bg={paper} />
      {Array.from({ length: 16 }, (_, i) => {
        const x = ((i % 4) - 1.5) * 480, y = (Math.floor(i / 4) - 1.5) * 270;
        const r = (k: number) => rand(i * 3.7 + k) - 0.5;
        const q = one ? 0 : n;
        return (
          <div key={i} style={{ position: 'absolute', left: x - 232, top: y - 127, width: 464, height: 254, overflow: 'hidden', background: ink }}>
            <div style={{ position: 'absolute', left: 232, top: 127, transform: `scale(${S}) rotate(${r(1) * q * 3}deg)` }}><Still id="02" pink={[r(2) * q * 190 + p * 40, r(3) * q * 90]} ghost={q > 1 ? [r(4) * q * 260, r(5) * q * 80] : undefined} /></div>
          </div>
        );
      })}
      {!one && <><Bar y={0} h={300} rot={-2} /><Print t={t} at={m} out={213.1} x={0} y={4} size={290} color={pink} rot={-2} stamp={0.1} ghosts={[[-12, 9, paper]]}>MISPRINT</Print><Print t={t} at={213.1} x={0} y={4} size={212} rot={-2} stamp={0.05} ghosts={[[-9, 7, pink]]}>{t < 213.7 ? 'IN YOUR' : 'IN YOUR GRAND DESIGN'}</Print></>}
      {one && <div style={{ position: 'absolute', left: 240, top: -135, transform: 'scale(.256)' }}><Print t={t} at={211.95} x={0} y={400} size={170} stamp={0.03} ghosts={[[8, 8, ink]]}>A LITTLE</Print></div>}
    </PrintStage>
  );
};

/** 名画の額から、傷のほうが出てくる */
const Flaw: React.FC<CutProps> = ({ t }) => {
  const f = W.theFlaw + D, m = W.masterpiece + D; // 215.12 / 215.73
  const p = punch(t, [214.53, f, m, 216.4], 0.12);
  const k = overshoot(clamp((stepped(t, f, 15) - f + 0.067) / 0.36), 1.3);
  const out = t >= f - 0.017 ? k : 0;
  const s = stepped(t, 214.4);
  return (
    <PrintStage t={t} cam={{ zoom: 1 + p * 0.03 + (t - 214.4) * 0.012, rot: p * 0.5 }} deskColor="#201f20">
      <Gilded w={1240} h={760}><Fill bg="#565651" /><InkMap map="ink_burst" box={BURST} amount={out * 0.2} />{out === 0 && <div style={{ transform: 'translateY(-70px) scale(.84)' }}><AngelPuppet full wings={-0.1} eyes={1} pink={{ x: -90 }} /></div>}</Gilded>
      <InkMap map="ink_burst" box={[-1060, -600, 2120, 1200]} amount={out * 0.16} />
      {out > 0 && <div style={{ transformOrigin: '0 540px', transform: `translateY(${lerp(0, 20, out)}px) scale(${lerp(0.84, 1.06, out)})` }}>
        <AngelPuppet full wings={lerp(-0.6, 0.6, out) + Math.sin(s * 3) * 0.05} eyes={1} pink={{ x: lerp(-90, 110, out), rot: out * 2 + p }} pinkK={[p * 18, -4]} parts={{ halo: { rot: out * 10, y: -out * 14 }, wingL: { scale: lerp(0.42, 1, out) }, wingR: { scale: lerp(0.42, 1, out) } }} />
      </div>}
      <Print t={t} at={214.53} out={m} x={0} y={210} size={130} stamp={0.03} ghosts={[[7, 7, ink]]}>{"IF I'M"}</Print>
      <Print t={t} at={f} out={m} x={0} y={390} size={260} color={pink} stamp={0.12} ghosts={[[9, 9, ink]]}>THE FLAW</Print>
      <Print t={t} at={m} x={0} y={220} size={130} stamp={0.03} ghosts={[[7, 7, ink]]}>IN YOUR</Print>
      <Print t={t} at={m + 0.3} x={0} y={394} size={230} stamp={0.08} ghosts={[[-9, 7, pink], [9, 9, ink]]}>MASTERPIECE</Print>
    </PrintStage>
  );
};

/** 修正液が引かれた端から、ピンクが上書きしていく */
const DontFix: React.FC<CutProps> = ({ t }) => {
  const a = [W.dontFix1 + D, W.dontFix2 + D], b = [W.burst1 + D, W.burst2 + D]; // 217.15 / 218.49, 217.96 / 218.79
  const p = punch(t, [...a, ...b], 0.11);
  const cover = (i: number) => easeOut(prog(t, a[i], b[i] - 0.05));
  const over = (i: number) => easeOut(prog(t, b[i] - 0.03, b[i] + 0.32));
  const s = stepped(t, 217);
  const second = t >= a[1] - 0.017;
  return (
    <PrintStage t={t} cam={{ zoom: 1.05 + p * 0.045, rot: p * (second ? 0.9 : -0.9) }}>
      <PrintFrame open={1} />
      <InkMap map="ink_burst" box={BURST} amount={0.16 + over(0) * 0.1} />
      <FluidStroke map="fluid_a" amount={cover(0)} box={[-1000, -520, 2000, 620]} />
      <InkMap map="ink_gutter" box={[-1100, -620, 2200, 1240]} amount={over(0) * 0.52} />
      <FluidStroke map="fluid_b" amount={cover(1)} box={[-1000, -420, 2000, 720]} flip />
      <InkMap map="ink_burst" box={[-1300, -730, 2600, 1460]} amount={over(1) * 0.72} />
      <AngelPuppet full wings={0.4 + p * 0.4 + Math.sin(s * 3) * 0.04} eyes={1} pink={{ x: 90 + p * 30, rot: 2 }} pinkK={[p * 20, -6]} parts={{ whiteFace: { rot: -4 }, halo: { rot: 8 + p * 10, y: -16 - p * 16 } }} />
      <Print t={t} at={a[0]} out={a[1]} x={COAT_X} y={240} size={236} kind="hand" boil rot={-4} stamp={0.06} leading={0.82} ghosts={[[7, 7, ink]]}>{t < 217.5 ? "DON'T" : "DON'T\nFIX ME"}</Print>
      <Print t={t} at={a[1]} x={COAT_X} y={250} size={330} kind="hand" boil rot={-3} stamp={0.08} leading={0.8} ghosts={[[9, 9, ink]]}>{t < 218.75 ? "DON'T" : "DON'T\nFIX ME"}</Print>
    </PrintStage>
  );
};

/** Let me be：2つの顔が、並んでこちらを見て言う */
const LetMeBe: React.FC<CutProps> = ({ t }) => {
  const p = punch(t, [V.smash + 14.53, 219.75, 219.95], 0.1);
  const [x, y] = at02(690, 285);
  const [ix, iy] = at02(634, 284);
  return (
    <PrintStage t={t} cam={{ zoom: 1 }} deskColor={pink}>
      <div style={{ transform: `scale(${2.5 + p * 0.1 + (t - 219.5) * 0.08}) translate(${-x}px, ${-y}px)` }}><OnPink id="02" /><div style={{ transformOrigin: `${ix}px ${iy}px` }}><Face02 file="iris02" /></div></div>
      <Bar y={450} h={320} />
      <Print t={t} at={219.52} x={0} y={424} size={290} kind="hand" boil stamp={0.05}>{t < 219.75 ? 'Let' : t < 219.95 ? 'Let me' : 'Let me be'}</Print>
    </PrintStage>
  );
};

/** 罫線だらけの用紙。ピンクが線を越えていく */
const Bleed: React.FC<CutProps> = ({ t }) => {
  const b = 221.41, l = 222.2;
  const p = punch(t, [V.bleed, 220.78, b, l], 0.12);
  const k = 0.1 + 0.1 * easeOut(prog(t, V.bleed, 221.2)) + 0.34 * easeOut(prog(t, b - 0.03, b + 0.5)) + 0.3 * easeOut(prog(t, l - 0.03, l + 0.5));
  const s = stepped(t, 220.3);
  const line = { background: ink };
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + p * 0.03 + (t - 220.3) * 0.012 }} deskColor={paper} grain={0.42}>
      <Fill bg="#ddd7cb" />
      {Array.from({ length: 13 }, (_, i) => <div key={i} style={{ position: 'absolute', left: -960 + i * 160 - 3, top: -700, width: 6, height: 1400, ...line, transform: `rotate(${k > 0.4 ? (rand(i) - 0.5) * (k - 0.4) * 14 : 0}deg)` }} />)}
      {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: 'absolute', left: -1100, top: -560 + i * 140 - 3, width: 2200, height: 6, ...line, transform: `rotate(${k > 0.4 ? (rand(i + 20) - 0.5) * (k - 0.4) * 10 : 0}deg)` }} />)}
      <InkMap map="ink_burst" box={[-1100, -620, 2200, 1240]} amount={k} dot={12} />
      {[[-640, -260], [620, -200], [-560, 300], [680, 320]].map(([x, y], i) => <InkMap key={i} map="ink_drop" box={[x - 330, y - 280, 660, 560]} amount={clamp((k - 0.14 - i * 0.05) * 1.3, 0, 0.6)} flip={i % 2 === 1} />)}
      <AngelPuppet full wings={0.4 + p * 0.25 + Math.sin(s * 3) * 0.05} eyes={1} pink={{ x: 90 + p * 26, rot: 1.6 }} pinkK={[p * 18, -4]} parts={{ halo: { y: -p * 18, rot: 6 } }} />
      {t < b - 0.017 && <Bar y={398} h={250} />}
      <Print t={t} at={V.bleed} out={b} x={0} y={404} size={220} ghosts={[[9, 9, ink]]}>{t < 220.78 ? 'LET EVERY' : 'LET EVERY COLOR'}</Print>
      <Print t={t} at={b} out={l} x={0} y={360} size={380} color={paper} stamp={0.14} ghosts={[[10, 10, ink], [18, 22, ink]]}>BLEED</Print>
      <Print t={t} at={l} x={0} y={390} size={220} ghosts={[[9, 9, ink]]}>THROUGH THE LINES</Print>
    </PrintStage>
  );
};

/** 不良品たちが目を覚ます：工場の天使・誤植の活字・押されたスタンプ */
const WORDS = ['不良品', '規格外', '想定外', '論外', '例外', '例外'];
const Alive: React.FC<CutProps> = ({ t }) => {
  const wake = Array.from({ length: 7 }, (_, i) => beat(260 - 0.1 + i * 0.5)); // 222.96〜
  const come = V.alive + 1.7; // 224.5
  const hits = [V.alive, 223.6, come, 224.82];
  const p = punch(t, hits, 0.1);
  const up = easeOut(prog(t, come - 0.03, come + 0.35));
  const q = Math.floor(t * 12);
  const hop = Math.abs(Math.sin((t - come) * Math.PI * 95 / 60)) * up;
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + p * 0.03 }} deskColor={ink}>
      <Fill bg="#1f1d1e" />
      <InkMap map="ink_burst" box={[-1100, -620, 2200, 1240]} amount={0.05 + up * 0.36} />
      {WORDS.map((w, i) => {
        const [x, y] = [((i % 3) - 1) * 640 + (i > 2 ? 60 : -40), i > 2 ? -130 : -340];
        return <div key={i} style={{ transformOrigin: `${x}px ${y}px`, transform: `translateY(${-hop * (30 + rand(i) * 60)}px) rotate(${up * (rand(i + q) - 0.5) * 9}deg)` }}><StampMark t={t} at={0} x={x} y={y} text={w} size={120} rot={(rand(i + 2) - 0.5) * 22} color={paper} knock={up > 0.3 ? (i % 2 ? '#c42a75' : ink) : undefined} opacity={0.55 + up * 0.45} /></div>;
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const on = t >= wake[i] - 0.017;
        const x = (i - 3) * 292, y = 150 - (on ? hop * (24 + rand(i) * 40) : 0) + Math.abs(i - 3) * 12;
        const kk = on ? overshoot(clamp((t - wake[i] + 0.05) / 0.18), 2.4) : 0;
        const rot = on ? (rand(i + 5) - 0.5) * 18 * kk : 0;
        return <div key={i} style={{ transformOrigin: `${x}px ${y + 200}px`, transform: `rotate(${rot}deg)` }}><Bust x={x} y={y} h={620} filter={on ? undefined : 'brightness(.5)'} />{on && <BustEyes x={x} y={y} h={620} k={kk * 1.25} />}</div>;
      })}
      <Bar y={430} h={290} rot={-1} />
      <Print t={t} at={V.alive} out={come} x={0} y={410} size={200} stamp={0.06} rot={-1}>{t < 223.58 ? 'LET EVERY' : <>LET EVERY <span style={{ color: pink }}>MISTAKE</span></>}</Print>
      <Print t={t} at={come} x={0} y={406} size={214} color={pink} stamp={0.12} rot={-1} ghosts={[[-8, 7, paper]]}>COME ALIVE</Print>
    </PrintStage>
  );
};

/** 間違いだけで出来た、自分の世界 */
const Orbit: React.FC<{ t: number; k: number; back: boolean }> = ({ t, k, back }) => (
  <>
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + (stepped(t, 225, 15) - 225) * 0.34;
      const z = Math.sin(a);
      if (z < 0 !== back) return null;
      const x = Math.cos(a) * 860 * k, y = z * 190 * k + 20, sc = 0.98 + z * 0.3;
      const kind = i % 3;
      return (
        <div key={i} style={{ position: 'absolute', left: x, top: y, transform: `scale(${sc * clamp(k * 1.2)}) rotate(${Math.sin(t * 1.6 + i) * 12}deg)`, filter: back ? 'brightness(.62)' : undefined }}>
          {kind === 0 && <><Bust x={0} y={0} h={330} /><BustEyes x={0} y={0} h={330} k={1.5} /></>}
          {kind === 1 && <TypeBlock t={99} at={0} x={0} y={0} w={130} h={200} size={190} ch={'TYPOGOD'[Math.floor(i / 3) % 7]} flip={i % 2 === 0} hot={i % 2 === 0} />}
          {kind === 2 && <StampMark t={99} at={0} x={0} y={0} text={WORDS[i % 6]} size={84} rot={-8} color={i % 2 ? pink : paper} knock="rgba(20,17,19,.9)" />}
        </div>
      );
    })}
  </>
);
const MyWorld: React.FC<CutProps> = ({ t }) => {
  const w = 226.65, o = 227.3;
  const k = easeOut(prog(t, V.rather - 0.03, w + 0.3));
  const p = punch(t, [V.rather, w, o, 227.94, 228.57], 0.13);
  const s = stepped(t, V.rather, 15);
  const low = level(t, 'low');
  return (
    <PrintStage t={t} cam={{ zoom: lerp(1.16, 0.98, k) + p * 0.02, rot: Math.sin(s * 0.7) * 0.8 }} deskColor="#201f20">
      <Fill bg="#242223" />
      <div style={{ position: 'absolute', left: -1400, top: -1400, width: 2800, height: 2800, background: `repeating-conic-gradient(from ${s * 5}deg at 50% 50%, rgba(255,79,160,.17) 0deg 10deg, transparent 10deg 20deg)` }} />
      <div style={{ position: 'absolute', left: -430, top: -560, width: 860, height: 860, borderRadius: 430, background: pink, transform: `scale(${0.86 + low * 0.16})` }} />
      <Orbit t={t} k={0.35 + k * 0.65} back />
      <div style={{ transform: 'translateY(20px)' }}><AngelPuppet full wings={0.5 + low * 0.3 + Math.sin(s * 3) * 0.05} eyes={1} pink={{ x: 100 + low * 20, rot: 2 }} pinkK={[p * 16, -4]} parts={{ wingL: { scale: 0.86 }, wingR: { scale: 0.86 }, halo: { rot: 8, y: -14 - low * 14 } }} /></div>
      <Orbit t={t} k={0.35 + k * 0.65} back={false} />
      <Bar y={436} h={210} />
      <Print t={t} at={V.rather} out={o} x={0} y={440} size={184} stamp={0.06}>{t < w - 0.017 ? "I'D RATHER BE" : <>{"I'D RATHER BE "}<span style={{ color: pink }}>WRONG</span></>}</Print>
      <Print t={t} at={o} x={0} y={440} size={184} stamp={0.06}>{t < 227.94 ? 'IN A WORLD' : <>IN A WORLD <span style={{ color: pink }}>OF MY OWN</span></>}</Print>
    </PrintStage>
  );
};

/** 整列した RIGHT の壁が、一撃でピンク100%に塗りつぶされる */
const Flood: React.FC<CutProps> = ({ t }) => {
  if (t < V.flood - 0.017) return (
    <PrintStage t={t} cam={{ zoom: 1 }} deskColor={paper} grain={0.42}>
      <Fill bg={paper} />
      {Array.from({ length: 35 }, (_, i) => <Print key={i} t={99} at={0} x={((i % 5) - 2) * 400} y={(Math.floor(i / 5) - 3) * 170} size={150} color="#aaa59a" stamp={0}>RIGHT</Print>)}
      <Bar y={0} h={300} />
      <Print t={t} at={V.than} x={0} y={8} size={280} stamp={0.04}>THAN</Print>
    </PrintStage>
  );
  const hits = [V.flood, 231.6, 232.3, 233.4, 234.05];
  const p = punch(t, hits, 0.16);
  const low = level(t, 'low');
  const s = stepped(t, V.flood, 15);
  const rise = easeOut(prog(t, V.flood, 231.5));
  const life = t >= 232.28;
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + (t - V.flood) * 0.014 + p * 0.03 }} deskColor={pink} grain={0.42}>
      <Fill bg={pink} />
      {/* 黒い翼の影だけが、ピンクの中で羽ばたく */}
      <div style={{ transformOrigin: '0 540px', transform: `translateY(${lerp(160, 10, rise)}px) scale(1.08)`, filter: 'brightness(0.5) contrast(1.6)' }}>
        <AngelPuppet full wings={Math.sin(s * 2.6) * 0.45 + 0.4 + low * 0.3} pink={{ hide: true }} parts={{ whiteFace: { hide: true }, whiteNeck: { hide: true }, halo: { hide: true } }} />
      </div>
      <div style={{ transform: `translateY(${lerp(160, 10, rise)}px) scale(1.08)`, transformOrigin: '0 540px' }}>
        <AngelPuppet eyes={1} pink={{ hide: true }} parts={{ wingL: { hide: true }, wingR: { hide: true }, coat: { hide: true }, whiteFace: { rot: Math.sin(s) * 2 }, halo: { y: -p * 14 } }} />
      </div>
      <FeatherFall t={t} from={229.4} n={22} speed={150} turn={0} seed={51} size={0.9} clear={420} />
      <Print t={t} at={V.flood} out={232.3} x={0} y={t < 231.58 ? 330 : 176} size={t < 231.58 ? 270 : 190} stamp={0.06} ghosts={[[8, 8, ink]]}>PERFECTLY</Print>
      <Print t={t} at={231.6} out={232.3} x={0} y={384} size={236} stamp={0.1} ghosts={[[8, 8, ink]]}>RIGHT</Print>
      {life && <><Print t={t} at={232.3} x={0} y={196} size={190} stamp={0.05} ghosts={[[8, 8, ink]]}>IN A LIFE</Print><Print t={t} at={233.4} x={0} y={404} size={230} stamp={0.08} ghosts={[[8, 8, ink]]}>NOT MY OWN</Print></>}
    </PrintStage>
  );
};

/** ロールに乗って、白とピンクの正面顔が両側から寄ってくる */
const Converge: React.FC<CutProps> = ({ t }) => {
  const rolls = Array.from({ length: 9 }, (_, i) => 234.05 + i * 0.158);
  const n = rolls.filter((h) => t >= h - 0.017).length;
  const p = punch(t, [...rolls, V.converge, 235.6], 0.06);
  const k = clamp(n / 9 * 0.62 + easeIn(prog(t, V.converge, V.unified)) * 0.38);
  const [cx, cy] = at02(704, 285); // 2つの顔の境目
  const gap = lerp(430, 9, k);
  const z = 2.35;
  const [jx, jy] = jitter(t, 3 + p * 6, 8);
  // 1枚の刷り物を境目で2つに切った紙。寄せきっても、わずかに段がずれたまま合わさる
  const half = (side: -1 | 1) => (
    <div style={{ position: 'absolute', left: side < 0 ? -1300 : 0, top: -800, width: 1300, height: 1600, overflow: 'hidden', transform: `translate(${side * gap}px, ${side * lerp(-60, -9, k)}px) rotate(${side * (1 - k) * 3}deg)`, boxShadow: '0 0 50px rgba(0,0,0,.6)' }}>
      <div style={{ position: 'absolute', left: side < 0 ? 1300 : 0, top: 800, transform: `scale(${z}) translate(${-cx}px, ${-cy}px)` }}><Still id="02" pink={[3, 1]}><Face02 file="iris02" /></Still></div>
    </div>
  );
  return (
    <PrintStage t={t} cam={{ zoom: 1 + k * 0.05 + p * 0.02, x: jx, y: jy }} deskColor={pink} grain={0.42}>
      <Fill bg={n % 2 || t >= V.converge ? pink : paper} />
      {half(-1)}{half(1)}
      <Print t={t} at={235.6} x={0} y={420} size={250} kind="hand" boil stamp={0.03} ghosts={[[8, 8, ink]]}>{"I'm"}</Print>
    </PrintStage>
  );
};

/** 版ズレしたまま、1人の正面顔。文字は顔を避けて下へ */
const Unified: React.FC<CutProps> = ({ t }) => {
  const w = 237.51;
  const p = punch(t, [V.unified, w], 0.22);
  const s = stepped(t, V.unified, 15);
  const low = level(t, 'low');
  const z = 1.5 + 0.35 * Math.exp(-(t - V.unified) / 0.12) - (t - V.unified) * 0.03;
  return (
    <PrintStage t={t} cam={{ zoom: 1 }} deskColor={pink}>
      <Slot name="clip_06_final_unified" at={236.1}>
        <div style={{ transform: `scale(${z}) translate(0px, ${150 - (t - V.unified) * 8}px)` }}>
          <OnPink id="05" />
          {/* 版ズレは直さない。ピンクの版が、ずれたまま呼吸する */}
          <Img src={asset('stills/05_pink.png')} style={{ position: 'absolute', left: -960 + 9 + p * 26 + Math.sin(s * 2) * 2, top: -540 - 3, width: 1920, height: 1080, maxWidth: 'none', mixBlendMode: 'multiply', opacity: 0.8 }} />
        </div>
      </Slot>
      <FeatherFall t={t} from={235.4} n={14} speed={120} turn={0.3} seed={71} size={0.9} clear={480} />
      <div style={{ position: 'absolute', left: -1000, top: 180, width: 2000, height: 400, background: 'linear-gradient(180deg, transparent, rgba(20,17,19,.9) 60%)' }} />
      <Print t={t} at={V.unified} out={w} x={0} y={410} size={250} stamp={0.08} ghosts={[[-10 - low * 6, 8, pink], [8, 8, ink]]}>BEAUTIFULLY</Print>
      <Print t={t} at={w} x={0} y={392} size={264} color={pink} stamp={0.12} ghosts={[[9, 9, ink]]}>WRO<span style={{ display: 'inline-block', transform: 'scaleX(-1)', color: paper }}>N</span>G</Print>
    </PrintStage>
  );
};

/** ゆっくり引くと、それは机の上の1枚の刷り物だった */
const Belong: React.FC<CutProps> = ({ t }) => {
  const at = V.belong, b = 240.4;
  const pull = easeInOut(prog(t, at, 244.6));
  const hits = [at, 239.72, b, ...Array.from({ length: 9 }, (_, i) => 244.15 + i * 0.158)];
  const p = punch(t, hits, 0.09) * (t > 244.1 ? 0.6 : 1);
  const low = level(t, 'low');
  const s = stepped(t, at, 15);
  const z = lerp(1.32, 0.72, pull) + p * 0.014 + low * 0.012;
  const dim = easeIn(prog(t, 244.9, V.stop + 0.5)) * 0.35;
  return (
    <PrintStage t={t} cam={{ zoom: z, y: lerp(-110, 0, pull), rot: pull * -1.4 }} deskColor="#232223" screen={(
      <div style={{ position: 'absolute', left: 960, top: 540 }}>
        <Print t={t} at={at} out={b} x={0} y={410} size={210} stamp={0.06} ghosts={[[9, 9, ink]]}>{t < 239.7 ? "THAT'S" : "THAT'S WHERE"}</Print>
        <Print t={t} at={b} out={V.stop + 0.6} x={0} y={lerp(390, 236, pull)} size={lerp(300, 250, pull)} kind="hand" boil stamp={0.06} rot={-3} ghosts={[[9, 9, ink]]}>I belong</Print>
      </div>
    )}>
      <div style={{ position: 'absolute', left: -985, top: -565, width: 1970, height: 1130, background: paper, boxShadow: '30px 44px 70px rgba(0,0,0,.65)' }} />
      <div style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080, overflow: 'hidden' }}><div style={{ position: 'absolute', left: 960, top: 540, transform: `scale(${1.02 + low * 0.02})` }}>
        <OnPink id="05" />
        <Img src={asset('stills/05_pink.png')} style={{ position: 'absolute', left: -960 + 9 + p * 14 + Math.sin(s * 2) * 2, top: -543, width: 1920, height: 1080, maxWidth: 'none', mixBlendMode: 'multiply', opacity: 0.8 }} />
      </div></div>
      <FeatherFall t={t} from={237.6} n={34} speed={130} turn={0.4} seed={81} size={1.1} spread={1400} clear={440} />
      {dim > 0 && <Fill bg={ink} opacity={dim} />}
    </PrintStage>
  );
};

export const FINAL_CUTS: Cut[] = [
  { from: V.crack - 0.02, name: '枠が割れる', view: Crack },
  { from: V.smash - 0.02, name: '枠消滅', view: Smash },
  { from: W.saint + D - 0.02, name: '札を着替える', view: Wear },
  { from: V.stet - 0.03, name: 'STET', view: Stet },
  { from: 210.12, name: 'ローラー', view: Roller },
  { from: 211.9, name: '16面付け', view: Sheets },
  { from: 214.45, name: '額から出る', view: Flaw },
  { from: 217.1, name: '修正の上書き', view: DontFix },
  { from: 219.5, name: 'Let me be', view: LetMeBe },
  { from: V.bleed - 0.02, name: '罫線を越える', view: Bleed },
  { from: V.alive - 0.02, name: '不良品が起きる', view: Alive },
  { from: V.rather - 0.02, name: '自分の世界', view: MyWorld },
  { from: V.than - 0.02, name: 'ピンク100%', view: Flood },
  { from: 234.03, name: '顔が寄る', view: Converge },
  { from: V.unified - 0.02, name: '1人の正面顔', view: Unified },
  { from: V.belong - 0.02, name: 'I belong', view: Belong },
];

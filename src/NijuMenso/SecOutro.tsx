import React from 'react';
import { AbsoluteFill } from 'remotion';
import { AngelPuppet, type PuppetProps } from './AngelPuppet';
import { Print } from './LyricPrint';
import { clamp, easeInOut, easeOut, JacketEdge, lerp, overshoot, PALETTE, PrintFrame, PrintStage, prog, stepped } from './PrintStage';
import { Fingerprint, FluidPen, HandWrite } from './Props';
import { COAT_X, Desk, Flip } from './Proto';
import { VOID_DARK } from './SecIntro';
import { at02, Face02 } from './Stills';
import { punch, V } from './timeline';
import type { Cut, CutProps } from './types';

// Outro（4:06.0〜4:18.04）。冒頭と同じ 1:1 の見本刷りへ戻る。
// 冒頭で「影」に見えていた人型は、刷られていない空白だった。

const { ink, paper, pink } = PALETTE;
/** ピンクが収まる位置のズレ（原画px）。直さない */
const OFF = 27;

const Proofed: React.FC<{ t: number; puppet: PuppetProps; pinkOn?: boolean; children?: React.ReactNode; above?: React.ReactNode; p?: number; title?: boolean }> = ({ t, puppet, pinkOn, children, above, p = 0, title }) => (
  <PrintStage t={t} cam={{ zoom: 0.84 + Math.min(t - 246, 8.9) * 0.003 + p * 0.02 }} desk={<><Desk round="PROOF" pinkOn={pinkOn} />{title && <Print t={t} at={0} x={845} y={90} size={150} kind="mincho" vertical tracking={0.16} stamp={0} opacity={1 - prog(t, 252.3, 252.9)}>二重面相</Print>}</>}>
    <PrintFrame open={0}><AngelPuppet {...puppet} />{children}</PrintFrame>
    <JacketEdge />
    {above}
  </PrintStage>
);

const Dear: React.FC<CutProps> = ({ t }) => (
  <Proofed t={t} title puppet={{ pink: { hide: true }, parts: { void: { opacity: VOID_DARK } } }}>
    <Print t={t} at={V.outro} out={V.your} x={COAT_X - 50} y={120} size={146} kind="hand" stamp={0} boil rot={-4}>{t < 246.62 ? 'Dear' : 'Dear God,'}</Print>
    <Print t={t} at={V.your} x={COAT_X} y={150} size={150} kind="hand" stamp={0} boil rot={-3} leading={0.9}>{t < 247.93 ? 'Your' : t < 248.48 ? 'Your\nperfect' : 'Your\nperfect\nworld'}</Print>
  </Proofed>
);

/** 影だと思っていた所が、紙の白で露わになる */
const Incomplete: React.FC<CutProps> = ({ t }) => {
  const at = V.incomplete;
  const typo = t >= V.typo - 0.02;
  const k = easeOut(prog(t, at, at + 0.5));
  const p = punch(t, [at], 0.12);
  return (
    <Proofed t={t} title p={p} puppet={{ pink: { hide: true }, parts: { void: { opacity: lerp(VOID_DARK, 1, k) } } }}>
      {!typo && <Print t={t} at={at} x={COAT_X - 30} y={210} size={116} kind="hand" stamp={0} boil rot={-3} leading={0.95}>{t < 249.8 ? 'looks' : 'looks\nincomplete'}</Print>}
      {typo && <Print t={t} at={V.typo} x={COAT_X} y={200} size={170} kind="hand" stamp={0} boil rot={-3} leading={0.86}>{t < 251.53 ? 'God' : t < 252.17 ? 'God\nmade a' : <>{'God\nmade a\nty'}<Flip>p</Flip>o</>}</Print>}
    </Proofed>
  );
};

/** 修正ペンが空白を埋めに来る。その前に、ピンクが自分で収まる */
const Art: React.FC<CutProps> = ({ t }) => {
  const l = V.lands;
  const on = t >= l - 0.034;
  const k = on ? overshoot(clamp((stepped(t, l, 24) - l + 0.034) / 0.26), 1.5) : 0;
  const p = punch(t, [l], 0.12);
  const pen = easeInOut(prog(t, 252.9, V.penStop));
  return (
    <Proofed
      t={t}
      p={p}
      pinkOn={on}
      puppet={{ parts: { void: { opacity: 1 } }, pink: on ? { x: lerp(760, OFF, k), y: lerp(-60, -5, k), rot: lerp(9, 0.9, k) } : { hide: true }, pinkK: [p * 14, 0] }}
      above={<FluidPen x={lerp(900, 330, pen)} y={lerp(-260, -90, pen) + Math.sin(pen * 20) * 8 * (1 - pen)} rot={42 + (1 - pen) * 12} scale={1.05} />}
    >
      <Print t={t} at={V.art} x={COAT_X} y={210} size={t < l - 0.02 ? 150 : 190} kind="hand" stamp={0} boil rot={-3} leading={0.86}>{t < 253.8 ? 'I made' : t < l - 0.02 ? 'I made\nit' : <>{'I made\nit '}<span style={{ color: pink }}>art</span></>}</Print>
    </Proofed>
  );
};

/** 無音のあとの4連打：この曲で見てきた目が、1打ずつ */
const Jolts: React.FC<CutProps> = ({ t }) => {
  const n = Math.max(0, V.jolts.filter((h) => t >= h - 0.017).length - 1);
  const eye = (file: 'w02' | 'p02', c: [number, number], z: number, iris = false) => {
    const [x, y] = at02(...c);
    return <div style={{ transform: `scale(${z}) translate(${-x}px, ${-y}px)` }}><Face02 file={file} />{iris && <Face02 file="iris02" />}</div>;
  };
  const z = 7.4;
  return (
    <PrintStage t={t} cam={{ zoom: 1 + n * 0.03 }} deskColor={[ink, pink, ink, pink][n]}>
      {n === 0 && eye('w02', [612, 284], z)}
      {n === 1 && eye('p02', [792, 296], z)}
      {n === 2 && eye('w02', [612, 284], z, true)}
      {n === 3 && <Print t={t} at={0} x={0} y={0} size={1000} color={ink} stamp={0}><Flip color={ink}>P</Flip></Print>}
    </PrintStage>
  );
};

/** 指紋を押し、自分の字で「校了」。最後まで動かない */
const Done: React.FC<CutProps> = ({ t }) => {
  const at = V.press;
  const p = punch(t, [at], 0.1);
  const end = Math.min(t, 257.9);
  return (
    <>
      <Proofed
        t={end}
        p={p}
        pinkOn
        puppet={{ eyes: 1, parts: { void: { opacity: 1 } }, pink: { x: OFF, y: -5, rot: 0.9 } }}
        above={(
          <>
            <Fingerprint t={t} at={at} x={-735} y={300} h={330} rot={12} />
            <HandWrite t={t} at={V.me + 0.1} dur={0.34} x={838} y={280} w={540} size={220} rot={-8}>校了</HandWrite>
          </>
        )}
      >
        <Print t={end} at={V.dont} x={COAT_X} y={200} size={200} kind="hand" stamp={0.03} rot={-3} leading={0.84}>{t < V.fix - 0.017 ? "Don't" : t < V.me - 0.017 ? "Don't\nfix" : "Don't\nfix me."}</Print>
      </Proofed>
      {p > 0.5 && <AbsoluteFill style={{ background: paper, opacity: (p - 0.5) * 0.5 }} />}
    </>
  );
};

export const OUTRO_CUTS: Cut[] = [
  { from: V.outro - 0.04, name: '見本刷りへ戻る', view: Dear },
  { from: V.incomplete - 0.02, name: '人型の空白', view: Incomplete },
  { from: V.art - 0.05, name: 'ピンクが収まる', view: Art },
  { from: V.jolts[0] - 0.02, name: '4連打', view: Jolts },
  { from: V.press - 0.02, name: '指紋と校了', view: Done },
];

import React from 'react';
import { AbsoluteFill } from 'remotion';
import { AngelPuppet, PINK_HIDDEN } from './AngelPuppet';
import { Print } from './LyricPrint';
import { art, clamp, easeIn, easeInOut, easeOut, InkMap, JacketEdge, jitter, lerp, overshoot, PALETTE, PrintFrame, PrintStage, prog, rand, stepped } from './PrintStage';
import { AngleGuide, Check, FluidStroke, RegTarget } from './ProofreadMarks';
import { Bust, Pointer } from './Props';
import { COAT_X, Desk, FACE, hideAll, jacketZoom } from './Proto';
import { beat, level, punch, V } from './timeline';
import type { Cut, CutProps } from './types';

// Intro（0:00〜0:20.5）と Verse 1（0:20.5〜0:45.6）

const { ink, paper, pink, charcoal, ash } = PALETTE;
/** 人型の空白。Intro では影に見える暗さ、Outro で同じものが白く露わになる */
export const VOID_DARK = 0.34;

/** 検品灯：暗い紙の上を丸い光が動く */
const Lamp: React.FC<{ x: number; y: number; r: number; dark?: number }> = ({ x, y, r, dark = 0.9 }) => {
  const at = `circle ${r}px at ${960 + x}px ${540 + y}px`;
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(${at}, #d6d2c9 0%, #b9b4aa 40%, #85817a 78%, #6b6863 100%)`, mixBlendMode: 'color-dodge', opacity: 0.56 }} />
      <AbsoluteFill style={{ background: `radial-gradient(${at}, transparent 40%, rgba(10,8,9,${dark * 0.72}) 78%, rgba(10,8,9,${dark}) 118%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle ${r * 1.02}px at ${960 + x}px ${540 + y}px, transparent 90%, rgba(233,228,218,.10) 93%, transparent 99%)` }} />
    </>
  );
};
const LAMP_PATH: [number, number, number][] = [[0, -1250, -160], [1.2, -780, -330], [2.6, -730, -230], [4.0, -60, -120], [5.2, 60, 60], [6.3, 640, -330], [7.2, 600, -300], [7.9, 0, -40]];

const Dark: React.FC<CutProps> = ({ t }) => {
  let i = 0;
  while (i < LAMP_PATH.length - 2 && t >= LAMP_PATH[i + 1][0]) i++;
  const [a, b] = [LAMP_PATH[i], LAMP_PATH[i + 1]];
  const k = easeInOut(prog(t, a[0], b[0]));
  const rise = prog(t, 7.0, 7.94);
  const [jx, jy] = jitter(t, 2 + rise * 8);
  return (
    <PrintStage t={t} cam={{ zoom: 0.84 + t * 0.004 }} desk={<Desk round="PROOF" />} screen={<Lamp x={lerp(a[1], b[1], k) + Math.sin(t * 1.7) * 14 + jx} y={lerp(a[2], b[2], k) + Math.cos(t * 1.3) * 12 + jy} r={520 + level(t, 'all') * 70 - rise * 130} />}>
      <PrintFrame open={0}>
        <RegTarget x={0} y={0} r={60} color={ash} opacity={0.5} />
      </PrintFrame>
      <JacketEdge typography={false} />
    </PrintStage>
  );
};

/** 0:07.97 の3連打で、黒版・白い顔・光輪が刷られる。ピンクの所だけ人の形に抜けている */
const First: React.FC<{ t: number; children?: React.ReactNode; inner?: { zoom: number; y: number } }> = ({ t, children, inner }) => {
  const [h1, h2, h3] = V.hit;
  const p = punch(t, V.hit, 0.1);
  return (
    <PrintStage t={t} cam={{ zoom: 0.84 + p * 0.03 + (t - 8) * 0.0025, rot: p * -0.5 }} desk={(
      <>
        <Desk round="PROOF" />
        {t >= 8.55 && <Print t={t} at={8.58} x={845} y={90} size={150} kind="mincho" vertical tracking={0.16} stamp={0.03} opacity={1 - prog(t, 15.6, 16.1)}>二重面相</Print>}
      </>
    )}>
      <PrintFrame open={0} inner={inner}>
        <AngelPuppet
          pink={{ hide: true }}
          whiteK={t >= h3 - 0.017 ? [p * 10, 0] : null}
          parts={{
            void: { opacity: VOID_DARK },
            whiteFace: { hide: t < h2 - 0.017 }, whiteNeck: { hide: t < h2 - 0.017 }, halo: { hide: t < h3 - 0.017, y: -p * 12 },
            wingL: { hide: t < h1 - 0.017 }, wingR: { hide: t < h1 - 0.017 }, coat: { hide: t < h1 - 0.017 },
          }}
        />
        {children}
      </PrintFrame>
      <JacketEdge typography={t >= h3 - 0.017} />
    </PrintStage>
  );
};
const Printed: React.FC<CutProps> = ({ t }) => <First t={t} />;

const Dear: React.FC<CutProps> = ({ t }) => {
  const push = easeInOut(prog(t, 11.0, 16.2));
  return (
    <First t={t} inner={{ zoom: 1 + push * 0.16, y: -push * 26 }}>
      <Print t={t} at={V.dear} x={COAT_X - 120} y={20} size={118} kind="hand" stamp={0} boil rot={-5}>{t < 11.7 ? 'Dear' : 'Dear God,'}</Print>
      <Print t={t} at={V.didYou} x={COAT_X} y={170} size={92} kind="hand" stamp={0} boil rot={-3}>{t < 12.98 ? 'Did you' : 'Did you mean'}</Print>
      <Print t={t} at={V.toMake} x={COAT_X - 10} y={278} size={92} kind="hand" stamp={0} boil rot={-3}>{t < 13.72 ? 'to make' : 'to make me'}</Print>
      <Print t={t} at={V.thisWay} x={COAT_X} y={400} size={118} kind="hand" stamp={0} boil rot={-4}>this way?</Print>
    </First>
  );
};

/** 白目の端に、ピンクが1点だけ滲む */
const Keep: React.FC<CutProps> = ({ t }) => {
  const close = t >= V.keep - 0.03;
  const rise = easeIn(prog(t, 19.6, 20.55));
  const [x, y] = close ? art(lerp(946, 940, prog(t, 17.4, 20.5)), 512) : [FACE[0], FACE[1] + 40];
  const [ex, ey] = art(949, 507);
  const [jx, jy] = jitter(t, rise * 3);
  const bleed = easeOut(prog(t, V.anyway, 19.6)) * 0.2 + rise * 0.3;
  return (
    <PrintStage t={t} cam={{ zoom: close ? 7.4 + (t - V.keep) * 0.16 + rise * 0.9 : 2.1 + (t - 16.1) * 0.05, x: x + jx, y: y + jy, rot: close ? -2 : 0 }} screen={(
      <div style={{ position: 'absolute', left: 960, top: 540 }}>
        <Print t={t} at={V.never} out={V.keep - 0.03} x={0} y={352} size={170} kind="hand" stamp={0} boil rot={-3}>Never mind,</Print>
        {close && <div style={{ position: 'absolute', left: -1000, top: 340, width: 2000, height: 220, background: ink, transform: 'rotate(-1.2deg)' }} />}
        <Print t={t} at={V.keep} x={0} y={430} size={128} kind="hand" stamp={0} boil rot={-2}>{t < 18.0 ? 'I think' : t < V.anyway ? "I think I'll keep it" : "I think I'll keep it anyway."}</Print>
      </div>
    )}>
      <PrintFrame open={0}>
        <AngelPuppet pink={{ hide: true }} parts={{ void: { opacity: VOID_DARK }, halo: { hide: !close } }} />
        {t >= V.anyway - 0.017 && <InkMap map="ink_drop" box={[ex - 17, ey - 17, 34, 34]} amount={0.03 + bleed} fringe={0.03} dot={0.7} />}
      </PrintFrame>
    </PrintStage>
  );
};

// ---------------------------------------------------------------- Verse 1
/** いい子の顔の採寸：角度線・寸法・合格の印 */
const Measure: React.FC<CutProps> = ({ t }) => {
  const smile = t >= beat(-56) - 0.017;
  const bow = t >= beat(-54) - 0.017;
  const step = (b: number) => (t >= beat(b) - 0.017 ? overshoot(clamp((stepped(t, beat(b), 15) - beat(b) + 0.067) / 0.3)) : 0);
  const deg = 12 * step(-54) + 14 * step(-53);
  const p = punch(t, [beat(-60), beat(-58), beat(-56), beat(-54), beat(-53)], 0.12);
  const [mx, my] = art(998, 628);
  const [nx, ny] = art(978, 735);
  const line = easeOut(prog(t, beat(-56), beat(-56) + 0.35));
  const checks = [[-59, 905, 480, -70], [-58, 1066, 480, 62], [-57, 1000, 690, 120]] as const;
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 20.57, 0.86), rot: p * 0.3 }} desk={<Desk round="REV.01" />}>
      <PrintFrame open={0} inner={{ zoom: 1.62 + p * 0.02, x: 0, y: -150 }}>
        <AngelPuppet
          pink={{ hide: true }}
          wings={-0.2}
          parts={{ void: { opacity: VOID_DARK }, whiteFace: { rot: deg, y: deg * 3.4, x: deg * 1.5 }, whiteNeck: { y: deg * 1.4 }, halo: { rot: deg * 1.1, x: deg * 13, y: deg * 2 }, coat: { rot: deg * 0.12, y: deg * 1.2 } }}
        />
        {/* 目鼻の位置合わせ */}
        {!smile && (
          <svg style={{ position: 'absolute', left: -540, top: -540, width: 1080, height: 1080 }} viewBox="-540 -540 1080 1080" stroke={paper} strokeWidth={1.8} fill="none" opacity={0.85}>
            <path d={`M -170 ${art(0, 508)[1]} H ${lerp(-170, 130, easeOut(prog(t, 20.57, 20.95)))} M ${art(995, 0)[0]} -420 V ${lerp(-420, -90, easeOut(prog(t, 20.7, 21.1)))} M -120 ${my} H ${lerp(-120, 90, easeOut(prog(t, 20.85, 21.2)))}`} strokeDasharray="8 5" />
          </svg>
        )}
        {!smile && checks.map(([b, x, y, dx], i) => <Check key={i} t={stepped(t, beat(b))} at={beat(b)} x={art(x, y)[0] + dx} y={art(x, y)[1] - 20} s={44} width={9} />)}
        {/* 口角の角度 */}
        {smile && !bow && [-1, 1].map((s) => (
          <svg key={s} style={{ position: 'absolute', left: mx - 200, top: my - 200, width: 400, height: 400, overflow: 'visible' }} viewBox="-200 -200 400 400" stroke={paper} fill="none" strokeWidth={3.4}>
            <path d={`M 0 0 H ${s * 128 * line}`} strokeDasharray="7 5" opacity={0.8} />
            <path d={`M 0 0 L ${s * 124 * line} ${-46 * line}`} stroke={ink} strokeWidth={9} opacity={0.55} />
            <path d={`M 0 0 L ${s * 124 * line} ${-46 * line}`} />
            {line > 0.9 && <path d={`M ${s * 96} 0 A 96 96 0 0 ${s > 0 ? 0 : 1} ${s * 90} -33`} />}
            {line > 0.9 && <text x={s * 142} y={-30} fill={paper} stroke="none" fontFamily="NM-Gothic" fontSize={30} textAnchor={s > 0 ? 'start' : 'end'}>20°</text>}
          </svg>
        ))}
        {bow && <AngleGuide x={nx} y={ny + 30} r={190} deg={deg} label={t >= beat(-53) - 0.017 ? '30°' : '15°'} />}
      </PrintFrame>
      <JacketEdge typography={false} />
      <Print t={t} at={beat(-60)} out={beat(-56)} x={432} y={-120} size={96} kind="mincho" vertical stamp={0.05}>いい子の顔なら</Print>
      <Print t={t} at={22.14} out={beat(-56)} x={-432} y={130} size={96} kind="mincho" vertical stamp={0.05}>もう覚えた</Print>
      <Print t={t} at={beat(-56)} x={432} y={-190} size={96} kind="mincho" vertical stamp={0.05}>笑う角度も</Print>
      <Print t={t} at={beat(-54)} x={-432} y={110} size={96} kind="mincho" vertical stamp={0.05}>お辞儀の深さも</Print>
    </PrintStage>
  );
};

/** 舌。口の中心から垂れる */
const Tongue: React.FC<{ k: number }> = ({ k }) => {
  const [x, y] = art(996, 632);
  return (
    <svg style={{ position: 'absolute', left: x, top: y, width: 1, height: 1, overflow: 'visible' }}>
      <path d="M -26 -4 Q 0 -14, 27 -4 Q 14 4, 0 3 Q -14 4, -26 -4 Z" fill={ink} transform={`scale(1 ${clamp(k * 2)})`} />
      <g transform={`scale(${0.9 + 0.1 * k} ${k})`}>
        <path d="M -19 -4 C -22 24, -20 56, -3 64 C 16 66, 24 36, 20 -4 Q 0 -9, -19 -4 Z" fill={pink} stroke={ink} strokeWidth={3} />
        <path d="M 0 0 C 2 18, 1 34, -1 46" stroke={ink} strokeWidth={2.4} fill="none" />
        {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={10 + (i % 3) * 3.4 - (i > 7 ? 5 : 0)} cy={12 + i * 4} r={1.3} fill={ink} />)}
      </g>
    </svg>
  );
};

/** 左が鏡の前、右が鏡の奥。鏡像だけが半拍遅れて舌を出す */
const Mirror: React.FC<CutProps> = ({ t }) => {
  const deep = t >= beat(-48) - 0.03;
  const go = (at: number, s?: number) => (t < at - 0.02 ? 0 : overshoot(clamp((stepped(t, at, 15) - at + 0.05) / 0.3), s));
  const real = -5 * go(beat(-47));
  const lag = go(beat(-46.5));
  const tongue = go(29.29, 2.4);
  const p = punch(t, [beat(-52), beat(-48), 29.29], 0.12);
  const [jx, jy] = jitter(t, 1.2, 5);
  const person = (flip: boolean) => (
    <div style={{ position: 'absolute', left: flip ? 0 : -540, top: -540, width: 540, height: 1080, overflow: 'hidden', background: flip ? '#565651' : charcoal }}>
      <div style={{ position: 'absolute', left: flip ? 250 : 290, top: 540, transform: `scale(${flip ? -1.5 : 1.5}, 1.5)` }}>
        <div style={{ position: 'absolute', left: -FACE[0] - 8, top: 196 }}>
          <AngelPuppet
            pink={flip && lag > 0 ? { x: PINK_HIDDEN + 88 * lag } : { hide: true }}
            parts={{ wingL: { hide: true }, wingR: { hide: true }, whiteFace: { rot: flip ? -9 * lag : real, x: jx, y: jy }, halo: { rot: flip ? -26 * lag : real, x: flip ? -60 * lag : real * 6, y: flip ? 40 * lag : 0 } }}
          />
          {flip && tongue > 0 && <div style={{ transformOrigin: `${art(975, 700)[0]}px ${art(975, 700)[1]}px`, transform: `rotate(${-9 * lag}deg)` }}><Tongue k={tongue} /></div>}
        </div>
      </div>
      {flip && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(118deg, transparent 20%, rgba(233,228,218,.13) 21%, rgba(233,228,218,.13) 31%, transparent 32%, transparent 38%, rgba(233,228,218,.09) 39%, rgba(233,228,218,.09) 43%, transparent 44%)' }} />}
    </div>
  );
  return (
    <PrintStage t={t} cam={deep ? { zoom: 1.34 + (t - beat(-48)) * 0.03 + p * 0.03, x: 212, y: -96 } : { zoom: jacketZoom(t, 25.6, 0.88) }} desk={<Desk round="REV.01" />}>
      <PrintFrame open={0} plain>
        {person(false)}
        {person(true)}
        <div style={{ position: 'absolute', left: -13, top: -540, width: 26, height: 1080, background: paper, boxShadow: `inset -7px 0 0 ${ash}, 0 0 30px rgba(0,0,0,.6)` }} />
      </PrintFrame>
      <JacketEdge typography={false} />
      {!deep && <Print t={t} at={beat(-52)} x={-466} y={-150} size={92} kind="mincho" vertical stamp={0.05}>鏡の前で</Print>}
      {!deep && <Print t={t} at={26.88} x={466} y={120} size={92} kind="mincho" vertical stamp={0.05}>微笑む私</Print>}
      {deep && <Print t={t} at={beat(-48)} x={-424} y={100} size={72} kind="mincho" vertical stamp={0.05} ghosts={[[4, 4, ink]]}>鏡の奥で</Print>}
      {deep && <Print t={t} at={29.29} x={478} y={40} size={92} kind="mincho" vertical stamp={0.05} ghosts={[[-5, 4, pink]]}>舌を出す私</Print>}
    </PrintStage>
  );
};

/** 紙の上に残った白い顔（修正液の上に刷り直されたように見せる） */
const FaceOnly: React.FC<{ rot?: number }> = ({ rot = 0 }) => <AngelPuppet pink={{ hide: true }} parts={{ ...hideAll, whiteFace: { rot } }} />;
/** 白と黒の境目でも読めるように、墨の字を紙色でふちどる */
const OUT: [number, number, string][] = [[-5, 0, paper], [5, 0, paper], [0, -5, paper], [0, 5, paper], [-4, -4, paper], [4, 4, paper], [-4, 4, paper], [4, -4, paper]];
const WHITE_BOX: [number, number, number, number] = [-700, -620, 1400, 1240];

/** 顔に貼られていく「綺麗な言葉」の蓋 */
const LIDS = [[33.2, 'PURE', 20, 24, -4], [33.73, 'POLITE', 118, -196, 7], [34.17, 'PROPER', -20, 138, 3], [34.69, 'PERFECT', -98, -92, -9]] as const;
const Lids: React.FC<{ t: number; shake?: number }> = ({ t, shake = 0 }) => (
  <>
    {LIDS.map(([at, w, x, y, r], i) => {
      if (t < at - 0.017) return null;
      const k = Math.exp(-Math.max(0, t - at) / 0.05);
      return <div key={i} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${r + (rand(Math.floor(t * 12) + i) - 0.5) * shake}deg) scale(${1 + k * 0.4})`, background: '#d2ccbf', padding: '6px 28px 8px', boxShadow: `${4 + k * 20}px ${6 + k * 30}px ${8 + k * 10}px rgba(0,0,0,.4)`, fontFamily: 'NM-Gothic', fontSize: 64, color: ink, letterSpacing: '.1em', whiteSpace: 'pre' }}>{w}</div>;
    })}
  </>
);

const Whiteout: React.FC<CutProps> = ({ t }) => {
  const a = easeInOut(prog(t, 30.62, 32.0)), b = easeInOut(prog(t, 31.7, 33.0));
  const p = punch(t, [30.71, 31.21, 31.64, 32.16, 33.2, 33.73, 34.17, 34.69, 35.31], 0.1);
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 30.6, 0.86), rot: p * 0.35 }} desk={<Desk round="REV.01" />}>
      <PrintFrame open={0} inner={{ zoom: 1.04 }}>
        <AngelPuppet pink={{ x: PINK_HIDDEN + 60 }} wings={-0.1} />
        <FluidStroke map="fluid_a" amount={a} box={WHITE_BOX} />
        <FluidStroke map="fluid_b" amount={b} box={WHITE_BOX} />
        {t >= 32.9 && <div style={{ position: 'absolute', left: -600, top: -600, width: 1200, height: 1200, background: paper, opacity: prog(t, 32.9, 33.2) }} />}
        <BigFace k={easeInOut(prog(t, 32.75, 33.2))} />
        {t >= 33.1 && <Lids t={t} />}
      </PrintFrame>
      <JacketEdge typography={false} />
      <Print t={t} at={beat(-44)} out={33.17} x={424} y={-120} size={106} kind="mincho" vertical stamp={0.05} color={t > 31.4 ? ink : paper} ghosts={t > 31.4 ? OUT : []}>白く塗って</Print>
      <Print t={t} at={31.93} out={33.17} x={-424} y={150} size={106} kind="mincho" vertical stamp={0.05} color={ink} ghosts={OUT}>黒を隠して</Print>
      <Print t={t} at={beat(-40)} x={424} y={-90} size={106} kind="mincho" vertical stamp={0.05} color={ink}>綺麗な言葉で</Print>
      <Print t={t} at={34.47} x={-424} y={170} size={106} kind="mincho" vertical stamp={0.05} color={ink}>蓋をして</Print>
    </PrintStage>
  );
};

/** はみ出した1点へ、四方八方から指がさす */
/** k=0 で元の位置、1 で中央に大きく */
const BigFace: React.FC<{ k: number; rot?: number }> = ({ k, rot }) => (
  <div style={{ transform: `translate(${-FACE[0] * k * 1.0}px, ${(-FACE[1] - 30) * k}px) scale(${1 + k * 1.05})`, transformOrigin: `${FACE[0]}px ${FACE[1]}px` }}><FaceOnly rot={rot} /></div>
);
const DOT: [number, number] = [86, 96];
const POINTERS: [number, number, number, number][] = [ // [打点, 角度, 指先までの距離, 大きさ]
  [35.76, 8, 74, 0.9], [36.26, 172, 74, 0.86], [36.68, -62, 82, 0.72], [37.21, 40, 92, 0.7], [37.35, 146, 90, 0.74], [37.62, -122, 84, 0.7], [37.62, -20, 124, 0.62], [38.26, 200, 120, 0.62], [38.26, 92, 96, 0.6], [38.78, 24, 150, 0.56], [38.78, 158, 150, 0.56],
];
const Blame: React.FC<CutProps> = ({ t }) => {
  const laugh = t >= 39.2 ? punch(t, [39.22, 39.54, 39.86, 40.17, 40.48], 0.14) : 0;
  const p = punch(t, [35.76, 36.26, 36.68, 37.21, 38.26, 38.78], 0.1);
  const grow = 0.1 + 0.05 * easeOut(prog(t, 35.6, 36.4)) + p * 0.012;
  return (
    <PrintStage t={t} cam={{ zoom: 0.92 + (t - 35.7) * 0.012 + p * 0.012, x: 20, y: 0, rot: laugh * 0.8 }} deskColor="#232223">
      <PrintFrame open={0} plain bg={paper}>
        <div style={{ position: 'absolute', left: 0, top: -190, transform: 'scale(.84)' }}><BigFace k={1} rot={laugh * -2} /><Lids t={t} shake={laugh * 5} /></div>
        <InkMap map="ink_drop" box={[DOT[0] - 210, DOT[1] - 210, 420, 420]} amount={grow} />
      </PrintFrame>
      <JacketEdge typography={false} />
      {POINTERS.map(([at, a, d, s], i) => {
        if (t < at - 0.05) return null;
        const k = easeOut(clamp((t - at + 0.05) / 0.1));
        const dist = d + (1 - k) * 500 + laugh * 26 * (i % 2 ? 1 : 0.4);
        const r = (a * Math.PI) / 180;
        return <Pointer key={i} x={DOT[0] - Math.cos(r) * dist} y={DOT[1] - Math.sin(r) * dist} angle={a} scale={s} light={i % 3 === 1} />;
      })}
      {/* 歌詞は黒い帯に抜いて、指の群れから離す */}
      <div style={{ position: 'absolute', left: -560, top: 306, width: 1120, height: 176, background: ink, transform: 'rotate(-1.5deg)' }} />
      <Print t={t} at={beat(-36)} out={37.9} x={0} y={392} size={92} kind="mincho" stamp={0.04} rot={-1.5}>{t < 36.95 ? 'はみ出した色を' : 'はみ出した色を指差して'}</Print>
      <Print t={t} at={37.94} x={-60} y={t < 39.5 ? 390 : 366} size={t < 39.5 ? 142 : 92} kind="mincho" stamp={0.05} rot={-1.5}>「それは間違い」</Print>
      <Print t={t} at={39.5} x={320} y={440} size={62} kind="mincho" stamp={0.05} rot={-1.5}>と君は笑う</Print>
    </PrintStage>
  );
};

/** 検品合格の円形スタンプ（APPROVED / GRADE A+） */
export const Hanamaru: React.FC<{ t: number; at: number; x: number; y: number; s: number; dur?: number; width?: number; color?: string }> = ({ t, at, x, y, s, color = paper }) => {
  if (t < at - 0.017) return null;
  const k = Math.exp(-Math.max(0, t - at) / 0.045);
  return (
    <svg style={{ position: 'absolute', left: x, top: y, width: 1, height: 1, overflow: 'visible', filter: 'drop-shadow(0 0 8px rgba(20,17,19,.7))' }}>
      <g transform={`rotate(-14) scale(${1 + k * 0.2})`} fill="none" stroke={color}>
        <circle r={s * 1.06} strokeWidth={s * 0.08} />
        <circle r={s * 0.92} strokeWidth={s * 0.025} strokeDasharray={`${s * 0.12} ${s * 0.06}`} />
        <line x1={-s * 0.88} y1={-s * 0.32} x2={s * 0.88} y2={-s * 0.32} strokeWidth={s * 0.035} />
        <line x1={-s * 0.88} y1={s * 0.32} x2={s * 0.88} y2={s * 0.32} strokeWidth={s * 0.035} />
        <text y={-s * 0.44} textAnchor="middle" fill={color} stroke="none" fontFamily="NM-Gothic" fontSize={s * 0.28} letterSpacing={s * 0.04}>GRADE</text>
        <text y={s * 0.18} textAnchor="middle" fill={color} stroke="none" fontFamily="NM-Gothic" fontSize={s * 0.44} letterSpacing={s * 0.03}>APPROVED</text>
        <text y={s * 0.72} textAnchor="middle" fill={color} stroke="none" fontFamily="NM-Gothic" fontSize={s * 0.3} letterSpacing={s * 0.05}>A+</text>
      </g>
    </svg>
  );
};

/** 0:41〜0:45 の低域抜け：動きを止めた、冷笑的な余白 */
const Cynic: React.FC<CutProps> = ({ t }) => {
  const [fx, fy] = FACE;
  const dim = t > 45.585 ? 0.88 : 0;
  if (t >= 44.57 - 0.017) {
    const z = lerp(1.16, 1, easeOut(prog(t, 44.55, 44.8)));
    return (
      <PrintStage t={44.57} cam={{ zoom: 0.86 }} desk={<Desk round="REV.01" />}>
        <PrintFrame open={0} plain bg={charcoal} dim={dim}>
          <div style={{ transform: `scale(${z})` }}>
            {Array.from({ length: 9 }, (_, i) => {
              const x = ((i % 3) - 1) * 352, y = (Math.floor(i / 3) - 1) * 352;
              return (
                <div key={i} style={{ position: 'absolute', left: x - 170, top: y - 170, width: 340, height: 340, overflow: 'hidden', background: i % 2 ? '#5c5c57' : '#4b4b47' }}>
                  <Bust x={180} y={218} h={390} />
                  <div style={{ position: 'absolute', left: 268, top: 78, transform: 'scale(.4)' }}><Hanamaru t={99} at={0} x={0} y={0} s={150} width={14} /></div>
                </div>
              );
            })}
          </div>
          <div style={{ position: 'absolute', left: -540, top: 40, width: 1080, height: 236, background: ink }} />
          <Print t={t} at={44.57} x={0} y={156} size={236} stamp={0.02}>TYPICAL.</Print>
        </PrintFrame>
        <JacketEdge typography={false} />
      </PrintStage>
    );
  }
  return (
    <PrintStage t={stepped(t, 40.78, 4)} cam={{ zoom: 0.86 }} desk={<Desk round="REV.01" />}>
      <PrintFrame open={0} inner={{ zoom: 1.12, y: -30 }}>
        <AngelPuppet pink={{ hide: true }} parts={{ void: { opacity: VOID_DARK } }} />
        <Hanamaru t={t} at={42.04} x={fx + 236} y={fy - 60} s={128} />
        <Print t={t} at={40.83} out={43.3} x={COAT_X} y={96} size={92} stamp={0} tracking={0.03}>{t < 41.41 ? 'OH,' : 'OH, HOW'}</Print>
        <Print t={t} at={42.04} out={43.3} x={COAT_X} y={250} size={150} stamp={0.02}>BEAUTIFUL.</Print>
        <Print t={t} at={43.3} x={COAT_X} y={96} size={92} stamp={0} tracking={0.03}>{t < 43.93 ? 'OH,' : 'OH, HOW'}</Print>
      </PrintFrame>
      <JacketEdge typography={false} />
    </PrintStage>
  );
};

export const INTRO_CUTS: Cut[] = [
  { from: 0, name: '検品灯', view: Dark },
  { from: 7.94, name: '刷りの3連打', view: Printed },
  { from: 11.02, name: 'Dear God', view: Dear },
  { from: 16.13, name: '白目のピンク', view: Keep },
  { from: beat(-60), name: '採寸', view: Measure },
  { from: beat(-52), name: '鏡', view: Mirror },
  { from: beat(-44), name: '白塗り・蓋', view: Whiteout },
  { from: beat(-36), name: '指さし', view: Blame },
  { from: 40.76, name: 'はなまる', view: Cynic },
];

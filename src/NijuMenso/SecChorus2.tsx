import React from 'react';
import { AngelPuppet, PINK_HIDDEN } from './AngelPuppet';
import { Print } from './LyricPrint';
import { art, clamp, easeIn, easeInOut, easeOut, InkMap, JacketEdge, jitter, lerp, overshoot, PALETTE, PrintFrame, PrintStage, prog, rand, stepped } from './PrintStage';
import { Cross, EraserRub, FluidStroke, Loupe, PatchPaste, Pencil, Toru } from './ProofreadMarks';
import { Feather, FluidPen, HandWrite, Sheet } from './Props';
import { Box, boxPos, BURST, COAT_X, Desk, Feathers, HaloCut, hideAll, jacketZoom, Peel, Perfect } from './Proto';
import { PinkEye } from './Stills';
import { level, punch, TO_2ND, W } from './timeline';
import type { Cut, CutProps } from './types';

// Pre-Chorus 2（1:53.7〜2:06.4）と Chorus 2（2:06.4〜2:28.7）
// 1番と同じ工程を、主人公がことごとく外していく

const { ink, paper, pink, ash } = PALETTE;
const D = TO_2ND;
const Fill: React.FC<{ bg: string; opacity?: number }> = ({ bg, opacity }) => <div style={{ position: 'absolute', left: -2400, top: -1400, width: 4800, height: 2800, background: bg, opacity }} />;

// ---------------------------------------------------------------- Pre-Chorus 2
/** トル・×・消しゴム・貼り替えが、全部さっきまで居た場所に入る */
const Dodge: React.FC<CutProps> = ({ t }) => {
  const at = [W.correct + D, W.reject + D, W.erase + D, W.replace + D];
  const n = at.filter((a) => t >= a - 0.017).length - 1;
  const i = Math.max(0, n);
  const s = stepped(t, at[i], 15);
  // [x, y, 傾き]。印が入る直前に、次の場所へ身をかわす
  const spots: [number, number, number][] = [[0, 0, 0], [350, 60, 9], [-330, 40, -8], [330, -30, 7], [-60, -250, -4]];
  const k = overshoot(clamp((s - at[i] + 0.067) / 0.26), 1.4);
  const [a, b] = [spots[i], spots[i + 1]];
  const pose = a.map((v, j) => lerp(v, b[j], k));
  const words = [['CORRECT', 178], ['REJECT', 206], ['ERASE', 236], ['REPLACE', 178]] as const;
  const p = punch(t, at, 0.1);
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 113.9, 0.86), rot: p * (i % 2 ? 0.6 : -0.6) }} desk={<Desk round="REV.04" pinkOn />}>
      <PrintFrame open={0} inner={{ zoom: 1.06, y: -14 }}>
        <div style={{ transform: `translate(${pose[0]}px, ${pose[1]}px) rotate(${pose[2]}deg)` }}>
          <AngelPuppet pink={{ x: PINK_HIDDEN + 120 + p * 20 }} parts={{ whiteFace: { rot: pose[2] * 0.7 }, halo: { rot: pose[2] * 2, y: -p * 16 } }} wings={0.1 + p * 0.3} pinkK={[p * 10, 0]} />
        </div>
        <Print t={t} at={at[i]} x={COAT_X} y={150} size={words[i][1]} ghosts={[[7, 6, ink]]}>{words[i][0]}</Print>
        <Print t={t} at={at[i] + 0.21} x={COAT_X} y={352} size={178} stamp={0.16} ghosts={[[7, 6, ink]]}>ME</Print>
        <Toru t={s} at={at[0] + 0.04} out={at[2]} target={[70, -262]} r={[58, 118]} label={[-330, -372]} size={104} />
        <Cross t={s} at={at[1] + 0.03} out={at[2]} x={60} y={-150} w={460} h={560} width={30} />
        <EraserRub t={t} at={at[2]} box={[-330, 40, 660, 230]} dur={0.5} out={at[3] + 0.03} />
        <PatchPaste t={s} at={at[3]} x={-10} y={-20} w={330} h={372} />
        {i === 3 && <Print t={t} at={at[3]} x={COAT_X} y={150} size={178} ghosts={[[7, 6, ink]]}>REPLACE</Print>}
      </PrintFrame>
      <JacketEdge />
    </PrintStage>
  );
};

/** お手本のなぞり書き。ピンクの線は途中まで従って、枠の外まで外れていく */
const Trace: React.FC<CutProps> = ({ t }) => {
  const at = 116.5, off = 117.72;
  const cells = ['G', 'O', 'O', 'D'];
  const p = punch(t, [116.6, 117.54, 118.05, 118.36, 118.68], 0.12);
  const out = easeInOut(prog(t, off, off + 0.5));
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, at, 0.87) - out * 0.05, x: out * 90, rot: p * 0.4 }} desk={<Desk round="MODEL" pinkOn />}>
      <PrintFrame open={0} plain bg={paper}>
        {cells.map((c, i) => (
          <div key={i} style={{ position: 'absolute', left: -474 + i * 240, top: -154, width: 228, height: 268, boxSizing: 'border-box', border: `5px solid ${ink}` }}>
            <div style={{ position: 'absolute', left: 109, top: 0, height: 258, borderLeft: `3px dashed ${ash}` }} />
            <div style={{ position: 'absolute', top: 129, left: 0, width: 218, borderTop: `3px dashed ${ash}` }} />
            <div style={{ position: 'absolute', left: 109, top: 134 }}><Print t={t} at={0} x={0} y={-4} size={236} color="#bdb7aa" stamp={0} wear={false} tracking={0}>{c}</Print></div>
          </div>
        ))}
        <Print t={t} at={at} x={0} y={-356} size={128} kind="mincho" color={ink} stamp={0.05}>お手本通りに</Print>
        <div style={{ position: 'absolute', left: -474, top: 164, width: 948, height: 5, background: ink }} />
        <div style={{ position: 'absolute', left: -474, top: 184, fontFamily: 'NM-Gothic', fontSize: 34, color: ink, letterSpacing: '.14em', whiteSpace: 'nowrap' }}>TRACE CAREFULLY — STAY INSIDE THE LINES</div>
      </PrintFrame>
      <JacketEdge typography={false} />
      {/* G・O・O まではなぞる → 4文字目 D で外れて枠を出る */}
      <Pencil t={t} at={at + 0.12} width={18} color={pink} halo={false} rough={6} paths={[
        { d: 'M -308 -86 C -372 -128, -424 -64, -420 10 C -416 74, -366 98, -310 74 L -310 10 L -352 10', len: 0.26 },
        { d: 'M -124 -94 C -174 -94, -186 -40, -184 0 C -182 54, -158 88, -124 88 C -86 88, -64 46, -64 -4 C -64 -58, -86 -94, -124 -94', len: 0.22 },
        { d: 'M 116 -94 C 66 -94, 54 -40, 56 0 C 58 54, 82 88, 116 88 C 154 88, 176 46, 176 -4 C 176 -58, 154 -94, 116 -94', len: 0.22 },
        { d: 'M 304 -90 L 304 82 C 390 82, 434 26, 424 -44 C 414 -120, 480 -140, 560 -90 C 660 -20, 620 210, 480 250 C 330 290, 330 60, 560 20 C 800 -20, 860 -260, 720 -330 C 600 -390, 560 -230, 700 -170 C 860 -100, 1010 -160, 1300 -420', len: 0.72 },
      ]} />
      <HandWrite t={t} at={off} dur={0.62} x={20} y={392} w={1000} size={160} rot={-4}>生きたくない</HandWrite>
    </PrintStage>
  );
};

const Perfect2: React.FC<CutProps> = ({ t }) => <Perfect t={t - D} rebel />;

/** 「Who am I?」への答え：白い切り抜きの奥から、ピンクの片目がこちらを見る */
const Peep: React.FC<CutProps> = ({ t }) => {
  const open = overshoot(clamp((stepped(t, 125.98, 15) - 125.98 + 0.05) / 0.3), 1.2);
  const [x, y] = art(1000, 520);
  const w = 280, h = 190;
  const blink = t >= 126.3 && t < 126.38 ? 1 : 0;
  return (
    <Peel
      t={t - D}
      answer={t >= 125.95 ? (
        <div style={{ position: 'absolute', left: x, top: y, transform: `rotate(-5deg) scale(1, ${Math.max(0.02, open)})` }}>
          <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, clipPath: 'polygon(0% 48%, 9% 30%, 15% 34%, 24% 14%, 38% 20%, 47% 4%, 60% 16%, 74% 9%, 82% 28%, 91% 26%, 100% 52%, 90% 66%, 84% 64%, 74% 88%, 61% 80%, 49% 97%, 36% 82%, 25% 90%, 16% 68%, 8% 70%)', background: ink }}>
            <div style={{ position: 'absolute', left: w / 2, top: h / 2 }}><PinkEye w={w} h={h} zoom={3.4} lid={blink} dx={lerp(-14, 6, easeInOut(prog(t, 126.05, 126.3)))} /></div>
          </div>
        </div>
      ) : <></>}
    />
  );
};

// ---------------------------------------------------------------- Chorus 2
const LABELS = [['WHITE', 'BLACK', 'RIGHT', 'WRONG'], ['SAINT', 'SIN', 'FAKE', 'REAL']];
/** 四分割の箱を内側から歪め、名札を自分の字で書き換える */
const Warp: React.FC<CutProps> = ({ t }) => {
  const first = [W.white, W.black, W.right, W.wrong].map((v) => v + D);
  const second = [W.saint, W.sin, W.fake, W.real].map((v) => v + D);
  const hits = [...first, 127.86, 128.28, ...second];
  const n = hits.filter((h) => t >= h - 0.017).length;
  const p = punch(t, hits, 0.12);
  const push = n * 0.075 + p * 0.1;
  const relabel = t >= second[0] - 0.017;
  const snap = t >= 128.6;
  const sk = easeOut(prog(t, 128.6, 128.85));
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 126.67, 0.87) - p * 0.01, rot: p * (n % 2 ? 0.9 : -0.9) }} desk={<Desk round="SORT" pinkOn />}>
      <PrintFrame open={0} plain bg={ink}>
        <InkMap map="ink_gutter" box={[-620, -620, 1240, 1240]} amount={0.1 + push * 0.55} />
      </PrintFrame>
      {[0, 1, 2, 3].map((i) => {
        const [bx, by] = boxPos(i);
        const sx = Math.sign(bx), sy = Math.sign(by);
        const [jx, jy] = jitter(t, 2 + p * 9, i * 9);
        // 中央から押されて、箱の内側の角だけが持ち上がる
        const m = `perspective(900px) rotateY(${sx * push * 34}deg) rotateX(${-sy * push * 30}deg)`;
        const over = relabel && t >= second[i] + 0.08;
        return (
          <div key={i} style={{ position: 'absolute', left: sx * push * 74 + jx, top: sy * push * 54 + jy, transformOrigin: `${bx * 1.9}px ${by * 1.9}px`, transform: `rotate(${sx * sy * push * 7}deg) ${m}` }}>
            <Box i={i} at={first[i]} t={t} label={LABELS[relabel && t >= second[i] - 0.017 ? 1 : 0][i]} labelAt={relabel && t >= second[i] - 0.017 ? second[i] : first[i]} kind={i as 0 | 1 | 2 | 3}>
              {over && (
                <div style={{ position: 'absolute', left: 231, top: 231 }}>
                  <Pencil t={t} at={second[i] + 0.08} width={15} color={pink} paths={[{ d: 'M -215 176 Q -60 146, 210 180', len: 0.09 }]} />
                  <Print t={t} at={second[i] + 0.16} x={92} y={-30} size={250} kind="hand" color={pink} stamp={0.12} boil rot={-9} ghosts={[[5, 6, ink]]}>ME</Print>
                </div>
              )}
            </Box>
          </div>
        );
      })}
      {/* 「PICK A BOX」の帯は、選ばれずに真ん中でちぎれる */}
      {t >= W.pick[0] + D - 0.017 && !relabel && [-1, 1].map((s) => (
        <div key={s} style={{ position: 'absolute', left: s < 0 ? -560 : 0, top: -56, width: 560, height: 112, overflow: 'hidden', transformOrigin: s < 0 ? '0 50%' : '100% 50%', transform: snap ? `translate(${s * sk * 130}px, ${sk * 190}px) rotate(${s * sk * 26}deg)` : undefined }}>
          <div style={{ position: 'absolute', left: s < 0 ? 0 : -560, top: 0, width: 1120, height: 112, background: paper, clipPath: snap ? (s < 0 ? 'polygon(0 0, 49% 0, 51% 30%, 48% 55%, 51% 80%, 49% 100%, 0 100%)' : 'polygon(49% 0, 100% 0, 100% 100%, 49% 100%, 51% 80%, 48% 55%, 51% 30%)') : undefined }}>
            <div style={{ position: 'absolute', left: 560, top: 58 }}><Print t={t} at={W.pick[0] + D} x={0} y={0} size={84} color={ink} stamp={0} tracking={0.02}>PICK A BOX AND PLAY ALONG</Print></div>
          </div>
        </div>
      ))}
    </PrintStage>
  );
};

/** 箱が四方へ吹き飛び、全身が出てくる */
const BoxBurst: React.FC<CutProps> = ({ t }) => {
  const b = W.whoGets + D;
  const k = easeOut(prog(t, b - 0.03, b + 0.55));
  const p = punch(t, [130.35, 130.78, 131.18, 131.74], 0.12);
  const s = stepped(t, b);
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + p * 0.03 + (t - b) * 0.02, rot: p * 0.6 }} deskColor="#2a2a29">
      <PrintFrame open={clamp(k * 1.2)} />
      <AngelPuppet full wings={lerp(-0.4, 0.5, k) + Math.sin(s * 3) * 0.04} pink={{ x: 40 + p * 24, rot: p }} pinkK={[p * 18, -4]} parts={{ halo: { rot: p * 9, y: -p * 14 }, wingL: { scale: lerp(0.5, 1, k) }, wingR: { scale: lerp(0.5, 1, k) } }} behind={<InkMap map="ink_burst" box={BURST} amount={lerp(0.08, 0.2, k)} />} />
      {[0, 1, 2, 3].map((i) => {
        const [bx, by] = boxPos(i);
        const f = easeOut(prog(t, b - 0.03, b + 0.7));
        if (f >= 1) return null;
        return <div key={i} style={{ transformOrigin: `${bx}px ${by}px`, transform: `translate(${Math.sign(bx) * f * 1250}px, ${Math.sign(by) * f * 620}px) rotate(${(i % 3 ? 1 : -1) * f * 70}deg)` }}><Box i={i} at={0} t={t} label={LABELS[1][i]} kind={i as 0 | 1 | 2 | 3} /></div>;
      })}
      <Print t={t} at={b} x={COAT_X} y={116} size={128} ghosts={[[7, 6, ink]]}>WHO GETS</Print>
      <Print t={t} at={130.81} x={COAT_X} y={250} size={128} ghosts={[[7, 6, ink]]}>TO TELL ME</Print>
      <Print t={t} at={131.18} x={COAT_X} y={420} size={186} color={pink} ghosts={[[-7, 6, ink]]}>WHAT TO FEEL?</Print>
    </PrintStage>
  );
};

/** 校正台いっぱいの刷り見本。全部同じ「正しい」1枚 */
const Table: React.FC<{ rows?: number; cols?: number; shake?: number }> = ({ rows = 5, cols = 9, shake = 0 }) => (
  <>
    {Array.from({ length: rows * cols }, (_, i) => {
      const c = (i % cols) - (cols - 1) / 2, r = Math.floor(i / cols) - (rows - 1) / 2;
      if (c === 0 && r === 0) return null;
      return <Sheet key={i} x={c * 640 + (rand(i) - 0.5) * 30 + (rand(i + 7) - 0.5) * shake} y={r * 640 + (rand(i + 3) - 0.5) * 30} s={560} rot={(rand(i + 5) - 0.5) * 4} filter="grayscale(1) brightness(.72)" />;
    })}
  </>
);

/** カメラが引くと校正台。翼は紙の外側まで広がる */
const WideOpen: React.FC<CutProps> = ({ t }) => {
  const d = W.define + D; // 132.87
  const hold = easeInOut(prog(t, 132.35, 132.8));
  const k = t >= d - 0.03 ? overshoot(clamp((t - d + 0.03) / 0.5), 0.7) : 0;
  const s = stepped(t, d, 15);
  const w = overshoot(clamp((s - d + 0.05) / 0.5), 1.1);
  const p = punch(t, [132.06, 132.87, 133.32], 0.13);
  const [jx, jy] = jitter(t, hold * 7 * (1 - clamp(k)), 3);
  const wing = t < d - 0.017 ? 0.62 : lerp(0.62, 1.3, w);
  return (
    <PrintStage t={t} cam={{ zoom: lerp(1.12 + (t - 131.8) * 0.05 - hold * 0.06, 0.55, k) + p * 0.015, x: jx, y: jy + k * -40, rot: k * -2.2 }} deskColor="#252424" screen={(
      <div style={{ position: 'absolute', left: 960, top: 540 }}>
        <Print t={t} at={W.imTheColor + D} out={d} x={0} y={352} size={190} ghosts={[[-10, 8, pink], [7, 6, ink]]}>{t < 132.2 ? "I'M" : "I'M THE COLOR"}</Print>
        <Print t={t} at={d} x={0} y={404} size={230} color={paper} ghosts={[[-12, 9, pink], [8, 8, ink]]}>{t < 133.19 ? "YOU CAN'T" : "YOU CAN'T DEFINE"}</Print>
      </div>
    )}>
      <Table shake={p * 22} />
      <div style={{ position: 'absolute', left: -560, top: -560, width: 1120, height: 1120, background: paper, boxShadow: '20px 30px 50px rgba(0,0,0,.6)' }} />
      <PrintFrame open={0} />
      <InkMap map="ink_burst" box={[-1950, -1080, 3840, 2160]} amount={t >= d - 0.03 ? lerp(0.05, 0.24, easeOut(prog(t, d - 0.03, 133.6))) : 0.03} dot={16} />
      <div style={{ transformOrigin: '0 540px', transform: `scale(${lerp(1, 1.42, k)})` }}><AngelPuppet full wings={0.4 + w * 0.3 + Math.sin(s * 3) * 0.05} pink={{ x: lerp(-60, 90, clamp(w)), rot: p * 1.2, scale: 1 }} pinkK={[p * 18, -6]} parts={{ wingL: { scale: wing }, wingR: { scale: wing }, halo: { y: -p * 26, rot: p * 8 } }} /></div>
    </PrintStage>
  );
};

/** 版ズレを、自分の手で広げる。打つたびに1版ずつ外へ */
const Offset: React.FC<CutProps> = ({ t }) => {
  const m = W.misprint + D; // 134.25
  const hits = [m, 134.57, 135.38, 135.85];
  const n = hits.filter((h) => t >= h - 0.017).length;
  const p = punch(t, hits, 0.1);
  const step = (i: number) => (t >= hits[i] - 0.017 ? overshoot(clamp((t - hits[i] + 0.05) / 0.22), 2) : 0);
  const [x, y] = art(1130, 590);
  const z = lerp(2.5, 2.05, easeOut(prog(t, m - 0.03, 136.1)));
  const intro = t < m - 0.017;
  return (
    <PrintStage t={t} cam={{ zoom: 1, rot: p * -0.7 }} deskColor={ink}>
      <PrintFrame open={1} inner={{ x: intro ? art(980, 0)[0] : x, y, zoom: intro ? 2.6 + (t - 133.6) * 0.5 : z + p * 0.06 }}>
        {!intro && <InkMap map="ink_burst" box={[-960, -540, 1920, 1080]} amount={0.12 + n * 0.035} dot={5} />}
        {/* 右へ：ピンクの横顔 */}
        {[3, 2, 1, 0].map((i) => n > i && <AngelPuppet key={i} parts={{ ...hideAll, pinkBody: { hide: true } }} pink={{ x: 20 + i * 168 + 168 * step(i), y: -i * 26, rot: i * 2.5 }} pinkK={[-10 - i * 8, 6]} />)}
        {/* 左へ：白い顔の黒版だけ */}
        {[3, 2, 1].map((i) => n > i && <div key={i} style={{ transform: `translate(${-88 * (i - 1) - 88 * step(i)}px, ${i * 10}px) rotate(${-i * 2}deg)` }}><AngelPuppet pink={{ hide: true }} parts={{ ...hideAll, whiteFace: {} }} /></div>)}
        <AngelPuppet pink={{ hide: true }} parts={{ wingL: { hide: true }, wingR: { hide: true }, halo: { hide: true }, whiteFace: { rot: -2 } }} whiteK={[-8 + p * 12, 4]} />
      </PrintFrame>
      <Print t={t} at={W.aLittle + D} out={m} x={0} y={394} size={170} stamp={0.02} ghosts={[[7, 6, ink]]}>A LITTLE</Print>
      {[3, 2, 1, 0].map((i) => n > i && <Print key={i} t={t} at={hits[i]} x={-150 + i * 74} y={392 - i * 46} size={270} color={[paper, ink, pink, ink][i]} stamp={0.05} ghosts={i === 0 ? [[9, 9, ink]] : []}>MISPRINT</Print>)}
      <Print t={t} at={134.95} x={-912} y={-400} size={108} align="left" ghosts={[[5, 5, ink]]}>{t < 135.36 ? 'IN YOUR' : 'IN YOUR GRAND DESIGN'}</Print>
    </PrintStage>
  );
};

/** 傷を探すルーペ。覗いたら、向こうから見返されて割れる */
const LoupeBreak: React.FC<CutProps> = ({ t }) => {
  const crack = 137.95;
  const k = easeOut(prog(t, 136.15, 136.75));
  const c = t >= crack - 0.017;
  const f = c ? clamp((t - crack) / 0.8) : 0;
  const p = punch(t, [136.68, crack, 138.07, 138.4], 0.12);
  const s = stepped(t, 136);
  const [lx, ly] = [lerp(1150, 330, k), lerp(-420, -110, k)];
  const R = 270;
  const cracks = [0, 38, 81, 122, 170, 214, 255, 301, 336];
  return (
    <PrintStage t={t} cam={{ zoom: 1.04 + (t - 136.1) * 0.02 + p * 0.03, rot: p * 0.6 }}>
      <PrintFrame open={1}>
        <div style={{ transform: 'translateX(-240px)' }}>
          <AngelPuppet full wings={0.4 + Math.sin(s * 2.4) * 0.06} pink={{ x: 70, rot: Math.sin(s * 2) }} behind={<InkMap map="ink_burst" box={BURST} amount={0.12} />} />
          <Print t={t} at={W.ifIm + D} x={COAT_X} y={84} size={92} stamp={0.02}>{"IF I'M"}</Print>
          <Print t={t} at={W.theFlaw + D - 0.2} x={COAT_X} y={222} size={158} color={pink}>THE FLAW</Print>
          <Print t={t} at={W.masterpiece + D} x={COAT_X} y={372} size={66} stamp={0.03} tracking={0.012}>{t < 137.9 ? 'IN YOUR' : 'IN YOUR MASTERPIECE'}</Print>
        </div>
        {/* 柄 */}
        <div style={{ position: 'absolute', left: lx, top: ly, transform: `rotate(${38 + p * 4}deg)` }}><div style={{ position: 'absolute', left: R, top: -26, width: 620, height: 52, background: ink, border: `6px solid ${paper}`, borderRadius: 26 }} /></div>
        <div style={{ position: 'absolute', left: lx - R, top: ly - R, width: R * 2, height: R * 2, borderRadius: R, overflow: 'hidden', background: pink }}>
          <div style={{ position: 'absolute', left: R, top: R }}><PinkEye w={R * 2} h={R * 2} zoom={5.2} dx={lerp(-70, 0, easeInOut(prog(t, 136.9, 137.3)))} lid={t > 137.55 && t < 137.65 ? 1 : 0} /></div>
          {c && (
            <svg style={{ position: 'absolute', left: 0, top: 0 }} width={R * 2} height={R * 2} viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} fill="none" stroke={paper} strokeWidth={5}>
              {cracks.map((a, i) => { const r = (a * Math.PI) / 180, q = r + 0.16; return <path key={a} d={`M 0 0 L ${Math.cos(q) * R * 0.45} ${Math.sin(q) * R * 0.45} L ${Math.cos(r) * R} ${Math.sin(r) * R} ${i % 2 ? `M ${Math.cos(q) * R * 0.45} ${Math.sin(q) * R * 0.45} L ${Math.cos(r + 0.7) * R * 0.6} ${Math.sin(r + 0.7) * R * 0.6}` : ''}`} />; })}
            </svg>
          )}
        </div>
        <Loupe x={lx} y={ly} r={R} k={1} />
        <svg style={{ position: 'absolute', left: lx, top: ly, width: 1, height: 1, overflow: 'visible' }}><circle r={R} fill="none" stroke={ink} strokeWidth={26} /><circle r={R} fill="none" stroke={paper} strokeWidth={12} /></svg>
        {/* 破片 */}
        {c && f < 1 && Array.from({ length: 16 }, (_, i) => { const a = rand(i) * 6.28, v = 420 + rand(i + 3) * 700; return <svg key={i} style={{ position: 'absolute', left: lx + Math.cos(a) * (120 + v * f), top: ly + Math.sin(a) * (120 + v * f) + 900 * f * f, width: 1, height: 1, overflow: 'visible' }}><path d="M -26 -14 L 30 -30 L 12 34 Z" transform={`rotate(${rand(i + 9) * 360 + f * 500}) scale(${0.6 + rand(i + 5)})`} fill={i % 3 ? paper : pink} stroke={ink} strokeWidth={3} /></svg>; })}
      </PrintFrame>
    </PrintStage>
  );
};

/** 修正ペンが塗りに来るが、もう乗らない。最後はペンごとはじき返す */
const Repel: React.FC<CutProps> = ({ t }) => {
  const a1 = W.dontFix1 + D, b1 = 139.63, a2 = 140.14, b2 = 140.9;
  const s1 = easeInOut(prog(t, a1, b1)), s2 = easeInOut(prog(t, a2, 140.85));
  const p = punch(t, [b1, 140.27, 140.6, b2], 0.13);
  const pushed = t >= b1 - 0.017;
  const gone = easeOut(prog(t, b2 - 0.03, b2 + 0.4));
  const inkK = 0.14 + 0.11 * easeOut(prog(t, b1 - 0.03, b1 + 0.3)) + 0.2 * easeOut(prog(t, b2 - 0.05, b2 + 0.3));
  const second = t >= a2 - 0.05;
  const penK = second ? s2 : s1;
  const px = lerp(760, -120, penK) + gone * 1500, py = (second ? 40 : -150) + Math.sin(penK * 34) * 40 - gone * 900;
  return (
    <PrintStage t={t} cam={{ zoom: 1.04 + p * 0.04 + (t - a1) * 0.02, rot: p * -0.8 }}>
      <PrintFrame open={1}>
        <AngelPuppet
          full
          wings={0.45 + p * 0.25}
          pink={{ x: 60 + (pushed ? 70 : 0) + gone * 70 + p * 20, y: -14, rot: 1.5 + p, scale: 1.02 + gone * 0.05 }}
          pinkK={[p * 20, -8]}
          parts={{ whiteFace: { rot: -3 }, halo: { rot: 6 + p * 8, y: -14 - p * 14 } }}
          behind={<><InkMap map="ink_burst" box={BURST} amount={inkK * 0.9} /><div style={{ transform: `translate(${gone * 900}px, ${gone * -200}px) rotate(${gone * 24}deg)` }}><FluidStroke map="fluid_a" amount={pushed ? s1 * (1 - easeOut(prog(t, b1, b1 + 0.35))) : s1} box={[-60, -420, 1080, 460]} /><FluidStroke map="fluid_b" amount={gone >= 1 ? 0 : s2 * 0.7} box={[-160, -240, 1200, 460]} flip /></div></>}
        />
        <InkMap map="ink_burst" box={[-930, -540, 1920, 1080]} amount={pushed ? (inkK - 0.14) * 0.5 : 0} />
        <FluidPen x={px} y={py} rot={38 + Math.sin(penK * 34) * 7 + gone * 260} scale={1.05} />
        <Print t={t} at={a1} out={a2} x={COAT_X} y={230} size={190} kind="hand" boil rot={-4} stamp={0.03} leading={0.82}>{t < 139.3 ? "Don't" : "Don't\nfix me"}</Print>
        <Print t={t} at={a2} x={COAT_X} y={240} size={230} kind="hand" color={pink} boil rot={-3} stamp={0.05} leading={0.82}>{t < 140.4 ? "DON'T" : "DON'T\nFIX ME"}</Print>
      </PrintFrame>
    </PrintStage>
  );
};

/** 1番は完全静止だった「Let me be」。2番は画面ごと反転させて言い切る */
const LetMe: React.FC<CutProps> = ({ t }) => {
  const p = punch(t, [141.2, 141.41, 141.6], 0.1);
  return (
    <PrintStage t={t} cam={{ zoom: 1.06 + p * 0.05, y: -20 }} deskColor={pink} grain={0.42}>
      <Fill bg={pink} />
      <AngelPuppet full wings={0.6 + p * 0.3} pink={{ hide: true }} parts={{ halo: { y: -p * 20 } }} />
      <Print t={t} at={141.18} x={COAT_X} y={236} size={264} kind="hand" stamp={0.06} rot={-4} leading={0.8} boil>{t < 141.41 ? 'LET' : t < 141.6 ? 'LET ME' : 'LET ME\nBE'}</Print>
    </PrintStage>
  );
};

const Oh1: React.FC<CutProps> = ({ t }) => <HaloCut t={t} hits={W.oh1.map((v) => v + D)} />;
const Oh2: React.FC<CutProps> = ({ t }) => <HaloCut t={t} hits={W.oh2.map((v) => v + D)} second />;

/** 紙の外まで開ききった翼で、校正台ごと覆う */
const Beautiful2: React.FC<CutProps> = ({ t }) => {
  const low = level(t, 'low');
  const p = punch(t, [143.0, 143.42, 143.73], 0.13);
  const s = stepped(t, 143, 15);
  return (
    <PrintStage t={t} cam={{ zoom: 0.6 + (t - 143) * 0.02 + p * 0.016, y: -70, rot: 2 }} deskColor="#252424" screen={(
      <div style={{ position: 'absolute', left: 960, top: 540 }}>
        <Print t={t} at={142.86} x={-700} y={230} size={120} kind="hand" stamp={0} boil rot={-6}>{"I'm"}</Print>
        <Print t={t} at={143.0} x={0} y={236} size={196} ghosts={[[-9, 7, pink], [7, 7, ink]]}>BEAUTIFULLY</Print>
        <Print t={t} at={143.71} x={60} y={422} size={196} color={pink} rot={-2} ghosts={[[8, 8, ink]]}>WRO<span style={{ display: 'inline-block', transform: 'scaleX(-1)', color: paper }}>N</span>G</Print>
      </div>
    )}>
      <Table shake={p * 30} />
      <InkMap map="ink_burst" box={[-1950, -1080, 3840, 2160]} amount={0.3 + low * 0.05} dot={16} />
      <div style={{ transform: 'scale(1.5) translateY(-20px)' }}><AngelPuppet full wings={0.55 + low * 0.4 + Math.sin(s * 3) * 0.04} pink={{ x: 184 + low * 18, y: -14, rot: 2.6, scale: 1.05 }} pinkK={[p * 16, -5]} parts={{ whiteFace: { rot: -4 }, halo: { rot: 9 + low * 6, y: -20 - low * 16 } }} /></div>
      <Feathers t={t} from={142.4} n={22} />
    </PrintStage>
  );
};

/** 言い切った頭上に、検品プレスの影が降りてくる */
const Shadow: React.FC<CutProps> = ({ t }) => {
  const roll = t < 146.88;
  const n = Math.floor((t - 145.63) / (60 / 95 / 4));
  const p = roll ? punch(t, Array.from({ length: 9 }, (_, i) => 145.63 + i * 0.158), 0.06) : punch(t, [146.89, 147.52], 0.16);
  const low = level(t, 'low');
  const dark = easeIn(prog(t, 146.9, 148.72));
  const [jx, jy] = jitter(t, dark * 9, 4);
  return (
    <PrintStage t={t} cam={{ zoom: 1.06 + p * 0.03 - dark * 0.03, x: jx, y: jy - 20, rot: roll ? (n % 2 ? 0.5 : -0.5) : 0 }}>
      <PrintFrame open={1}>
        <AngelPuppet full wings={roll ? 0.3 + (n % 2) * 0.3 : 0.8 - dark * 0.9} pink={{ x: 190 - dark * 60, y: -14, rot: 2.6, scale: 1.05 }} pinkK={[p * 16, -4]} parts={{ whiteFace: { rot: -4 }, halo: { rot: 12 + dark * 10, y: -26 + dark * 40 } }} behind={<InkMap map="ink_burst" box={BURST} amount={0.3 + low * 0.04} />} />
        <svg style={{ position: 'absolute', left: -1000, top: -600, width: 2000, height: 1200, overflow: 'visible' }} viewBox="-1000 -600 2000 1200">
          {Array.from({ length: 18 }, (_, i) => { const s = stepped(t, 145.6, 15) - 145.6; return <Feather key={i} x={(rand(i) - 0.5) * 1900} y={-500 + rand(i + 3) * 700 + s * 140} rot={rand(i + 7) * 360 + s * 40} sx={1.2 * (0.3 + 0.7 * Math.abs(Math.cos(s * 2 + i)))} sy={1.2} color={i % 2 ? paper : ink} />; })}
        </svg>
        <Print t={t} at={145.63} out={146.88} x={COAT_X} y={220} size={210} ghosts={[[-9, 7, pink]]} leading={1.0}>{t < 146.2 ? "THAT'S" : "THAT'S\nWHERE"}</Print>
        <Print t={t} at={146.89} x={COAT_X} y={220} size={270} kind="hand" stamp={0.05} boil rot={-3} leading={0.8}>{t < 147.3 ? 'I' : 'I\nbelong'}</Print>
      </PrintFrame>
      {dark > 0 && <div style={{ position: 'absolute', left: -1100, top: -700, width: 2200, height: 160 + dark * 1150, background: `linear-gradient(180deg, ${ink} 60%, rgba(20,17,19,.82) 88%, transparent)` }} />}
    </PrintStage>
  );
};

export const CHORUS2_CUTS: Cut[] = [
  { from: W.correct + D, name: '印をかわす', view: Dodge },
  { from: 116.48, name: 'なぞり書き', view: Trace },
  { from: 50.86 + D, name: 'PERFECTを崩す', view: Perfect2 },
  { from: 53.47 + D, name: '奥の片目', view: Peep },
  { from: 58.15 + D, name: '箱を歪める', view: Warp },
  { from: 62.13 + D, name: '箱が飛ぶ', view: BoxBurst },
  { from: 63.6 + D, name: '校正台', view: WideOpen },
  { from: 65.4 + D, name: '意図的な版ズレ', view: Offset },
  { from: 67.95 + D, name: 'ルーペが割れる', view: LoupeBreak },
  { from: 70.58 + D, name: '修正をはじく', view: Repel },
  { from: 141.18, name: 'LET ME BE 反転', view: LetMe },
  { from: 73.62 + D, name: '光輪', view: Oh1 },
  { from: 142.84, name: '翼が台を覆う', view: Beautiful2 },
  { from: 76.17 + D, name: '光輪2', view: Oh2 },
  { from: 145.6, name: 'プレスの影', view: Shadow },
];

import React from 'react';
import { AbsoluteFill, Audio, Composition, useCurrentFrame } from 'remotion';
import { PrintAssets } from './LyricPrint';
import { asset, PALETTE } from './PrintStage';
import { CUT_VIEW, NijuMensoCompositions } from './Proto';
import { BREAKDOWN_CUTS } from './SecBreakdown';
import { BRIDGE_CUTS } from './SecBridge';
import { CHORUS2_CUTS } from './SecChorus2';
import { FINAL_CUTS } from './SecFinal';
import { INTRO_CUTS } from './SecIntro';
import { OUTRO_CUTS } from './SecOutro';
import { VERSE2_CUTS } from './SecVerse2';
import { CUTS, FPS, SONG_LEN, visualTime } from './timeline';
import type { Cut } from './types';

// 『二重面相』フルMV（0:00〜4:18.04）。フレーム番号＝曲の時刻。どのカットも「曲の秒 t」だけで絵が決まるので、
// 区間だけ・1枚だけを書き出しても必ず同じ絵になる。

export const FULL_FRAMES = Math.round(SONG_LEN * FPS);

/** Pre-Chorus 1 と Chorus 1 は検証プロトタイプ（Proto.tsx）のカットをそのまま使う */
const CHORUS1_CUTS: Cut[] = CUTS.filter((c) => c.from > 45.5 && c.from < 78.6).map((c) => ({ from: c.from, name: c.id, view: CUT_VIEW[c.id] }));

export const ALL_CUTS: Cut[] = [...INTRO_CUTS, ...CHORUS1_CUTS, ...VERSE2_CUTS, ...CHORUS2_CUTS, ...BREAKDOWN_CUTS, ...BRIDGE_CUTS, ...FINAL_CUTS, ...OUTRO_CUTS];

export const NijuMenso: React.FC = () => {
  const t = visualTime(useCurrentFrame() / FPS);
  let cut = ALL_CUTS[0];
  for (const c of ALL_CUTS) if (t + 0.5 / FPS >= c.from) cut = c;
  const View = cut.view;
  return (
    <AbsoluteFill style={{ background: PALETTE.ink }}>
      <View t={t} />
      <PrintAssets />
      <Audio src={asset('audio.wav')} />
    </AbsoluteFill>
  );
};

export const NijuMensoFullCompositions: React.FC = () => (
  <>
    <Composition id="NijuMenso" component={NijuMenso} durationInFrames={FULL_FRAMES} fps={FPS} width={1920} height={1080} />
    <NijuMensoCompositions />
  </>
);

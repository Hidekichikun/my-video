import { Composition, registerRoot } from 'remotion';
import { Kotonoha, KOTONOHA_MV_DURATION, KOTONOHA_MV_FPS } from '.';

// 本編の書き出し専用の入口。Root.tsx を通すと他作品のフォントまで読みに行くため、この作品だけを登録する
registerRoot(() => (
  <Composition
    id="Kotonoha"
    component={Kotonoha}
    durationInFrames={KOTONOHA_MV_DURATION}
    fps={KOTONOHA_MV_FPS}
    width={1920}
    height={1080}
  />
));

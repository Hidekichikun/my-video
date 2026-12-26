import { registerRoot } from 'remotion';
import { NijuMensoFullCompositions } from './FullMV';

// 書き出し専用の入口。Root.tsx を通すと他作品のフォントまで読みに行くため、この作品だけを登録する。
// Tailwind は使わない（public と photo を全部走査して、束ねるだけで何分もかかるため）
registerRoot(NijuMensoFullCompositions);

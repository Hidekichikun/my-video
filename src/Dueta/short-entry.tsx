import { registerRoot, Composition } from 'remotion';
import { DuetaShort, DUETA_SHORT_FRAMES } from './Short';

// DUETA ショートだけを書き出すための入口（public 全体のコピーを避ける）
const Entry = () => <Composition id="DuetaShort" component={DuetaShort} durationInFrames={DUETA_SHORT_FRAMES} fps={30} width={1080} height={1920} />;

registerRoot(Entry);

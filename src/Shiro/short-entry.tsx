import { registerRoot, Composition } from 'remotion';
import { ShiroShort, SHIRO_SHORT_CUTS, shiroShortFrames } from './Short';

// 白 先行ショートだけを書き出すための入口（scripts/render_shiro_short.cjs から使う）
const ShiroShortEntry = () => (
  <>
    {Object.entries(SHIRO_SHORT_CUTS).map(([k, p]) => (
      <Composition key={k} id={`ShiroShort-${k}`} component={ShiroShort} defaultProps={p} durationInFrames={shiroShortFrames(p)} fps={30} width={1080} height={1920} />
    ))}
  </>
);

registerRoot(ShiroShortEntry);

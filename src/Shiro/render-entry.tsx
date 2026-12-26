import { registerRoot, Composition } from 'remotion';
import { Shiro, SHIRO_DURATION } from './index';

const ShiroEntry = () => (
  <Composition
    id="Shiro"
    component={Shiro}
    durationInFrames={SHIRO_DURATION}
    fps={30}
    width={1920}
    height={1080}
  />
);

registerRoot(ShiroEntry);

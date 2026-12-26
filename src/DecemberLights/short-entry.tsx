import { registerRoot, Composition } from 'remotion';
import { DecemberLightsShort, DL_SHORT_RELEASE, dlShortFrames } from './ShortRelease';

const DecemberLightsShortEntry = () => (
  <Composition
    id="DecemberLightsShort-release"
    component={DecemberLightsShort}
    defaultProps={DL_SHORT_RELEASE}
    durationInFrames={dlShortFrames(DL_SHORT_RELEASE)}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(DecemberLightsShortEntry);

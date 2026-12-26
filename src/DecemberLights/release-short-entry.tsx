import { registerRoot, Composition } from 'remotion';
import { DecemberLightsReleaseShort, DL_SHORT_RELEASE, dlShortFrames } from './ReleaseShort';

const DecemberLightsReleaseShortEntry = () => (
  <>
    <Composition
      id="DecemberLightsShort-release"
      component={DecemberLightsReleaseShort}
      defaultProps={DL_SHORT_RELEASE}
      durationInFrames={dlShortFrames(DL_SHORT_RELEASE)}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="DecemberLightsShort-suno"
      component={DecemberLightsReleaseShort}
      defaultProps={{ ...DL_SHORT_RELEASE, textless: true }}
      durationInFrames={dlShortFrames(DL_SHORT_RELEASE)}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(DecemberLightsReleaseShortEntry);

// December Lights フル尺MV＋縦ショート3本だけを登録する軽量エントリ（高速書き出し用）
//   node scripts/render_december_lights_full.cjs still|shorts|full
import { Composition, registerRoot } from "remotion";
import { DecemberLightsFull } from "./FullMV";
import { DecemberLightsShortV } from "./Short";
import { FPS, FULL_FRAMES, FULL_H, FULL_W, SHORTS, SHORT_H, SHORT_W, shortFrames } from "./fullData";

const DecemberLightsFullRoot = () => (
  <>
    <Composition id="DecemberLights" component={DecemberLightsFull} durationInFrames={FULL_FRAMES} fps={FPS} width={FULL_W} height={FULL_H} />
    {SHORTS.map((p) => (
      <Composition
        key={p.id}
        id={`DecemberLightsShort-${p.id}`}
        component={DecemberLightsShortV}
        defaultProps={p}
        durationInFrames={shortFrames(p)}
        fps={FPS}
        width={SHORT_W}
        height={SHORT_H}
      />
    ))}
  </>
);

registerRoot(DecemberLightsFullRoot);

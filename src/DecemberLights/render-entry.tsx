import { Composition, registerRoot } from "remotion";
import { DECEMBER_LIGHTS_PROTO_DURATION, DecemberLightsProto } from "./index";

const ProtoRoot = () => (
  <Composition
    id="DecemberLightsProto"
    component={DecemberLightsProto}
    durationInFrames={DECEMBER_LIGHTS_PROTO_DURATION}
    fps={30}
    width={1920}
    height={1080}
  />
);

registerRoot(ProtoRoot);

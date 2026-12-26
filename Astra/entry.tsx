import React from "react";
import { Composition, registerRoot } from "remotion";
import { ImNotThatStrong, IM_NOT_THAT_STRONG_DURATION } from "./ImNotThatStrong";
const Astra: React.FC = () => <Composition id="ImNotThatStrong-Astra" component={ImNotThatStrong} durationInFrames={IM_NOT_THAT_STRONG_DURATION} width={1920} height={1080} fps={30}/>;
registerRoot(Astra);


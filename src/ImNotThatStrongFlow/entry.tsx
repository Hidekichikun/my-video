import { Composition, registerRoot } from "remotion";
import { ImNotThatStrongFlow, IM_NOT_THAT_STRONG_FLOW_DURATION } from ".";

// 書き出し専用の入口。Root.tsx を通すと他作品のフォントまで読みに行って止まるため、この作品だけを登録する
registerRoot(() => (
  <Composition
    id="ImNotThatStrongFlow"
    component={ImNotThatStrongFlow}
    durationInFrames={IM_NOT_THAT_STRONG_FLOW_DURATION}
    fps={60}
    width={1920}
    height={1080}
  />
));

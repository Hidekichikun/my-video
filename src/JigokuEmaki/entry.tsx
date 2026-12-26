import { Composition, registerRoot } from "remotion";
import { JigokuEmaki, JIGOKU_EMAKI_DURATION, PAPER_H, PaperTexture } from ".";

// 書き出し専用の入口。Root.tsx の全作品を読み込まないので速い
registerRoot(() => (
  <>
    <Composition id="JigokuEmaki" component={JigokuEmaki} durationInFrames={JIGOKU_EMAKI_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="JigokuPaper" component={PaperTexture} durationInFrames={1} fps={30} width={1920} height={PAPER_H} />
  </>
));

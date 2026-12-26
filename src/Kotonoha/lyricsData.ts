import { Easing, interpolate } from 'remotion';
import type {
  KotonohaLyricLine,
  KotonohaSectionId,
  KotonohaSectionTiming,
  LyricStyle,
} from './types';

// Seconds in the temporary WAV. The three short rests mark visual cuts on vocal pickups.
const boundaries: [KotonohaSectionId, number, string][] = [
  ['intro_koto', 0.00, '琴の序奏'],
  ['intro_vocal', 3.34, '序歌'],
  ['instrumental_1', 17.28, '間奏'],
  ['verse_1', 43.12, '一番 Aメロ'],
  ['pre_chorus_1', 77.12, '一番 Bメロ'],
  ['silence_1', 87.04, '一番 息継ぎ'],
  ['chorus_1', 87.26, '一番 サビ'],
  ['post_chorus', 122.76, '返し歌'],
  ['verse_2', 138.92, '二番 Aメロ'],
  ['pre_chorus_2', 164.20, '二番 Bメロ'],
  ['silence_2', 174.16, '二番 息継ぎ'],
  ['chorus_2', 174.40, '二番 サビ'],
  ['instrumental_break', 209.54, '琴と重低音'],
  ['breakdown', 217.36, 'ブレイクダウン'],
  ['bridge', 255.62, '独唱'],
  ['silence_3', 279.00, '静寂'],
  ['final_chorus', 279.24, 'ラスサビ'],
  ['extended_final_chorus', 316.48, '大サビ'],
  ['outro', 359.82, '終歌と余韻'],
];

export const KOTONOHA_SECTIONS: KotonohaSectionTiming[] = boundaries.map(
  ([id, start, label], i) => ({ id, start, end: boundaries[i + 1]?.[1] ?? 387, label }),
);

export const getSectionAt = (timeSec: number): KotonohaSectionId =>
  KOTONOHA_SECTIONS.find(({ end }) => timeSec < end)?.id ?? 'outro';

// Use the same ease on each interval so the slope is zero on both sides of a cut.
const intensityKeys = [
  [0, 0.04], [3.34, 0.09], [15.12, 0.18], [17.28, 0.14], [17.72, 0.46],
  [42.6, 0.39], [43.12, 0.24], [60.18, 0.32], [77.12, 0.46],
  [85.66, 0.71], [86.88, 0.76], [87.04, 0], [87.26, 0], [87.58, 0.85],
  [103.38, 0.76], [109.08, 0.85], [122.4, 0.85], [122.98, 0.19],
  [129.38, 0.21], [129.76, 0.51], [138.92, 0.32], [155.7, 0.4],
  [164.2, 0.52], [172.54, 0.76], [174.02, 0.8], [174.16, 0], [174.4, 0],
  [174.74, 0.92], [190.48, 0.82], [196.08, 0.92], [209.54, 0.92],
  [214, 0.57], [217.16, 0.4], [217.5, 0.95], [227.86, 0.75], [230.16, 0.95],
  [237.4, 0.95], [238.42, 0.16], [239.16, 0.92], [255.36, 0.88],
  [256.78, 0.12], [272.6, 0.12], [278.76, 0.19], [279, 0], [279.24, 0],
  [279.74, 1], [295.02, 0.88], [301, 1], [307.64, 1], [308.28, 0.67],
  [309.6, 1], [315.84, 1], [316.3, 0.18], [316.62, 1], [334.84, 1],
  [341.92, 0.56], [350.62, 0.69], [355.94, 1], [356.7, 0.87],
  [359.82, 0.15], [371.28, 0.15], [374.8, 0.06], [384.85, 0], [387, 0],
];
const times = intensityKeys.map(([t]) => t);
const levels = intensityKeys.map(([, level]) => level);

export const getIntensityAt = (timeSec: number): number =>
  interpolate(timeSec, times, levels, {
    easing: Easing.inOut(Easing.sin),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

type Position = NonNullable<KotonohaLyricLine['position']>;
type Column = { position: 'left' | 'right'; x: number; y: number; linger: boolean };
type StagedLine = KotonohaLyricLine & Partial<Pick<Column, 'x' | 'y' | 'linger'>>;

// Optical centres in percent. Each couplet reads from the outer/right column
// to its neighbour on the left. Linger only affects the ink after the cue ends.
const column = (x: number, y: number, linger = false): Column => ({
  position: x < 50 ? 'left' : 'right', x, y, linger,
});

type Cue = [
  start: number,
  text: string,
  placement: Position | Column,
  accent?: string,
  end?: number,
];

// Use explicit releases for instrumental gaps and for the two overlapping closing phrases.
const stanza = (
  section: KotonohaSectionId,
  style: LyricStyle,
  cues: Cue[],
): StagedLine[] => {
  const sectionEnd = KOTONOHA_SECTIONS.find(({ id }) => id === section)!.end;
  return cues.map(([start, text, placement, accent, end], i) => {
    const layout = typeof placement === 'string' ? { position: placement } : placement;
    return {
      id: `${section}-${i + 1}`,
      start,
      end: end ?? cues[i + 1]?.[0] ?? sectionEnd,
      text,
      section,
      style: /^[A-Za-z]/.test(text) ? 'english_echo' : style,
      orientation:
        layout.position === 'left' || layout.position === 'right' || style === 'outro_solitary'
          ? 'vertical'
          : 'horizontal',
      ...layout,
      accent,
    };
  });
};

export const KOTONOHA_LYRICS: StagedLine[] = [
  ...stanza('intro_vocal', 'whisper_vertical', [
    [3.34, '咲いてはならぬ', 'right', '咲'],
    [7.62, '散ってもならぬ', 'left', '散'],
    [12.08, 'お月様さえ', 'right', '月'],
    [15.12, '沈むのに', 'left'],
  ]),
  ...stanza('verse_1', 'verse_restrained', [
    [43.12, '紅をひとつ　唇に', column(82, 44, true), '紅'],
    [47.48, '言の葉ひとつ　胸の奥', column(74, 54), '言の葉'],
    [51.62, '乱れぬように　乱さぬように', column(22, 47)],
    [55.80, '教わるままに　微笑んだ', column(17, 53), '微笑んだ'],
    [60.18, '白い指先　重ね合わせ', column(76, 45), '白'],
    [64.36, '何を祈ればよいのでしょう', 'lower', '祈'],
    [68.70, 'あの日覚えた　この笑みが', column(24, 48, true), '笑み'],
    [72.58, 'どうにも上手に　ほどけない', column(16, 52), 'ほどけない'],
  ]),
  ...stanza('pre_chorus_1', 'pre_hypnotic', [
    [77.12, 'ゆらり　ゆらり', column(82, 41, true)],
    [78.18, '灯りが揺れる', column(73, 56), '灯'],
    [79.24, 'ひらり　ひらり', column(26, 43, true)],
    [80.30, '花びらひとつ', column(17, 58), '花'],
    [81.42, '飲み込んだ言葉ばかりが', 'right', '言葉'],
    [83.42, '喉の奥で', 'left', '喉'],
    [85.66, '咲いている', 'right', '咲'],
  ]),
  ...stanza('chorus_1', 'chorus_release', [
    [87.26, '散らないで', 'center', '散'],
    [89.56, '嗚呼　まだ何も', 'right', '嗚呼'],
    [91.66, '言えていないのに', 'left', '言'],
    [95.04, '残酷なほど鮮やかに', 'lower', '鮮やか'],
    [99.28, '世界は春を迎える', 'right', '春'],
    [103.38, "Don't bury me alive", 'lower', 'alive'],
    [105.08, 'この唇を縫い合わせても', 'left', '唇'],
    [107.14, '心までは', 'right', '心'],
    [108.00, '黙らせないで', 'lower', '黙'],
    [109.08, '幾千の夜を越えてなお', 'left', '夜'],
    [111.20, 'あなたに届かぬ声がある', 'lower', '声'],
    [114.02, 'さようならさえ許されず', 'right', 'さようなら'],
    [117.82, 'またひとつ　花を葬る', 'lower', '葬る'],
  ]),
  ...stanza('post_chorus', 'whisper_vertical', [
    [122.76, '咲いてはならぬ', 'right', '咲'],
    [127.40, '散ってもならぬ', 'left', '散', 130.12],
  ]),
  ...stanza('verse_2', 'verse_restrained', [
    [138.92, '絹をひとひら　身に纏い', column(25, 45, true), '絹'],
    [143.04, '嘘をひとひら　胸に縫う', column(17, 54), '嘘'],
    [147.18, '望まぬように　望ませぬように', column(79, 47)],
    [151.32, '覚えたままに　頷いた', column(74, 53), '頷いた'],
    [155.70, '優しい人と呼ばれるたび', column(25, 48, true), '優しい人'],
    [157.86, '何かが静かに死んでゆく', column(17, 53), '死んでゆく'],
    [159.98, '綺麗に並べた言の葉は', column(78, 48), '言の葉'],
    [162.00, 'どれも私の声じゃない', 'lower', '私の声'],
  ]),
  ...stanza('pre_chorus_2', 'pre_hypnotic', [
    [164.20, 'くるり　くるり', column(26, 42, true)],
    [165.26, '季節は巡る', column(17, 55), '巡'],
    [166.34, 'ぽたり　ぽたり', column(82, 42, true)],
    [167.40, '紅が滴る', column(73, 59), '紅'],
    [168.44, '飲み込んだ願いばかりが', 'left', '願い'],
    [170.46, '胸の奥で', 'right', '胸'],
    [172.54, '腐ってゆく', 'left', '腐ってゆく'],
  ]),
  ...stanza('chorus_2', 'chorus_release', [
    [174.40, '消えないで', 'center', '消'],
    [176.64, '嗚呼　もう少し', 'left', '嗚呼'],
    [178.70, '夢を見させて', 'right', '夢'],
    [181.86, '眩しいほどに咲き誇る', 'lower', '咲き誇る'],
    [186.30, 'あの花が憎らしい', 'left', '憎'],
    [190.48, 'Am I still alive?', 'lower', 'alive'],
    [192.18, '誰かの望む私のために', 'right', '私'],
    [194.14, 'いくつの私を', 'left', '私'],
    [195.20, '殺したでしょう', 'lower', '殺した'],
    [196.08, '幾千の花を手向けても', 'right', '花'],
    [198.20, 'ひとつも願いは眠れずに', 'lower', '願い'],
    [201.04, '美しいと褒められるたび', 'left', '美しい'],
    [205.00, 'またひとり　私を葬る', 'lower', '葬る'],
  ]),
  ...stanza('breakdown', 'breakdown_glitch', [
    [217.36, '誰のため', 'right', '誰'],
    [218.14, '誰のため', 'left', '誰'],
    [218.96, 'その笑みは', 'lower', '笑み'],
    [219.82, '誰のため', 'center', '誰'],
    [220.64, '口を閉じて', 'right', '口'],
    [222.76, '息を殺して', 'left', '息'],
    [224.50, 'それでも綺麗で', 'lower', '綺麗'],
    [227.86, 'いろというの？', 'center', '？'],
    [230.16, '咲くな　散るな', 'upper', '散るな'],
    [231.18, '泣くな　乞うな', 'lower', '乞うな'],
    [232.60, '嗚呼　それならば', 'right', '嗚呼'],
    [234.14, '何故に私を', 'left', '私'],
    [237.52, '咲かせたの', 'center', '咲', 241.80],
  ]),
  ...stanza('bridge', 'bridge_fragile', [
    [255.62, 'お月様さえ', column(78, 41)],
    [259.64, '沈むのに', column(72, 56)],
    [263.82, 'お花でさえも', column(25, 43)],
    [267.94, '散れるのに', column(19, 57)],
    [272.60, 'ねえ', column(80, 45)],
    [274.52, '私だけが', column(76, 51)],
    [277.64, 'どうして', column(72, 58)],
  ]),
  ...stanza('final_chorus', 'climax_blaze', [
    [279.24, '散らないで', 'center', '散'],
    [281.52, '嗚呼　まだ何も', 'right', '嗚呼'],
    [283.56, '言えていないのに', 'left', '言'],
    [286.94, '溢れる涙の向こうで', 'lower', '涙'],
    [291.22, '世界は春を迎える', 'right', '春'],
    [295.02, "I'm still alive", 'lower', 'alive'],
    [297.02, '張り裂けそうなこの胸の奥', 'left', '胸'],
    [299.02, '確かに今も', 'right', '今'],
    [299.92, '聴こえている', 'lower', '聴'],
    [301.00, '幾千の夜を引き裂いて', 'right', '引き裂いて'],
    [303.10, '生まれたままの声で今', 'lower', '声'],
    [306.52, 'たったひとつの願いを', 'left', '願い', 315.94],
  ]),
  ...stanza('extended_final_chorus', 'climax_blaze', [
    [316.48, '咲き誇れ', 'center', '咲'],
    [318.20, 'たとえ誰にも望まれずとも', 'lower', '誰'],
    [320.20, 'この身が醜く朽ち果てようとも', 'right', '朽ち果て'],
    [325.12, '一度くらいは', 'left', '一度'],
    [327.30, 'この命を', 'right', '命'],
    [329.44, '私のために使わせて', 'lower', '私のために'],
    [333.44, '愛されるために殺してきた', 'lower', '殺して'],
    [337.90, 'あの日の私を抱きしめて', 'lower', '抱きしめて'],
    [341.92, 'さようなら', 'center'],
    [344.72, '美しくあれと願われた', 'left', '美しく'],
    [350.62, '私を今日は', 'lower', '私', 356.62],
    [353.36, '私が葬る', 'lower', '葬る'],
  ]),
  ...stanza('outro', 'outro_solitary', [
    [359.82, '咲いてもよいの', 'right', '咲'],
    [363.90, '散ってもよいの', 'left', '散'],
    [368.22, 'お月様さえ', 'right', '月'],
    [371.28, '沈むもの', 'left', undefined, 374.80],
  ]),
];

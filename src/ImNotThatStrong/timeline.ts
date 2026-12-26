export type SectionId =
  | "intro"
  | "verse1"
  | "pre1"
  | "chorus1"
  | "interlude"
  | "verse2"
  | "pre2"
  | "chorus2"
  | "bridge"
  | "lastChorus"
  | "outro";

export interface SectionSpec {
  id: SectionId;
  start: number;
  end: number;
  /** カメラの基準ズーム (1.0 = 女神全身が1080pxに収まる基準) */
  camScaleStart: number;
  camScaleEnd: number;
  /** カメラのYオフセット (px, +で上＝顔寄り、-で下) */
  camYStart: number;
  camYEnd: number;
  /** 翼の開き (0..1) */
  wingSpread: number;
  /** 羽ばたきの強さ (0..1) */
  wingFlap: number;
  /** 腕の手振り身振り強度 (0..1) */
  armGesture: number;
  /** 風の強さ (0..1) */
  wind: number;
  /** マゼンタ逆光強度 (0..1) */
  magentaGlow: number;
  /** 夜明け温光強度 (0..1) */
  dawnGlow: number;
  /** グリッチ強度 (0..1) */
  glitch: number;
  /** 黒い羽根パーティクル密度 (0..1) */
  feathers: number;
  /** 目を閉じるモード（Bridgeの静寂など） */
  closeEyes?: boolean;
}

export const SECTIONS: SectionSpec[] = [
  {
    id: "intro",
    start: 0.0,
    end: 15.2,
    camScaleStart: 0.96,
    camScaleEnd: 1.06,
    camYStart: 0,
    camYEnd: 24,
    wingSpread: 0.25,
    wingFlap: 0.4,
    armGesture: 0.15,
    wind: 0.45,
    magentaGlow: 0.45,
    dawnGlow: 0,
    glitch: 0.65,
    feathers: 0.35,
  },
  {
    id: "verse1",
    start: 15.2,
    end: 28.68,
    camScaleStart: 1.15,
    camScaleEnd: 1.32,
    camYStart: 60,
    camYEnd: 115,
    wingSpread: 0.12,
    wingFlap: 0.18,
    armGesture: 0.15,
    wind: 0.28,
    magentaGlow: 0.2,
    dawnGlow: 0,
    glitch: 0.08,
    feathers: 0.18,
  },
  {
    id: "pre1",
    start: 28.68,
    end: 35.28,
    camScaleStart: 1.42,
    camScaleEnd: 1.65,
    camYStart: 165,
    camYEnd: 220,
    wingSpread: 0.22,
    wingFlap: 0.3,
    armGesture: 0.3,
    wind: 0.4,
    magentaGlow: 0.4,
    dawnGlow: 0,
    glitch: 0.12,
    feathers: 0.25,
  },
  {
    id: "chorus1",
    start: 35.28,
    end: 62.88,
    camScaleStart: 1.08,
    camScaleEnd: 1.24,
    camYStart: 25,
    camYEnd: 80,
    wingSpread: 0.88,
    wingFlap: 0.9,
    armGesture: 0.9,
    wind: 0.9,
    magentaGlow: 0.92,
    dawnGlow: 0,
    glitch: 0.32,
    feathers: 0.9,
  },
  {
    id: "interlude",
    start: 62.88,
    end: 69.68,
    camScaleStart: 1.02,
    camScaleEnd: 1.14,
    camYStart: 10,
    camYEnd: 40,
    wingSpread: 0.55,
    wingFlap: 0.65,
    armGesture: 0.45,
    wind: 0.7,
    magentaGlow: 0.75,
    dawnGlow: 0,
    glitch: 0.75,
    feathers: 0.65,
  },
  {
    id: "verse2",
    start: 69.68,
    end: 82.78,
    camScaleStart: 1.2,
    camScaleEnd: 1.38,
    camYStart: 85,
    camYEnd: 145,
    wingSpread: 0.16,
    wingFlap: 0.22,
    armGesture: 0.22,
    wind: 0.35,
    magentaGlow: 0.25,
    dawnGlow: 0,
    glitch: 0.1,
    feathers: 0.22,
  },
  {
    id: "pre2",
    start: 82.78,
    end: 89.38,
    camScaleStart: 1.48,
    camScaleEnd: 1.72,
    camYStart: 185,
    camYEnd: 240,
    wingSpread: 0.3,
    wingFlap: 0.38,
    armGesture: 0.38,
    wind: 0.5,
    magentaGlow: 0.5,
    dawnGlow: 0,
    glitch: 0.16,
    feathers: 0.35,
  },
  {
    id: "chorus2",
    start: 89.38,
    end: 118.88,
    camScaleStart: 1.06,
    camScaleEnd: 1.28,
    camYStart: 20,
    camYEnd: 95,
    wingSpread: 0.94,
    wingFlap: 0.95,
    armGesture: 0.95,
    wind: 0.96,
    magentaGlow: 0.98,
    dawnGlow: 0.08,
    glitch: 0.38,
    feathers: 0.95,
  },
  {
    id: "bridge",
    start: 118.88,
    end: 134.58,
    camScaleStart: 1.58,
    camScaleEnd: 1.82,
    camYStart: 215,
    camYEnd: 265,
    wingSpread: 0.04,
    wingFlap: 0.08,
    armGesture: 0.12,
    wind: 0.18,
    magentaGlow: 0.15,
    dawnGlow: 0.22,
    glitch: 0.05,
    feathers: 0.15,
    closeEyes: true,
  },
  {
    id: "lastChorus",
    start: 134.58,
    end: 164.28,
    camScaleStart: 1.02,
    camScaleEnd: 1.22,
    camYStart: 10,
    camYEnd: 65,
    wingSpread: 1.0,
    wingFlap: 1.0,
    armGesture: 1.0,
    wind: 1.0,
    magentaGlow: 0.85,
    dawnGlow: 0.88,
    glitch: 0.3,
    feathers: 1.0,
  },
  {
    id: "outro",
    start: 164.28,
    end: 171.6,
    camScaleStart: 1.08,
    camScaleEnd: 0.96,
    camYStart: 30,
    camYEnd: -10,
    wingSpread: 0.6,
    wingFlap: 0.45,
    armGesture: 0.25,
    wind: 0.55,
    magentaGlow: 0.55,
    dawnGlow: 0.5,
    glitch: 0.45,
    feathers: 0.5,
  },
];

/** サビ・ブレイクなど「ズドン！」の衝撃を入れる秒数（STRONGのジャストダウンビートに同期） */
export const IMPACT_TIMES = [
  11.8, // イントロ重厚リフ突入
  36.65, // Chorus 1: STRONG 降臨！
  50.51, // Chorus 1 後半
  62.88, // 間奏リフ
  90.53, // Chorus 2: STRONG 降臨！（修正済み）
  104.43, // Chorus 2 後半
  134.24, // ブレイク：I'M（巨大文字）
  134.68, // ブレイク：NOT
  135.11, // ブレイク：THAT
  135.8, // Last Chorus: STRONG 白い神降臨！
  149.59, // Last Chorus 後半
  164.28, // アウトロリフ
];

export interface LyricLine {
  start: number;
  end: number;
  text: string;
  emphasis?: "hook" | "big" | "quiet";
  isEnglish?: boolean;
  /** 大きくする言葉（行の中の一部） */
  accent?: string;
  /** 小細工を固定したいとき（省略時は行ごとにランダム） */
  trick?: "drop" | "invert" | "rescramble" | "shift" | "none";
  /** サビの2句目以降の歌い出し（曲頭からの秒数、空白区切り、I know は1句） */
  phraseAt?: number[];
  /** ブレイクの巨大文字演出で代わりに見せるので、通常の歌詞は出さない */
  slam?: boolean;
}

export const LYRICS: LyricLine[] = [
  // Verse 1
  { start: 15.2, end: 18.3, text: "既読のまま 閉じた画面", accent: "既読" },
  { start: 18.35, end: 21.48, text: "「元気？」の返事 また明日" },
  { start: 21.52, end: 24.98, text: "いつもの道を わざと遠回り", accent: "遠回り" },
  { start: 25.02, end: 28.6, text: "まっすぐ帰る 気になれなくて" },

  // Pre-Chorus 1
  { start: 28.68, end: 32.3, text: "わかってんのに わかってんのに", trick: "rescramble", emphasis: "quiet" },
  { start: 32.38, end: 35.15, text: "平気なふりが やめられない", accent: "平気なふり", emphasis: "big" },

  // Chorus 1
  { start: 35.35, end: 38.05, phraseAt: [35.63, 36.07, 36.65, 37.18], text: "I'm not that strong, I know", emphasis: "hook", isEnglish: true },
  { start: 38.08, end: 42.37, phraseAt: [38.93, 39.56], text: "ほんとは ずっと 弱いまま", accent: "弱いまま", emphasis: "big" },
  { start: 42.4, end: 46.05, phraseAt: [43.29], text: "ひとりで 平気な顔して", accent: "ひとり", emphasis: "big" },
  { start: 46.09, end: 49.27, phraseAt: [46.94], text: "誰かを 待ってたんだ", emphasis: "big" },
  { start: 49.32, end: 51.51, phraseAt: [49.6, 50.04, 50.51, 51.11], text: "I'm not that strong, I know", emphasis: "hook", isEnglish: true },
  { start: 51.54, end: 55.66, phraseAt: [52.83], text: "「助けて」も 言えないくせに", accent: "「助けて」", emphasis: "big" },
  { start: 55.7, end: 58.81, phraseAt: [57.65], text: "気づいてほしい なんて", emphasis: "big" },
  { start: 58.85, end: 62.72, phraseAt: [60.86], text: "ずるいよな 僕は", accent: "ずるい", emphasis: "big" },

  // Verse 2
  { start: 69.68, end: 72.45, text: "恰好よく 見られたいとか" },
  { start: 72.5, end: 75.3, text: "そんなんじゃ なかったんだ", trick: "drop" },
  { start: 75.38, end: 79.2, text: "ただ 君に 笑っててほしくて", accent: "笑ってて" },
  { start: 79.28, end: 82.7, text: "それだけで 強がってた", accent: "強がってた" },

  // Pre-Chorus 2
  { start: 82.78, end: 86.2, text: "わかってんのに わかってんのに", trick: "rescramble", emphasis: "quiet" },
  { start: 86.28, end: 89.25, text: "君の前だと 言えなくなる", accent: "言えなくなる", emphasis: "big" },

  // Chorus 2
  { start: 89.38, end: 91.98, phraseAt: [89.6, 89.99, 90.53, 91.14], text: "I'm not that strong, I know", emphasis: "hook", isEnglish: true },
  { start: 92.01, end: 96.28, phraseAt: [92.86, 93.53], text: "ほんとは ずっと 弱いまま", accent: "弱いまま", emphasis: "big" },
  { start: 96.32, end: 99.99, phraseAt: [97.2], text: "ひとりで 平気な顔して", accent: "ひとり", emphasis: "big" },
  { start: 100.03, end: 103.2, phraseAt: [100.83], text: "誰かを 待ってたんだ", emphasis: "big" },
  { start: 103.24, end: 105.46, phraseAt: [103.51, 103.94, 104.43, 105.01], text: "I'm not that strong, I know", emphasis: "hook", isEnglish: true },
  { start: 105.49, end: 108.81, phraseAt: [106.21], text: "君が 笑ってくれると", emphasis: "big" },
  { start: 108.84, end: 112.23, phraseAt: [110.65], text: "うれしいくせに 目をそらして", accent: "目をそらして", emphasis: "big" },
  { start: 112.26, end: 118.6, phraseAt: [115.48], text: "なんでもない顔を してしまう", emphasis: "big" },

  // Bridge
  { start: 118.88, end: 122.3, text: "No need to be perfect", emphasis: "quiet", isEnglish: true },
  { start: 122.38, end: 125.3, text: "No need to show it all", emphasis: "quiet", isEnglish: true },
  { start: 125.38, end: 130.1, text: "ただ ひと言 「疲れた」って", accent: "「疲れた」", trick: "invert", emphasis: "quiet" },
  { start: 130.18, end: 133.6, text: "言えたら それでいい", accent: "それでいい", emphasis: "big" },

  // Last Chorus
  { start: 134.58, end: 137.05, text: "I'm not that strong, I know", emphasis: "hook", isEnglish: true, slam: true },
  { start: 136.78, end: 139.43, phraseAt: [138.03], text: "弱いままで ここにいる", accent: "ここにいる", emphasis: "big" },
  { start: 139.46, end: 142.44, phraseAt: [140.82], text: "カッコ悪い 僕を見て", accent: "カッコ悪い", emphasis: "big" },
  { start: 142.47, end: 148.26, phraseAt: [144.21], text: "君が 笑ってくれた", accent: "笑って", emphasis: "big" },
  { start: 148.29, end: 150.92, phraseAt: [148.58, 149.05, 149.59, 150.28], text: "I'm not that strong, I know", emphasis: "hook", isEnglish: true },
  { start: 150.95, end: 154.02, phraseAt: [151.96], text: "ひとりじゃ 弱いけど", accent: "弱い", emphasis: "big" },
  { start: 154.06, end: 157.76, phraseAt: [155.02], text: "君が 笑ってくれるなら", accent: "笑って", emphasis: "big" },
  { start: 157.79, end: 164.1, phraseAt: [161.45], text: "それだけで 強くなれる", accent: "強くなれる", emphasis: "hook" },
];

export function getSectionAt(t: number): { section: SectionSpec; progress: number } {
  for (const s of SECTIONS) {
    if (t >= s.start && t < s.end) {
      const progress = Math.min(1, Math.max(0, (t - s.start) / Math.max(0.01, s.end - s.start)));
      return { section: s, progress };
    }
  }
  const last = SECTIONS[SECTIONS.length - 1];
  return { section: last, progress: 1 };
}

/** 直近のズドン！衝撃の強さ 0..1（0.45秒で急減衰） */
export function getImpactPulse(t: number): number {
  let maxVal = 0;
  for (const it of IMPACT_TIMES) {
    const dt = t - it;
    if (dt >= 0 && dt < 0.55) {
      const v = Math.exp(-dt * 7.5);
      if (v > maxVal) maxVal = v;
    }
  }
  return maxVal;
}

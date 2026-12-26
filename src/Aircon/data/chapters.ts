// 章の名前と、行のあとに足す「間」の指定。台本の行ID（例 01-03）に合わせて書き換える。

export type ChapterMeta = {
  id: string;
  title: string;
  /** いまどこ？バッジ用の短い名前 */
  shortTitle: string;
};

export const CHAPTERS: ChapterMeta[] = [
  { id: "00", title: "外40℃に、どうやって熱を捨てる？", shortTitle: "オープニング" },
  { id: "01", title: "エアコンは「熱の引っ越し屋」", shortTitle: "熱の引っ越し屋" },
  { id: "02", title: "熱を運ぶワザ：気化熱と圧力", shortTitle: "気化熱と圧力" },
  { id: "03", title: "冷房の1周を追う！4大パーツの旅", shortTitle: "冷房の1周" },
  { id: "04", title: "暖房と四方弁のマジック", shortTitle: "暖房と四方弁" },
  { id: "05", title: "ドライ（除湿）の正体", shortTitle: "ドライの正体" },
  { id: "06", title: "インバーターと省エネの真実", shortTitle: "電気代" },
  { id: "07", title: "冷媒の進化と環境問題", shortTitle: "冷媒と環境" },
  { id: "08", title: "思い出しクイズ＆まとめ", shortTitle: "クイズ" },
];

/** 行のあいだの無音（フレーム） */
export const LINE_GAP_FRAMES = 6;
/** 章のあいだの無音（章の最後の行のあと） */
export const CHAPTER_GAP_FRAMES = 20;
/** 動画の頭の余白（最初の行より前） */
export const LEAD_IN_FRAMES = 20;
/** 最後のクレジット（5秒） */
export const CREDITS_FRAMES = 150;

/** 行のあとに足す特別な間（セリフ無し）。例：クイズの考える間、演出の間 */
export const EXTRA_PAUSES: Record<string, { frames: number; holdSubtitle: boolean }> = {
  "00-05": { frames: 20, holdSubtitle: true }, // 「？」が揺れる
  "03-14": { frames: 60, holdSubtitle: false }, // 2周目のループ（高圧・低圧の帯つき）
  "06-07": { frames: 24, holdSubtitle: true }, // 面積が塗られるのを見せる
  "08-02": { frames: 75, holdSubtitle: true }, // Q1 カウントダウン 3・2・1
  "08-04": { frames: 75, holdSubtitle: true }, // Q2
  "08-06": { frames: 75, holdSubtitle: true }, // Q3
};

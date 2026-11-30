// 世界はまだ途中 MV の決まりごと。カット表と歌詞そのものは generated.ts（cuts.json と LRC から自動生成）

export type Cut = {
    id: string;
    src: string; // 使う素材のカット（再利用カットはほかのカットの id）
    start: number; // 曲の秒数
    end: number;
    section: string;
    memo: string;
    status: 'video' | 'still' | 'none';
    clipFrom: number; // 動画の何秒目から使うか
};

export type LyricLine = { t: number; end: number; text: string };

export { CUTS, LYRICS } from './generated';

// 音源: music/世界はまだ途中_完成.wav（v6。165BPM、267.96秒）
export const SONG_SECONDS = 267.96;

// サビ（歌詞を少し大きく）
const CHORUS: Array<[number, number]> = [
    [59.52, 83.76],
    [125.73, 149.36],
    [205.42, 237.84],
];
export const isChorus = (t: number) => CHORUS.some(([a, b]) => t >= a && t < b);

// 「ドーン」の打点（サビ前アレンジで足したもの）。ここで白く光らせる
export const HITS = [59.52, 71.92, 125.73, 137.57, 217.4];

// タイトル
export const TITLE_OPEN: [number, number] = [8.5, 14.4]; // c02（鉛筆の町）の上
export const TITLE_END = 256.5; // 「And so am I」のあと、最後まで

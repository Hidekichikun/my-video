// 曲を whisper.cpp で文字起こしし、単語ごとの時間を JSON に書き出す。
// 使い方: node scripts/transcribe_song.mjs <音源> <出力.json> [model=medium] [lang=auto]
// whisper.cpp 本体とモデルは初回だけ ./whisper.cpp/ に入れる（git 管理外）。
import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {installWhisperCpp, downloadWhisperModel, transcribe} from '@remotion/install-whisper-cpp';

const [input, output, model = 'medium', language = 'auto'] = process.argv.slice(2);
if (!input || !output) throw new Error('usage: transcribe_song.mjs <audio> <out.json> [model] [lang]');
const whisperPath = path.resolve('whisper.cpp');
const version = '1.5.5';
await installWhisperCpp({to: whisperPath, version});
await downloadWhisperModel({model, folder: whisperPath});

// whisper は 16kHz モノラル wav が必要。Remotion 同梱の ffmpeg で変換する
fs.mkdirSync('out', {recursive: true});
const wav16 = path.resolve('out', path.basename(input).replace(/\.[^.]+$/, '') + '_16k.wav');
execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-i', input, '-ar', '16000', '-ac', '1', wav16], {stdio: 'inherit', shell: true});

const res = await transcribe({
  inputPath: wav16, whisperPath, whisperCppVersion: version, model,
  tokenLevelTimestamps: true, language, printOutput: false,
});
fs.writeFileSync(output, JSON.stringify(res.transcription, null, 1));
for (const seg of res.transcription) {
  console.log(`[${seg.timestamps.from} -> ${seg.timestamps.to}] ${seg.text}`);
}

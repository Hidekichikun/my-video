// 地獄の一日（試作）の環境音を合成する: node scripts/generate_jigoku_ambience.mjs
import fs from "node:fs";
const SR = 44100, DUR = 62, N = SR * DUR;
const out = new Float32Array(N);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
// 地鳴りと風
let lp = 0, w1 = 0, w2 = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR, n = rnd();
  lp += 0.006 * (n - lp);
  const fc = Math.max(0.005, 0.03 + 0.022 * Math.sin(t * 0.7) + 0.012 * Math.sin(t * 1.9)); // 負になると発振する
  w1 += fc * (n - w1); w2 += fc * (w1 - w2);
  const wind = 0.16 + 0.12 * Math.sin(t * 0.43) + (t > 46 ? Math.min(1, (t - 46) / 2) * 0.5 : 0);
  const drone = Math.sin(2 * Math.PI * 55 * t) * 0.05 + Math.sin(2 * Math.PI * 58.3 * t) * 0.045 + Math.sin(2 * Math.PI * 82 * t + Math.sin(t)) * 0.02;
  out[i] += lp * 1.6 + w2 * wind * 1.6 + drone;
}
// 梵鐘
const bell = (at, g) => { for (let i = 0; i < SR * 9; i++) { const j = i + ((at * SR) | 0); if (j >= N) break; const t = i / SR;
  for (const [f, a, d] of [[98, 1, 3.5], [99.1, 0.7, 3.5], [196, 0.5, 2], [271, 0.45, 1.4], [402, 0.25, 0.8], [610, 0.15, 0.4]]) out[j] += g * a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / d) * Math.min(1, t * 200); } };
// 太鼓
const drum = (at, g) => { for (let i = 0; i < SR * 1.2; i++) { const j = i + ((at * SR) | 0); if (j >= N) break; const t = i / SR;
  out[j] += g * Math.sin(2 * Math.PI * (52 * t + 3 * (1 - Math.exp(-t * 18)))) * Math.exp(-t * 4.5) + g * 0.25 * rnd() * Math.exp(-t * 60); } };
bell(0.6, 0.16); bell(57, 0.18);
for (const s of [7, 20, 33, 46]) { drum(s, 0.5); drum(s + 0.45, 0.35); drum(s + 2.4, 0.55); }
// 釜の煮える音
for (let k = 0; k < 170; k++) { const at = 35 + Math.abs(rnd()) * 10.5, f = 120 + Math.abs(rnd()) * 260;
  for (let i = 0; i < 3500; i++) { const t = i / SR, j = i + ((at * SR) | 0); out[j] += 0.05 * Math.sin(2 * Math.PI * (f * t + f * 4 * t * t)) * Math.exp(-t * 45); } }
const buf = Buffer.alloc(44 + N * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) { const t = i / SR; buf.writeInt16LE((Math.tanh(out[i] * Math.min(1, t, (DUR - t) / 2.5)) * 30000) | 0, 44 + i * 2); }
fs.writeFileSync("public/jigoku/ambience.wav", buf);

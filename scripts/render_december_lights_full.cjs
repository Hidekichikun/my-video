// December Lights フル尺MV＋縦ショート3本の書き出し（src/DecemberLights/full-render-entry.tsx）
//   node scripts/render_december_lights_full.cjs still [秒,秒,...]   → out/dl_check/full_<秒>.jpg（確認用・使い捨て）
//   node scripts/render_december_lights_full.cjs shortstill <id> [秒…] → out/dl_check/short_<id>_<秒>.jpg（曲全体の秒）
//   node scripts/render_december_lights_full.cjs preview <開始秒> <終了秒> <名前> [A|B]
//     → out/<名前>.mp4（フル尺の一部区間を音声付きで書き出す確認用・使い捨て。A/B は Bridge 静寂ホールドの見え方）
//   node scripts/render_december_lights_full.cjs shorts [id…]       → shorts/december-lights/DecemberLights_Short_<id>.mp4
//   node scripts/render_december_lights_full.cjs full               → mv/December Lights/DecemberLights_MV_v2.mp4（v2：切り抜きキャラ撤去・3D無人風景×16:9アニメ絵）
//   node scripts/render_december_lights_full.cjs patch <旧版> <新版> <チャンク番号…>
//     → 指定チャンク（1,448f 単位。境界は必ずキーフレーム）だけ再レンダーし、mv/December Lights/DecemberLights_MV_<旧版>.mp4 の
//       映像を再エンコードせずに差し替えて DecemberLights_MV_<新版>.mp4 を作る（wav から AAC を付け直す）。例：patch v2 v3 4
//     （映像を約1,450フレームのチャンクに分けて out/dl_full_chunks/ へ書き出し → 同梱 ffmpeg で連結＋wav を AAC で合成。
//       既にあるチャンクは飛ばすので、途中で止まっても続きから再開できる）
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill, renderMedia, openBrowser } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const publicSubset = path.join(root, "out", "_dl_full_public");
const compositorDir = path.join(root, "node_modules", "@remotion", "compositor-win32-x64-msvc");
const FFMPEG = path.join(compositorDir, "ffmpeg.exe");
const FFPROBE = path.join(compositorDir, "ffprobe.exe");
const CONCURRENCY = 3;
const CHROMIUM = { gl: "angle" };
const SONG_SEC = 289.6;
const FPS_ = 30;
const NL = String.fromCharCode(10);
const FULL_CRF = 20; // 4:49.6 で 500〜700MB 前後を狙う

function copy(rel) {
  const src = path.join(root, "public", rel);
  const dst = path.join(publicSubset, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) fs.copyFileSync(src, dst);
}

function preparePublicSubset() {
  const dl = "december-lights";
  copy(`${dl}/december-lights.wav`);
  for (const f of ["tex_building_facade.png", "tex_wet_pavement.png", "tex_tree_illum.png", "tex_tokyo_skyline.png"]) copy(`${dl}/${f}`);
  for (const f of fs.readdirSync(path.join(root, "public", dl, "hd"))) copy(`${dl}/hd/${f}`);
  copy(`${dl}/fx/grain.png`);
  for (const f of ["ShipporiMincho-SemiBold.ttf", "CormorantGaramond-Italic-VF.ttf", "CormorantGaramond-VF.ttf"]) copy(`fonts/${f}`);
}

function probeDuration(file, stream) {
  const args = ["-v", "error"];
  if (stream) args.push("-select_streams", stream);
  args.push("-show_entries", stream ? "stream=duration,codec_name" : "format=duration", "-of", "default=nw=1", file);
  return execFileSync(FFPROBE, args).toString().trim();
}

const progressLogger = (label) => {
  let last = -1;
  const t0 = Date.now();
  return ({ progress }) => {
    const p = Math.floor(progress * 100);
    if (p >= last + 10) {
      last = p;
      console.log(`${label}: ${p}% (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    }
  };
};

async function main() {
  const mode = process.argv[2] || "still";
  const args = process.argv.slice(3);
  preparePublicSubset();
  const serveUrl = await bundle({
    entryPoint: path.join(root, "src", "DecemberLights", "full-render-entry.tsx"),
    publicDir: publicSubset,
    outDir: path.join(os.tmpdir(), "dl-full-bundle"),
  });
  const browser = await openBrowser("chrome", { chromiumOptions: CHROMIUM });
  const select = (id) =>
    selectComposition({ serveUrl, id, puppeteerInstance: browser, timeoutInMilliseconds: 180000, chromiumOptions: CHROMIUM });
  try {
    if (mode === "still" || mode === "shortstill") {
      const outDir = path.join(root, "out", "dl_check");
      fs.mkdirSync(outDir, { recursive: true });
      const id = mode === "still" ? "DecemberLights" : `DecemberLightsShort-${args.shift()}`;
      const composition = await select(id);
      const from = mode === "still" ? 0 : composition.props.from;
      const times = (args.length ? args.join(",") : "5,15,25,35,45,55,65,70,75,81,85,90,95,100,108,114").split(",").map(Number);
      for (const s of times) {
        const frame = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round((s - from) * 30)));
        const output = path.join(outDir, `${mode === "still" ? "full" : id.replace("DecemberLightsShort-", "short_")}_${s}.jpg`);
        const t0 = Date.now();
        await renderStill({
          serveUrl,
          composition,
          frame,
          output,
          imageFormat: "jpeg",
          jpegQuality: 85,
          scale: mode === "still" ? 0.5 : 0.4,
          puppeteerInstance: browser,
          timeoutInMilliseconds: 180000,
          chromiumOptions: CHROMIUM,
        });
        console.log(`still ${s}s → ${output} (${Date.now() - t0}ms)`);
      }
    } else if (mode === "preview") {
      const [fromS, toS, name, hold] = args;
      const inputProps = hold === "A" || hold === "B" ? { bridgeHold: hold } : {};
      const composition = await selectComposition({
        serveUrl,
        id: "DecemberLights",
        inputProps,
        puppeteerInstance: browser,
        timeoutInMilliseconds: 180000,
        chromiumOptions: CHROMIUM,
      });
      const outputLocation = path.join(root, "out", `${name}.mp4`);
      const f0 = Math.round(Number(fromS) * FPS_);
      const f1 = Math.min(composition.durationInFrames - 1, Math.round(Number(toS) * FPS_) - 1);
      await renderMedia({
        serveUrl,
        composition,
        inputProps,
        frameRange: [f0, f1],
        codec: "h264",
        audioCodec: "aac",
        audioBitrate: "320k",
        crf: 20,
        outputLocation,
        imageFormat: "jpeg",
        jpegQuality: 90,
        concurrency: CONCURRENCY,
        chromiumOptions: CHROMIUM,
        puppeteerInstance: browser,
        timeoutInMilliseconds: 180000,
        onProgress: progressLogger(`preview ${name}`),
      });
      console.log(`preview: ${outputLocation} frames ${f0}-${f1} format=${probeDuration(outputLocation)} audio=${probeDuration(outputLocation, "a:0")}`);
    } else if (mode === "shorts") {
      const outDir = path.join(root, "shorts", "december-lights");
      fs.mkdirSync(outDir, { recursive: true });
      for (const id of args.length ? args : ["sabi", "bridge", "outro"]) {
        const composition = await select(`DecemberLightsShort-${id}`);
        const outputLocation = path.join(outDir, `DecemberLights_Short_${id}.mp4`);
        await renderMedia({
          serveUrl,
          composition,
          codec: "h264",
          audioCodec: "aac",
          audioBitrate: "320k",
          crf: 18,
          outputLocation,
          imageFormat: "jpeg",
          jpegQuality: 92,
          concurrency: CONCURRENCY,
          chromiumOptions: CHROMIUM,
          puppeteerInstance: browser,
          timeoutInMilliseconds: 180000,
          onProgress: progressLogger(`short ${id}`),
        });
        console.log(`short ${id}: ${outputLocation} format=${probeDuration(outputLocation)} audio=${probeDuration(outputLocation, "a:0")}`);
      }
    } else if (mode === "patch") {
      const [oldV, newV, ...idx] = args;
      const composition = await select("DecemberLights");
      const total = composition.durationInFrames;
      const CH = 1448;
      const mvDir = path.join(root, "mv", "December Lights");
      const src = path.join(mvDir, `DecemberLights_MV_${oldV}.mp4`);
      const workDir = path.join(root, "out", `dl_patch_${newV}`);
      fs.mkdirSync(workDir, { recursive: true });
      const nums = idx.map(Number).sort((a, b) => a - b);
      // 差し替えない区間は旧版から映像だけをストリームコピーで切り出す（チャンク境界＝キーフレーム）
      const parts = [];
      let cursor = 0;
      // 先頭は -ss なしで、途中からは -copyts で元の時刻のまま切る（-ss だけだと先頭キーフレームが破棄扱いになり1フレーム欠ける）
      const cut = (a, b, name) => {
        const out = path.join(workDir, name);
        const ff = a === 0
          ? ["-y", "-i", src, "-map", "0:v:0", "-c", "copy", "-frames:v", String(b - a), out]
          : ["-y", "-ss", (a / FPS_ + 0.0007).toFixed(4), "-i", src, "-map", "0:v:0", "-c", "copy", "-copyts", "-frames:v", String(b - a), out];
        execFileSync(FFMPEG, ff, { stdio: "inherit" });
        return out;
      };
      for (const i of nums) {
        const a = i * CH;
        const b = Math.min(total, a + CH);
        if (a > cursor) parts.push(cut(cursor, a, `keep_${cursor}_${a}.mp4`));
        const out = path.join(workDir, `chunk_${String(i).padStart(2, "0")}.mp4`);
        if (!fs.existsSync(out)) {
          const tmp = out.replace(".mp4", ".part.mp4");
          await renderMedia({
            serveUrl,
            composition,
            codec: "h264",
            crf: FULL_CRF,
            muted: true,
            frameRange: [a, b - 1],
            outputLocation: tmp,
            imageFormat: "jpeg",
            jpegQuality: 94,
            concurrency: CONCURRENCY,
            chromiumOptions: CHROMIUM,
            puppeteerInstance: browser,
            timeoutInMilliseconds: 180000,
            onProgress: progressLogger(`chunk ${i} [${a}-${b - 1}]`),
          });
          fs.renameSync(tmp, out);
        }
        parts.push(out);
        cursor = b;
      }
      if (cursor < total) parts.push(cut(cursor, total, `keep_${cursor}_${total}.mp4`));
      for (const f of parts) {
        const n = execFileSync(FFPROBE, ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f]).toString().trim();
        console.log(`part ${path.basename(f)}: ${n} frames`);
      }
      const list = path.join(workDir, "list.txt");
      fs.writeFileSync(list, parts.map((f) => `file '${path.basename(f)}'`).join(NL) + NL);
      const video = path.join(workDir, "video_concat.mp4");
      execFileSync(FFMPEG, ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", video], { stdio: "inherit" });
      const final = path.join(mvDir, `DecemberLights_MV_${newV}.mp4`);
      execFileSync(
        FFMPEG,
        ["-y", "-i", video, "-i", path.join(root, "public", "december-lights", "december-lights.wav"), "-map", "0:v:0", "-map", "1:a:0",
          "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String(SONG_SEC), "-movflags", "+faststart", final],
        { stdio: "inherit" },
      );
      console.log(`patch: ${final} format=${probeDuration(final)} video=${probeDuration(final, "v:0")} audio=${probeDuration(final, "a:0")}`);
    } else if (mode === "full") {
      const composition = await select("DecemberLights");
      const chunkDir = path.join(root, "out", "dl_full_chunks_v7");
      fs.mkdirSync(chunkDir, { recursive: true });
      const total = composition.durationInFrames;
      const CH = 1448;
      const chunks = [];
      for (let a = 0; a < total; a += CH) chunks.push([a, Math.min(total, a + CH) - 1]);
      const only = args.length ? args.map(Number) : null;
      for (let i = 0; i < chunks.length; i++) {
        const [a, b] = chunks[i];
        const out = path.join(chunkDir, `chunk_${String(i).padStart(2, "0")}.mp4`);
        if (only && !only.includes(i)) continue;
        if (fs.existsSync(out)) {
          console.log(`chunk ${i} exists, skip`);
          continue;
        }
        const tmp = out.replace(".mp4", ".part.mp4");
        await renderMedia({
          serveUrl,
          composition,
          codec: "h264",
          crf: FULL_CRF,
          muted: true,
          frameRange: [a, b],
          outputLocation: tmp,
          imageFormat: "jpeg",
          jpegQuality: 94,
          concurrency: CONCURRENCY,
          chromiumOptions: CHROMIUM,
          puppeteerInstance: browser,
          timeoutInMilliseconds: 180000,
          onProgress: progressLogger(`chunk ${i} [${a}-${b}]`),
        });
        fs.renameSync(tmp, out);
      }
      if (chunks.every((_, i) => fs.existsSync(path.join(chunkDir, `chunk_${String(i).padStart(2, "0")}.mp4`)))) {
        const list = path.join(chunkDir, "list.txt");
        fs.writeFileSync(list, chunks.map((_, i) => `file 'chunk_${String(i).padStart(2, "0")}.mp4'`).join("\n") + "\n");
        const video = path.join(chunkDir, "video_concat.mp4");
        execFileSync(FFMPEG, ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", video], { stdio: "inherit" });
        const mvDir = path.join(root, "mv", "December Lights");
        const final = path.join(mvDir, "DecemberLights_MV_v7.mp4");
        execFileSync(
          FFMPEG,
          [
            "-y",
            "-i", video,
            "-i", path.join(root, "public", "december-lights", "december-lights.wav"),
            "-map", "0:v:0",
            "-map", "1:a:0",
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "320k",
            "-t", String(SONG_SEC),
            "-movflags", "+faststart",
            final,
          ],
          { stdio: "inherit" },
        );
        console.log(`full: ${final} format=${probeDuration(final)} video=${probeDuration(final, "v:0")} audio=${probeDuration(final, "a:0")}`);
      }
    }
  } finally {
    await browser.close({ silent: false });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

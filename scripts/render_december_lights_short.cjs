// December Lights リリース当日用 ドラマチック宣伝ショートの書き出し（音声あり＋Suno用無音）
//   node scripts/render_december_lights_short.cjs still  → out/dl_short_dramatic_<秒>.png（確認用）
//   node scripts/render_december_lights_short.cjs video  → shorts/december-lights/DecemberLights_Short_release.mp4
//                                                        ＋ shorts/december-lights/DecemberLights_Short_release_silent.mp4（Suno用無音）
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill, renderMedia, openBrowser } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const publicSubset = path.join(root, "out", "_dl_short_public");
// 1.5s: 溜め（フルスクリーン瞳アップ＋シネスコ）, 4.82s: サビ爆発フラッシュ直後, 6.2s: サビ英語フック＋ウェーブ, 24.8s: 終盤CTA強調
const STILLS = [1.5, 4.9, 6.2, 24.8];

function preparePublicSubset() {
  fs.rmSync(publicSubset, { recursive: true, force: true });
  const dlDir = path.join(publicSubset, "december-lights");
  const fontsDir = path.join(publicSubset, "fonts");
  fs.mkdirSync(dlDir, { recursive: true });
  fs.mkdirSync(fontsDir, { recursive: true });

  fs.copyFileSync(
    path.join(root, "public", "december-lights", "jacket", "jacket_short_1200.jpg"),
    path.join(dlDir, "jacket_short_1200.jpg"),
  );
  const masteredWav = path.join(root, "music", "mastered", "December Lights (master).wav");
  const rawWav = path.join(root, "public", "december-lights", "december-lights.wav");
  fs.copyFileSync(fs.existsSync(masteredWav) ? masteredWav : rawWav, path.join(dlDir, "december-lights.wav"));
  for (const f of ["ShipporiMincho-SemiBold.ttf", "CormorantGaramond-Italic-VF.ttf", "CormorantGaramond-VF.ttf"]) {
    fs.copyFileSync(path.join(root, "public", "fonts", f), path.join(fontsDir, f));
  }
}

function makeSilentCopy(srcMp4, dstMp4) {
  // Remotion同梱またはPATHのffmpegで無劣化・完全無音コピー
  let ffmpegBin = "ffmpeg";
  const compositorDir = path.join(root, "node_modules", "@remotion", "compositor-win32-x64-msvc");
  const bundled = path.join(compositorDir, "ffmpeg.exe");
  if (fs.existsSync(bundled)) ffmpegBin = bundled;
  execFileSync(ffmpegBin, ["-y", "-i", srcMp4, "-c:v", "copy", "-an", dstMp4], { stdio: "inherit" });
}

async function main() {
  const mode = process.argv[2] || "still";
  preparePublicSubset();
  const serveUrl = await bundle({
    entryPoint: path.join(root, "src", "DecemberLights", "release-short-entry.tsx"),
    publicDir: publicSubset,
    outDir: path.join(os.tmpdir(), "dl-short-bundle"),
  });
  const browser = await openBrowser("chrome");
  try {
    const composition = await selectComposition({
      serveUrl,
      id: "DecemberLightsShort-release",
      puppeteerInstance: browser,
      timeoutInMilliseconds: 120000,
    });

    if (mode === "suno") {
      const compSuno = await selectComposition({
        serveUrl,
        id: "DecemberLightsShort-suno",
        puppeteerInstance: browser,
        timeoutInMilliseconds: 120000,
      });
      const outDir = path.join(root, "shorts", "december-lights");
      fs.mkdirSync(outDir, { recursive: true });
      const rawLocation = path.join(outDir, "_tmp_suno.mp4");
      const sunoLocation = path.join(outDir, "DecemberLights_Short_suno_notext_silent.mp4");
      let last = -1;
      await renderMedia({
        serveUrl,
        composition: compSuno,
        codec: "h264",
        muted: true,
        crf: 18,
        outputLocation: rawLocation,
        imageFormat: "jpeg",
        jpegQuality: 92,
        puppeteerInstance: browser,
        timeoutInMilliseconds: 120000,
        onProgress: ({ progress }) => {
          const p = Math.floor(progress * 100);
          if (p >= last + 20) {
            last = p;
            console.log(`suno: ${p}%`);
          }
        },
      });
      makeSilentCopy(rawLocation, sunoLocation);
      fs.rmSync(rawLocation, { force: true });
      console.log(`suno: ${sunoLocation}`);
    } else if (mode === "still") {
      fs.mkdirSync(path.join(root, "out"), { recursive: true });
      for (const s of STILLS) {
        const output = path.join(root, "out", `dl_short_dramatic_${s}.png`);
        await renderStill({
          serveUrl,
          composition,
          frame: Math.round(s * 30),
          output,
          imageFormat: "png",
          scale: 0.5,
          puppeteerInstance: browser,
          timeoutInMilliseconds: 120000,
        });
        console.log(`still: ${output}`);
      }
    } else {
      const outDir = path.join(root, "shorts", "december-lights");
      fs.mkdirSync(outDir, { recursive: true });
      const outputLocation = path.join(outDir, "DecemberLights_Short_release.mp4");
      const silentLocation = path.join(outDir, "DecemberLights_Short_release_silent.mp4");
      let last = -1;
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
        puppeteerInstance: browser,
        timeoutInMilliseconds: 120000,
        onProgress: ({ progress }) => {
          const p = Math.floor(progress * 100);
          if (p >= last + 20) {
            last = p;
            console.log(`release: ${p}%`);
          }
        },
      });
      console.log(`video: ${outputLocation}`);
      makeSilentCopy(outputLocation, silentLocation);
      console.log(`silent: ${silentLocation}`);
    }
  } finally {
    await browser.close({ silent: false }).catch(() => {});
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

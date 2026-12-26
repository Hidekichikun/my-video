const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const {
  selectComposition,
  renderStill,
  renderMedia,
  openBrowser,
} = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const publicSubset = path.join(root, "out", "_shiro_public");

function preparePublicSubset() {
  if (fs.existsSync(publicSubset)) {
    fs.rmSync(publicSubset, { recursive: true, force: true });
  }
  const shiroDir = path.join(publicSubset, "shiro");
  const fontsDir = path.join(publicSubset, "fonts");
  fs.mkdirSync(shiroDir, { recursive: true });
  fs.mkdirSync(fontsDir, { recursive: true });

  for (const f of ["kv-01-breath.jpg", "kv-02-whiteout.jpg", "kv-03-outro.jpg", "kv-04-front.jpg", "shiro.mp3"]) {
    fs.copyFileSync(path.join(root, "public", "shiro", f), path.join(shiroDir, f));
  }
  for (const f of [
    "ShipporiMincho-SemiBold.ttf",
    "CormorantGaramond-Italic-VF.ttf",
    "瀞ノグリッチ明朝H2.otf",
    "DotGothic16.ttf",
  ]) {
    fs.copyFileSync(path.join(root, "public", "fonts", f), path.join(fontsDir, f));
  }
}

async function main() {
  const mode = process.argv[2] || "still";
  preparePublicSubset();

  console.log("Bundling Shiro...");
  const serveUrl = await bundle({
    entryPoint: path.join(root, "src", "Shiro", "render-entry.tsx"),
    publicDir: publicSubset,
    outDir: path.join(os.tmpdir(), "shiro-mv-bundle"),
  });
  console.log("Bundle ready.");

  const browser = await openBrowser("chrome");
  try {
    const composition = await selectComposition({
      serveUrl,
      id: "Shiro",
      puppeteerInstance: browser,
      timeoutInMilliseconds: 120000,
    });

    if (mode === "still") {
      const frames = [
        ["kakko_solo", 2830],
        ["kakko_v1", 1260],
        ["kakko_outro", 7960],
        ["num_v1", 1074],
      ];
      for (const [name, frame] of frames) {
        const outPath = path.join(root, "out", `shiro_kakko_${name}.png`);
        await renderStill({
          serveUrl,
          composition,
          frame,
          output: outPath,
          imageFormat: "png",
          puppeteerInstance: browser,
          timeoutInMilliseconds: 120000,
        });
        console.log(`Rendered still: ${outPath}`);
      }
    } else if (mode === "video") {
      const outName = process.argv[3] || "Shiro_MV_v2.mp4";
      const outPath = path.join(root, "out", outName);
      let lastPct = -1;
      await renderMedia({
        serveUrl,
        composition,
        codec: "h264",
        audioCodec: "aac",
        audioBitrate: "320k",
        crf: 18,
        outputLocation: outPath,
        imageFormat: "jpeg",
        jpegQuality: 92,
        puppeteerInstance: browser,
        timeoutInMilliseconds: 120000,
        onProgress: ({ progress }) => {
          const pct = Math.floor(progress * 100);
          if (pct >= lastPct + 10) {
            lastPct = pct;
            console.log(`Render progress: ${pct}%`);
          }
        },
      });
      console.log(`Rendered video: ${outPath}`);
    }
  } finally {
    await browser.close({ silent: false });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

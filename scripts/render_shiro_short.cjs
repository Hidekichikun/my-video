// 白 先行ショートの書き出し
//   node scripts/render_shiro_short.cjs still            → out/shiro_short_<cut>_<秒>.png（確認用）
//   node scripts/render_shiro_short.cjs video [cut...]   → shorts/shiro/Shiro_Short_<cut>.mp4
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill, renderMedia, openBrowser } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const publicSubset = path.join(root, "out", "_shiro_public");
const CUTS = ["sabi", "front", "verse", "release"];
// 確認用の静止画（ショート内の秒）
const STILLS = {
  sabi: [1.5, 7.2, 8.5, 14.0],
  front: [2.0, 9.0, 14.5, 21.0],
  verse: [2.0, 9.5, 15.0],
  release: [2.0, 9.0, 15.0, 19.5],
};

function preparePublicSubset() {
  fs.rmSync(publicSubset, { recursive: true, force: true });
  const shiroDir = path.join(publicSubset, "shiro");
  const fontsDir = path.join(publicSubset, "fonts");
  fs.mkdirSync(shiroDir, { recursive: true });
  fs.mkdirSync(fontsDir, { recursive: true });
  for (const f of ["kv-01-breath.jpg", "kv-02-whiteout.jpg", "kv-03-outro.jpg", "kv-04-front.jpg", "shiro.mp3"]) {
    fs.copyFileSync(path.join(root, "public", "shiro", f), path.join(shiroDir, f));
  }
  for (const f of ["ShipporiMincho-SemiBold.ttf", "CormorantGaramond-Italic-VF.ttf", "瀞ノグリッチ明朝H2.otf", "DotGothic16.ttf"]) {
    fs.copyFileSync(path.join(root, "public", "fonts", f), path.join(fontsDir, f));
  }
}

async function main() {
  const mode = process.argv[2] || "still";
  const cuts = process.argv.slice(3).length ? process.argv.slice(3) : CUTS;
  preparePublicSubset();
  const serveUrl = await bundle({
    entryPoint: path.join(root, "src", "Shiro", "short-entry.tsx"),
    publicDir: publicSubset,
    outDir: path.join(os.tmpdir(), "shiro-short-bundle"),
  });
  const browser = await openBrowser("chrome");
  try {
    for (const cut of cuts) {
      const composition = await selectComposition({ serveUrl, id: `ShiroShort-${cut}`, puppeteerInstance: browser, timeoutInMilliseconds: 120000 });
      if (mode === "still") {
        for (const s of STILLS[cut]) {
          const output = path.join(root, "out", `shiro_short_${cut}_${s}.png`);
          await renderStill({ serveUrl, composition, frame: Math.round(s * 30), output, imageFormat: "png", scale: 0.5, puppeteerInstance: browser, timeoutInMilliseconds: 120000 });
          console.log(`still: ${output}`);
        }
      } else {
        const outDir = path.join(root, "shorts", "shiro");
        fs.mkdirSync(outDir, { recursive: true });
        const outputLocation = path.join(outDir, `Shiro_Short_${cut}.mp4`);
        let last = -1;
        await renderMedia({
          serveUrl, composition, codec: "h264", audioCodec: "aac", audioBitrate: "320k", crf: 18,
          outputLocation, imageFormat: "jpeg", jpegQuality: 92, puppeteerInstance: browser, timeoutInMilliseconds: 120000,
          onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p >= last + 20) { last = p; console.log(`${cut}: ${p}%`); } },
        });
        console.log(`video: ${outputLocation}`);
      }
    }
  } finally {
    await browser.close({ silent: false });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

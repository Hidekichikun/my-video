// I'm not that strong MV の書き出し（src/ImNotThatStrong）
//   node scripts/render_im_not_that_strong.cjs still <フレーム,フレーム,...>   → out/ints_check/<フレーム>.jpg（確認用・使い捨て）
//   node scripts/render_im_not_that_strong.cjs preview <開始秒> <終了秒> <名前> → out/<名前>.mp4（区間の確認用・使い捨て）
//   node scripts/render_im_not_that_strong.cjs full <名前>                    → out/ImNotThatStrong_MV_<名前>.mp4（確認後に mv/I'm not that strong/ へ移す）
// public 全体（3GB超）を毎回コピーしないよう、この作品の素材だけを out/_ints_public に集めてから1回だけバンドルする。
const fs = require("node:fs");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill, renderMedia } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const publicSubset = path.join(root, "out", "_ints_public");
const COMP = "ImNotThatStrong";
const FPS = 30;

function copyDir(rel) {
  const src = path.join(root, "public", rel);
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const r = path.join(rel, ent.name);
    if (ent.isDirectory()) {
      copyDir(r);
      continue;
    }
    const dst = path.join(publicSubset, r);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(path.join(root, "public", r)).size) {
      fs.copyFileSync(path.join(root, "public", r), dst);
    }
  }
}

const progressLogger = (label) => {
  let last = -1;
  const t0 = Date.now();
  return ({ progress }) => {
    const p = Math.floor(progress * 100);
    if (p >= last + 5) {
      last = p;
      console.log(`${label} ${p}% (${Math.round((Date.now() - t0) / 1000)}s)`);
    }
  };
};

async function main() {
  const [mode, a, b, c] = process.argv.slice(2);
  copyDir("im-not-that-strong");
  const serveUrl = await bundle({ entryPoint: path.join(root, "src", "index.ts"), publicDir: publicSubset });
  const composition = await selectComposition({ serveUrl, id: COMP });

  if (mode === "still") {
    const outDir = path.join(root, "out", "ints_check");
    fs.mkdirSync(outDir, { recursive: true });
    for (const f of a.split(",").map(Number)) {
      const output = path.join(outDir, `${f}.jpg`);
      await renderStill({ serveUrl, composition, frame: f, output, imageFormat: "jpeg", scale: 0.5 });
      console.log(output);
    }
  } else if (mode === "preview") {
    const s = Math.round(Number(a) * FPS);
    const e = Math.min(composition.durationInFrames - 1, Math.round(Number(b) * FPS) - 1);
    const output = path.join(root, "out", `${c || "ints_preview"}.mp4`);
    await renderMedia({
      serveUrl, composition, codec: "h264", outputLocation: output, frameRange: [s, e], crf: 23,
      scale: 0.5, concurrency: 4, onProgress: progressLogger("preview"), logLevel: process.env.LOGLEVEL || "info",
    });
    console.log(output);
  } else if (mode === "full") {
    const output = path.join(root, "out", `ImNotThatStrong_MV_${a || "glitch"}.mp4`);
    await renderMedia({
      serveUrl, composition, codec: "h264", outputLocation: output, crf: 18, concurrency: 2, timeoutInMilliseconds: 180000,
      onProgress: progressLogger("full"),
    });
    console.log(output);
  } else {
    console.log("usage: still <frames> | preview <start> <end> <name> | full <version>");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

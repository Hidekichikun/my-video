// 地獄の一日（src/JigokuEmaki）の書き出し
//   node scripts/render_jigoku.cjs paper                 → public/jigoku/paper.png（紙の質感。最初に一度だけ）
//   node scripts/render_jigoku.cjs still 170,400,...      → out/jigoku/<フレーム>.jpg
//   node scripts/render_jigoku.cjs video <名前> [開始-終了] → out/jigoku/<名前>.mp4
//   node scripts/render_jigoku.cjs full <名前>             → 5区間を同時に書き出して結合（描画が1ブラウザ内で直列になるため）
// public 全体（3GB超）をコピーしないよう、必要な素材だけを集めてバンドルする。
const fs = require("node:fs");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill, renderMedia } = require("@remotion/renderer");
const root = path.resolve(__dirname, "..");
const pub = path.join(root, "out", "_jigoku_public");
const out = path.join(root, "out", "jigoku");
(async () => {
  const [mode, arg, range] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  // 分割書き出しの子は、親が作ったバンドルをそのまま使う（同時コピーでぶつからないように）
  const makeBundle = async () => {
    fs.cpSync(path.join(root, "public/jigoku"), path.join(pub, "jigoku"), { recursive: true });
    for (const f of ["GenkaiMincho.ttf", "ShipporiMincho-SemiBold.ttf"]) fs.cpSync(path.join(root, "public/fonts", f), path.join(pub, "fonts", f));
    return bundle({ entryPoint: path.join(root, "src/JigokuEmaki/entry.tsx"), publicDir: pub });
  };
  const serveUrl = process.env.JIGOKU_BUNDLE || (await makeBundle());
  if (mode === "full") {
    const { spawn, execFileSync } = require("node:child_process");
    const TOTAL = 1860, N = 5;
    const parts = Array.from({ length: N }, (_, i) => [`_part${i}`, `${(TOTAL / N) * i}-${(TOTAL / N) * (i + 1) - 1}`]);
    await Promise.all(parts.map(([n, r]) => new Promise((ok, ng) => {
      spawn(process.execPath, [__filename, "video", n, r], { stdio: "inherit", env: { ...process.env, JIGOKU_BUNDLE: serveUrl } }).on("exit", (c) => (c ? ng(new Error(`${n}: exit ${c}`)) : ok()));
    })));
    const list = path.join(out, "_parts.txt");
    fs.writeFileSync(list, parts.map(([n]) => `file '${n}.mp4'`).join("\n"));
    execFileSync(process.execPath, [path.join(root, "node_modules/@remotion/cli/remotion-cli.js"), "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", path.join(root, "public/jigoku/ambience.wav"),
      "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", path.join(out, `${arg}.mp4`)], { cwd: root, stdio: "inherit" });
    for (const [n] of parts) fs.rmSync(path.join(out, `${n}.mp4`));
    fs.rmSync(list);
    process.exit(0);
  }
  const t0 = Date.now();
  const sec = () => `${((Date.now() - t0) / 1000).toFixed(1)}s`;
  if (mode === "paper") {
    const paper = await selectComposition({ serveUrl, id: "JigokuPaper" });
    await renderStill({ composition: paper, serveUrl, imageFormat: "png", output: path.join(root, "public/jigoku/paper.png") });
    process.exit(0);
  }
  const composition = await selectComposition({ serveUrl, id: "JigokuEmaki" });
  console.log("bundle", sec());
  if (mode === "still") {
    await Promise.all(arg.split(",").map(async (f) => {
      await renderStill({ composition, serveUrl, frame: +f, imageFormat: "jpeg", output: path.join(out, `${f}.jpg`), scale: 0.5 });
      console.log(f, sec());
    }));
  } else {
    let last = 0;
    await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, concurrency: 2, muted: true, imageFormat: "jpeg", jpegQuality: 92,
      frameRange: range ? range.split("-").map(Number) : null, outputLocation: path.join(out, `${arg}.mp4`),
      onProgress: ({ progress }) => { if (progress >= last + 0.1) { last = progress; console.log(`${Math.round(progress * 100)}% ${sec()}`); } } });
    console.log("done", sec());
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });

// I'm not that strong「なめらか版」（60fps・src/ImNotThatStrongFlow）の書き出し
//   node scripts/render_im_not_that_strong_flow.cjs still <秒,秒,...>        → out/ints_smooth/still/<秒>.jpg
//   node scripts/render_im_not_that_strong_flow.cjs preview <開始秒> <終了秒> <名前> → out/ints_smooth/<名前>.mp4（半分の大きさ）
//   node scripts/render_im_not_that_strong_flow.cjs full <名前>             → out/<名前>.mp4
//     全編は約6秒ずつ out/ints_smooth/seg/<名前>/ に書き出してからつなぐ。止まったら同じコマンドで続きから再開する。
//     コードを直して作り直すときは別の名前にする（前の区間が残っていると使い回すため）。
// 素材は先に scripts/render_im_not_that_strong.cjs と同じ out/_ints_public に集めてある前提（無い分だけコピーする）。
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderMedia, renderStill, openBrowser } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "out", "ints_smooth");
const publicDir = path.join(root, "out", "_ints_public");
const chromiumOptions = { gl: "angle" };

(async () => {
  const [mode, a, b, c] = process.argv.slice(2);
  if (!["still", "preview", "full"].includes(mode) || !a) throw new Error("usage: still <秒,...> | preview <開始> <終了> <名前> | full <名前>");
  fs.mkdirSync(path.join(out, "still"), { recursive: true });
  fs.cpSync(path.join(root, "public", "im-not-that-strong"), path.join(publicDir, "im-not-that-strong"), {
    recursive: true,
    // 変わっていない素材は触らない（並行して書き出しているときにぶつからないように）
    filter: (from, to) => {
      const src = fs.statSync(from);
      if (src.isDirectory() || !fs.existsSync(to)) return true;
      const dst = fs.statSync(to);
      return src.size !== dst.size || src.mtimeMs > dst.mtimeMs;
    },
  });
  const serveUrl = await bundle({ entryPoint: path.join(root, "src", "ImNotThatStrongFlow", "entry.tsx"), publicDir });
  const puppeteerInstance = await openBrowser("chrome", { chromiumOptions });
  const common = { serveUrl, chromiumOptions, puppeteerInstance, timeoutInMilliseconds: 180000 };
  const composition = await selectComposition({ ...common, id: "ImNotThatStrongFlow" });
  const fps = composition.fps;
  try {
    if (mode === "still") {
      for (const s of a.split(",")) {
        await renderStill({ ...common, composition, frame: Math.round(Number(s) * fps), output: path.join(out, "still", `${s.padStart(7, "0")}.jpg`), imageFormat: "jpeg", scale: 0.5 });
      }
    } else if (mode === "full") {
      const dir = path.join(out, "seg", a);
      fs.mkdirSync(dir, { recursive: true });
      const total = composition.durationInFrames;
      const parts = [];
      const t0 = Date.now();
      for (let from = 0; from < total; from += 360) {
        const file = path.join(dir, `${String(from).padStart(5, "0")}.mp4`);
        parts.push(file);
        if (fs.existsSync(file)) continue;
        const tmp = file.replace(".mp4", ".part.mp4");
        // 前の区間でブラウザが落ちても巻き込まれないよう、区間ごとに開き直す。落ちたら同時数を減らしてもう一度
        for (const concurrency of [4, 2, 1]) {
          try {
            await renderMedia({ ...common, puppeteerInstance: undefined, composition, codec: "h264", crf: 17, muted: true, concurrency, outputLocation: tmp, frameRange: [from, Math.min(total, from + 360) - 1] });
            fs.renameSync(tmp, file);
            break;
          } catch (e) {
            console.log(`${from}: 同時数${concurrency}で失敗 ${String(e.message).slice(0, 120)}`);
            if (concurrency === 1) throw e;
          }
        }
        console.log(`${Math.min(total, from + 360)}/${total} (${Math.round((Date.now() - t0) / 1000)}s)`);
      }
      const list = path.join(dir, "list.txt");
      fs.writeFileSync(list, parts.map((f) => `file '${path.basename(f)}'`).join("\n"));
      execFileSync("npx", ["remotion", "ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", `"${list}"`, "-i", `"${path.join(publicDir, "im-not-that-strong", "audio.mp3")}"`, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", `"${path.join(root, "out", `${a}.mp4`)}"`], { cwd: root, shell: true, stdio: "inherit" });
    } else {
      let last = -5;
      const t0 = Date.now();
      await renderMedia({
        ...common, composition, codec: "h264", crf: 21, concurrency: Number(process.env.CONCURRENCY || 4),
        outputLocation: path.join(out, `${c || "preview"}.mp4`),
        scale: 0.5, frameRange: [Math.round(a * fps), Math.min(composition.durationInFrames, Math.round(b * fps)) - 1],
        onProgress: ({ progress }) => {
          const p = Math.floor(progress * 100);
          if (p >= last + 5) console.log(`${(last = p)}% (${Math.round((Date.now() - t0) / 1000)}s)`);
        },
      });
    }
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
  console.log(process.exitCode ? "failed" : "done");
  process.exit();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

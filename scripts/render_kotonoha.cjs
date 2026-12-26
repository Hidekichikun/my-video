// 言の葉葬 MV の書き出し（src/Kotonoha）
//   node scripts/render_kotonoha.cjs still <秒,秒,...>           → out/kotonoha_check/<秒>.jpg
//   node scripts/render_kotonoha.cjs preview <開始秒> <終了秒> <名前> → out/<名前>.mp4
//   node scripts/render_kotonoha.cjs full <名前>                    → out/Kotonoha_MV_<名前>.mp4
//     本編は60fps。約6秒ずつ out/kotonoha_seg/<名前>/ に書き出してつなぐ。止まったら同じコマンドで続きから再開する。
//     コードを直して作り直すときは別の名前にする（前の区間を使い回すため）。音は元の wav から直接付ける（AACの遅れが出ない）。
//   node scripts/render_kotonoha.cjs short-still 95 260 305 440 675 → out/kotonoha_short_check/<フレーム>.jpg
//   node scripts/render_kotonoha.cjs short                         → out/Kotonoha_Short_v1.mp4
//   node scripts/render_kotonoha.cjs short-pack-still <id> <frames...> → out/kotonoha_short_pack/<id>_<frame>.jpg
//   node scripts/render_kotonoha.cjs short-pack <id> <outName>     → out/<outName>.mp4
// public 全体（3GB超）を毎回コピーしないよう、kotonoha と必要フォントだけを out/_kotonoha_public に集めてバンドルする。
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { bundle } = require("@remotion/bundler");
const { openBrowser, selectComposition, renderStill, renderMedia } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const publicSubset = path.join(root, "out", "_kotonoha_public");
const COMP = "Kotonoha";
const chromiumOptions = { gl: "angle" }; // 炎を WebGL で描くため

const NEEDED_FONTS = [
  "ShipporiMincho-Medium.ttf",
  "ShipporiMincho-SemiBold.ttf",
  "GenkaiMincho.ttf",
  "ToroNoGlitchMinchoH3.otf",
  "CormorantGaramond-Italic-VF.ttf",
];
// Other compositions imported by Root also load these fonts at module scope.
const ROOT_FONTS = ["瀞ノグリッチ明朝H2.otf", "CormorantGaramond-VF.ttf", "NotoSerifJP-VF.ttf", "DotGothic16.ttf"];

function copyFileIfChanged(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) {
    fs.copyFileSync(src, dst);
  }
}

function copyDir(rel) {
  const src = path.join(root, "public", rel);
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const r = path.join(rel, ent.name);
    if (ent.isDirectory()) {
      copyDir(r);
      continue;
    }
    copyFileIfChanged(path.join(root, "public", r), path.join(publicSubset, r));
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
  const pack = mode === "short-pack" || mode === "short-pack-still";
  const short = pack || mode === "short" || mode === "short-still";
  if (pack && !/^(weathering|farewell|glitch)-(titled|clean)$/.test(a)) {
    throw new Error("Use a pack ID such as weathering-titled, farewell-clean or glitch-clean.");
  }
  if (mode === "short-pack" && (!b || path.basename(b) !== b || b.includes(":"))) {
    throw new Error("Specify an output name without a directory.");
  }
  copyDir("kotonoha");
  for (const font of short && !pack ? NEEDED_FONTS.concat(ROOT_FONTS) : NEEDED_FONTS) {
    copyFileIfChanged(
      path.join(root, "public", "fonts", font),
      path.join(publicSubset, "fonts", font),
    );
  }

  const serveUrl = await bundle({
    entryPoint: path.join(root, "src", pack ? "Kotonoha/short-pack-entry.ts" : short ? "index.ts" : "Kotonoha/entry.tsx"),
    publicDir: publicSubset,
  });
  const id = pack ? `KotonohaShort-${a}` : short ? "KotonohaShort" : COMP;
  const composition = await selectComposition({ serveUrl, id, chromiumOptions });

  if (mode === "still" || mode === "short-still" || mode === "short-pack-still") {
    const outDir = path.join(root, "out", pack ? "kotonoha_short_pack" : short ? "kotonoha_short_check" : "kotonoha_check");
    const frames = process.argv.slice(pack ? 4 : 3).join(" ").split(/[,\s]+/).filter(Boolean).map((v) => (short ? Number(v) : Math.round(Number(v) * composition.fps)));
    if (!frames.length || frames.some((f) => !Number.isInteger(f) || f < 0 || f >= composition.durationInFrames)) {
      throw new Error(`Specify frame numbers from 0 to ${composition.durationInFrames - 1}`);
    }
    fs.mkdirSync(outDir, { recursive: true });
    const browser = await openBrowser("chrome", { chromiumOptions });
    try {
      for (const f of frames) {
        const output = path.join(outDir, pack ? `${a}_${f}.jpg` : `${short ? f : (f / composition.fps).toFixed(2).padStart(6, "0")}.jpg`);
        await renderStill({
          serveUrl,
          chromiumOptions,
          composition,
          puppeteerInstance: browser,
          frame: f,
          output,
          imageFormat: "jpeg",
          scale: short ? 1 : 0.75,
        });
        console.log(output);
      }
    } finally {
      await browser.close({ silent: true });
    }
  } else if (mode === "preview") {
    const s = Math.round(Number(a) * composition.fps);
    const e = Math.min(composition.durationInFrames - 1, Math.round(Number(b) * composition.fps) - 1);
    const output = path.join(root, "out", `${c || "kotonoha_preview"}.mp4`);
    await renderMedia({
      serveUrl,
      chromiumOptions,
      composition,
      codec: "h264",
      outputLocation: output,
      frameRange: [s, e],
      crf: 22,
      scale: 0.5,
      concurrency: 4,
      timeoutInMilliseconds: 180000,
      onProgress: progressLogger("preview"),
      logLevel: process.env.LOGLEVEL || "info",
    });
    console.log(output);
  } else if (mode === "full") {
    const name = a || "v1";
    const dir = path.join(root, "out", "kotonoha_seg", name);
    fs.mkdirSync(dir, { recursive: true });
    const total = composition.durationInFrames;
    const parts = [];
    const t0 = Date.now();
    for (let from = 0; from < total; from += 360) {
      const file = path.join(dir, `${String(from).padStart(5, "0")}.mp4`);
      parts.push(file);
      if (fs.existsSync(file)) continue;
      const tmp = file.replace(".mp4", ".part.mp4");
      for (const concurrency of [3, 2, 1]) {
        try {
          await renderMedia({ serveUrl, chromiumOptions, composition, codec: "h264", crf: 17, muted: true, concurrency, timeoutInMilliseconds: 180000, outputLocation: tmp, frameRange: [from, Math.min(total, from + 360) - 1] });
          fs.renameSync(tmp, file);
          break;
        } catch (e) {
          console.log(`${from}: 同時数${concurrency}で失敗 ${String(e.message).slice(0, 160)}`);
          if (concurrency === 1) throw e;
        }
      }
      console.log(`${Math.min(total, from + 360)}/${total} (${Math.round((Date.now() - t0) / 1000)}s)`);
    }
    const list = path.join(dir, "list.txt");
    fs.writeFileSync(list, parts.map((f) => `file '${path.basename(f)}'`).join("\n"));
    const output = path.join(root, "out", `Kotonoha_MV_${name}.mp4`);
    const wav = path.join(root, "public", "kotonoha", "audio.wav");
    execFileSync("npx", ["remotion", "ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", `"${list}"`, "-i", `"${wav}"`, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", `"${output}"`], { cwd: root, shell: true, stdio: "inherit" });
    console.log(output);
  } else if (mode === "short" || mode === "short-pack") {
    const output = path.join(root, "out", pack ? `${b}.mp4` : "Kotonoha_Short_v1.mp4");
    await renderMedia({
      serveUrl,
      chromiumOptions,
      composition,
      codec: "h264",
      outputLocation: output,
      crf: 18,
      concurrency: 2,
      timeoutInMilliseconds: 180000,
      onProgress: progressLogger(mode),
    });
    console.log(output);
  } else {
    console.log("usage: still <seconds> | preview <start> <end> <name> | full <version> | short-still <frames...> | short | short-pack-still <id> <frames...> | short-pack <id> <outName>");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

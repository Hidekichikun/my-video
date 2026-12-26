// 二重面相 MV の書き出し（src/NijuMenso）
//   node scripts/render_niju_menso.cjs still <曲の秒,...> [名前,...]  → out/niju_menso_proto_stills/<名前または秒>.jpg（NIJU_OUT で置き場を変えられる）
//   node scripts/render_niju_menso.cjs full-stills                    → out/niju_menso_full_stills/（全12セクションの代表16枚）
//   node scripts/render_niju_menso.cjs range <開始秒> <終了秒> [出力名] → out/<出力名>.mp4（区間プレビュー。音つき）
//   node scripts/render_niju_menso.cjs full [出力名]                  → out/niju_menso_full_v1.mp4（全編。区間ごとに書くので、止まっても続きから）
//   node scripts/render_niju_menso.cjs proto                          → out/niju_menso_proto_045_119.mp4（0:45.0〜1:19.0）
// public 全体を毎回コピーしないよう、必要な素材だけを out/_niju_public に集めてバンドルする。
// 音は元の wav から直接付ける（AAC の二重変換と遅れを避ける）。
// 生成動画は public/niju-menso/clips/ に置くだけでよい（毎回ここで有無を調べ直す）。
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { bundle } = require("@remotion/bundler");
const { openBrowser, selectComposition, renderStill, renderMedia } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
const pub = path.join(root, "out", "_niju_public");
const FPS = 30;
const chromiumOptions = { gl: "angle" };
const CONCURRENCY = Number(process.env.NIJU_CONCURRENCY || 8);
const CHUNK = 600; // full の1区間（20秒）

const FULL_STILLS = [
  [8.5, "01_Intro_刷りの3連打"], [20.0, "02_Intro_白目のピンク1点"], [30.1, "03_Verse1_鏡像の舌"], [39.8, "04_Verse1_指さし"],
  [57.98, "05_Pre1_WhoAmI"], [64.95, "06_Chorus1_枠の突破と完全な翼"], [87.62, "07_Post_額縁に収まる誤植"], [90.6, "08_Verse2_値札"],
  [107.2, "09_Verse2_自由の抜き型"], [126.05, "10_Pre2_切り抜きの奥の目"], [133.3, "11_Chorus2_校正台と枠外の翼"], [156.1, "12_Breakdown_検品スタンプ"],
  [161.9, "13_Breakdown_TwoFaced"], [163.8, "14_Breakdown_BothAreMine"], [175.5, "15_Bridge_ピンクの呼吸"], [189.0, "16_Bridge_ピンクの涙"],
  [198.8, "17_Bridge_翼を手放す"], [209.9, "18_Final_STET"], [232.0, "19_Final_ピンク100"], [238.3, "20_Final_統合顔"],
  [250.4, "21_Outro_人型の空白"], [257.6, "22_Outro_校了"],
];

const copy = (rel) => {
  const s = path.join(root, "public", rel);
  if (fs.statSync(s).isDirectory()) return fs.readdirSync(s).forEach((f) => copy(path.join(rel, f)));
  const d = path.join(pub, rel);
  fs.mkdirSync(path.dirname(d), { recursive: true });
  fs.copyFileSync(s, d);
};
const ffmpeg = (args) => execFileSync("npx", ["remotion", "ffmpeg", "-y", "-v", "error", ...args.map((a) => (/[\s"]|[^\x20-\x7e]/.test(a) || /[\\/]/.test(a) ? `"${a}"` : a))], { cwd: root, shell: true, stdio: "inherit" });
/** 無音の映像に、曲の from 秒目からの音を付ける */
const mux = (silent, from, dur, out) => {
  const wav = path.join(root, "public/niju-menso/audio.wav");
  ffmpeg(["-i", silent, "-ss", String(from), "-t", String(dur), "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", out]);
};

async function main() {
  const [mode, a, b, c] = process.argv.slice(2);
  if (!["still", "full-stills", "range", "full", "proto"].includes(mode)) return console.log("usage: still <秒,...> [名前,...] | full-stills | range <開始秒> <終了秒> [出力名] | full [出力名] | proto");
  execFileSync("python", [path.join(root, "scripts/niju_menso_assets.py"), "clips"], { cwd: root, stdio: "inherit" });
  copy("niju-menso");
  for (const f of ["ShipporiMincho-SemiBold.ttf", "OtsutomeFont_Ver3_16.ttf"]) copy(path.join("fonts", f));
  const serveUrl = await bundle({ entryPoint: path.join(root, "src/NijuMenso/entry.tsx"), publicDir: pub });
  console.log("bundled");
  const composition = await selectComposition({ serveUrl, id: mode === "proto" ? "NijuMensoProto" : "NijuMenso", chromiumOptions });

  if (mode === "still" || mode === "full-stills") {
    const dir = path.join(root, process.env.NIJU_OUT || (mode === "still" ? "out/niju_menso_proto_stills" : "out/niju_menso_full_stills"));
    fs.mkdirSync(dir, { recursive: true });
    const names = (b || "").split(",");
    const list = mode === "still" ? a.split(",").map((s, i) => [Number(s), names[i] || Number(s).toFixed(2).padStart(6, "0")]) : FULL_STILLS;
    const browser = await openBrowser("chrome", { chromiumOptions });
    for (const [s, name] of list) {
      const output = path.join(dir, `${name}.jpg`);
      await renderStill({ serveUrl, composition, puppeteerInstance: browser, chromiumOptions, frame: Math.min(composition.durationInFrames - 1, Math.round(s * FPS)), output, imageFormat: "jpeg", jpegQuality: 90, timeoutInMilliseconds: 120000 });
      console.log(output);
    }
    await browser.close({ silent: true });
    return;
  }

  const render = async (frameRange, outputLocation, label) => {
    const t0 = Date.now();
    let last = 0;
    await renderMedia({
      serveUrl, composition, chromiumOptions, codec: "h264", crf: 19, muted: true, frameRange, concurrency: CONCURRENCY, timeoutInMilliseconds: 180000, outputLocation, imageFormat: "jpeg", jpegQuality: 95,
      onProgress: ({ progress }) => {
        if (progress < last + 0.25) return;
        last = progress;
        console.log(`${label} ${Math.round(progress * 100)}% (${Math.round((Date.now() - t0) / 1000)}s)`);
      },
    });
  };

  if (mode === "full") {
    // 区間ごとの映像を out/_niju_parts に貯め、最後につないで音を付ける。素材やコードを直したら NIJU_FRESH=1 で最初から
    const parts = path.join(root, "out/_niju_parts");
    if (process.env.NIJU_FRESH) fs.rmSync(parts, { recursive: true, force: true });
    fs.mkdirSync(parts, { recursive: true });
    const list = [];
    for (let f = 0; f < composition.durationInFrames; f += CHUNK) {
      const to = Math.min(f + CHUNK, composition.durationInFrames) - 1;
      const file = path.join(parts, `${String(f).padStart(5, "0")}_${String(to).padStart(5, "0")}.mp4`);
      list.push(file);
      if (fs.existsSync(file)) { console.log("済み", path.basename(file)); continue; }
      const tmp = file.replace(/\.mp4$/, ".tmp.mp4");
      await render([f, to], tmp, path.basename(file, ".mp4"));
      fs.renameSync(tmp, file);
    }
    const txt = path.join(parts, "list.txt");
    fs.writeFileSync(txt, list.map((f) => `file '${path.basename(f)}'`).join("\n"));
    const silent = path.join(parts, "silent.mp4");
    ffmpeg(["-f", "concat", "-safe", "0", "-i", txt, "-c", "copy", silent]);
    const out = path.join(root, "out", `${a || "niju_menso_full_v1"}.mp4`);
    mux(silent, 0, composition.durationInFrames / FPS, out);
    fs.unlinkSync(silent);
    console.log(out);
    return;
  }

  const proto = mode === "proto";
  const from = proto ? 45 : Number(a), to = proto ? 79 : Number(b);
  const name = proto ? "niju_menso_proto_045_119" : c || `niju_menso_range_${Math.round(from)}_${Math.round(to)}`;
  const silent = path.join(root, `out/_${name}_silent.mp4`);
  const f0 = Math.round(from * FPS), f1 = Math.min(Math.round(to * FPS), proto ? Infinity : composition.durationInFrames);
  await render(proto ? undefined : [f0, f1 - 1], silent, name);
  const out = path.join(root, "out", `${name}.mp4`);
  mux(silent, f0 / FPS, (f1 - f0) / FPS, out);
  fs.unlinkSync(silent);
  console.log(out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

// Astra insert renderer. Run 'node Astra/render.cjs full' for the complete cut.
const fs = require("node:fs");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill, renderMedia } = require("@remotion/renderer");

const root = path.resolve(__dirname, "..");
process.env.TEMP = process.env.TMP = path.join(root,"out","_astra_tmp");
fs.mkdirSync(process.env.TEMP,{recursive:true});
const publicSubset = path.join(root, "out", "_astra_public");
const COMP = "ImNotThatStrong-Astra";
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
  fs.mkdirSync(path.join(root,"out","astra_check"),{recursive:true});
  copyDir("im-not-that-strong");
  const serveUrl = await bundle({ entryPoint: path.join(root, "Astra", "entry.tsx"), publicDir: publicSubset });
  const envVariables = {REMOTION_ASTRA_PLATES: "1"};
  const composition = await selectComposition({ serveUrl, id: COMP, envVariables });

  if (mode === "plates" || mode === "full") {
    for (const [start,end] of [[1059,1109],[1476,1504],[2682,2726],[3099,3126],[4458,4485],[4785,4955]]) {
      const outputLocation = path.join(root,"out","astra_check",start+".mp4");
      await renderMedia({serveUrl,composition,envVariables,codec:"h264",crf:15,muted:true,concurrency:2,timeoutInMilliseconds:180000,outputLocation,frameRange:[start,end],onProgress:progressLogger(String(start))});
    }
    if (mode === "full") require("node:child_process").execFileSync("python",[path.join(__dirname,"finish.py")],{stdio:"inherit"});
  } else if (mode === "still") {
    const outDir = path.join(root, "out", "astra_check");
    fs.mkdirSync(outDir, { recursive: true });
    for (const f of a.split(",").map(Number)) {
      const output = path.join(outDir, `${f}.jpg`);
      await renderStill({ serveUrl, composition, envVariables, frame: f, output, imageFormat: "jpeg", scale: 0.5 });
      console.log(output);
    }
  } else if (mode === "preview") {
    const s = Math.round(Number(a) * FPS);
    const e = Math.min(composition.durationInFrames - 1, Math.round(Number(b) * FPS) - 1);
    const output = path.join(root, "out", `${c || "astra_preview"}.mp4`);
    await renderMedia({
      serveUrl, composition, envVariables, codec: "h264", outputLocation: output, frameRange: [s, e], crf: 23,
      scale: 0.5, concurrency: 2, onProgress: progressLogger("preview"), logLevel: process.env.LOGLEVEL || "info",
    });
    console.log(output);
  } else {
    console.log("usage: still <frames> | preview <start> <end> <name> | plates | full");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});






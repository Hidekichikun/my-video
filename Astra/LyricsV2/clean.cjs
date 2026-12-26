// Render clean backgrounds for the two lyric flips.
const fs = require("node:fs");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill } = require("@remotion/renderer");

const root = path.resolve(__dirname, "../..");
process.env.TEMP = process.env.TMP = path.join(root,"out","_lyrics_tmp");
fs.mkdirSync(process.env.TEMP,{recursive:true});
const publicSubset = path.join(root, "out", "_lyrics_public");
const COMP = "ImNotThatStrong-Astra";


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

async function main() {

  fs.mkdirSync(path.join(root,"out","lyrics_check"),{recursive:true});
  copyDir("im-not-that-strong");
  const serveUrl = await bundle({ entryPoint: path.join(root, "Astra", "entry.tsx"), publicDir: publicSubset });
  const envVariables = {REMOTION_ASTRA_PLATES: "1"};
  const composition = await selectComposition({ serveUrl, id: COMP, envVariables });

  for (const f of [491,503,517,3821,3834,3850,3872]) {
    const output=path.join(root,"out","lyrics_check",f+".png");
    await renderStill({serveUrl,composition,envVariables,frame:f,output,imageFormat:"png"});
    console.log(output);
  }
}
main().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)});


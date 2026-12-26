const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..');
process.env.TEMP=process.env.TMP=path.join(root,'out','_v3tmp');
fs.mkdirSync(process.env.TEMP,{recursive:true});
const {bundle}=require('@remotion/bundler');
const {renderFrames,selectComposition}=require('@remotion/renderer');
async function run(){
 const rows=require('./lines.json');
 const frames=rows.flatMap(l=>{const last=Math.floor(l.end*30+0.0001),first=last-(l.start===125.38?40:30);return Array.from({length:last-first+1},(_,i)=>first+i);});
 const outputDir=path.join(root,'out','v3strips');
 fs.mkdirSync(outputDir,{recursive:true});
 const pub=path.join(root,'out','_v3public');
 fs.mkdirSync(pub,{recursive:true});
 fs.cpSync(path.join(root,'public','im-not-that-strong'),path.join(pub,'im-not-that-strong'),{recursive:true});
 let source=fs.readFileSync(path.join(root,'Astra','ImNotThatStrong','index.tsx'),'utf8');
 source=source.replaceAll('from "./','from "../ImNotThatStrong/').replace('const frame = useCurrentFrame();','const frame = frames[useCurrentFrame()];').replace('const activeLyric = LYRICS.find','const activeLyric = LYRICS.find').replace('{activeLyric &&','{false && activeLyric &&').replace('backgroundColor: "#1d1f24", overflow: "hidden"','backgroundColor: "#1d1f24", overflow: "hidden", width:1920,height:1080, left:-400,top:-892');
 source+='\nimport {Composition,registerRoot} from "remotion";\nconst frames='+JSON.stringify(frames)+';\nregisterRoot(()=> <Composition id="Strips" width={1120} height={152} durationInFrames={frames.length} fps={30} component={ImNotThatStrong}/>);';
 const entryPoint=path.join(__dirname,'strip-entry.jsx');
 const ts=require('typescript');
 fs.writeFileSync(entryPoint,ts.transpile(source,{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}));
 const serveUrl=await bundle({entryPoint,publicDir:pub});
 const envVariables={REMOTION_ASTRA_PLATES:"1"};
 const composition=await selectComposition({port:18641,serveUrl,id:'Strips',envVariables});
 fs.writeFileSync(path.join(outputDir,'frames.json'),JSON.stringify(frames));
 await renderFrames({port:18642,composition,serveUrl,envVariables,outputDir,imageFormat:'png',imageSequencePattern:'clean-[frame].[ext]',concurrency:2,timeoutInMilliseconds:180000,onStart:()=>console.log('start'),onFrameUpdate:n=>{if(n%40===0)console.log(n)}});
 fs.unlinkSync(entryPoint);
}
run().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)});


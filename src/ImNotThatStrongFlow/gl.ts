import { staticFile } from "remotion";

/**
 * 絵を細かい網目（メッシュ）で変形して描く小さな WebGL レンダラー。
 * グリッチの場面では同じ画面に何枚も描くので、GL は1つだけ共有し、描いた結果を各 canvas に写す。
 * 座標は uv（左上が0）→ rect で画面の px → カメラ、の順に変換する。
 */
export const W = 1920;
export const H = 1080;
const GRID = 48;
/** 翼の付け根から羽先までを何段階の時間差で動かすか */
export const WING_STEPS = 9;

export type LayerKind = "still" | "wing" | "hair" | "dress" | "angle";
const KIND: Record<LayerKind, number> = { still: 0, wing: 1, hair: 2, dress: 3, angle: 4 };

export interface Camera {
  x: number;
  y: number;
  scale: number;
  originY: number;
}

export interface Draw {
  tex: string;
  /** 重ねて混ぜる絵（黒→白） */
  tex2?: string;
  mix?: number;
  /** 下から上へ染まる境目 [下端, 上端]（0=絵の下端 1=上端） */
  grad?: [number, number];
  kind: LayerKind;
  rect: [number, number, number, number];
  cam: Camera;
  t: number;
  phase?: number;
  amp?: number;
  opacity?: number;
  /** 明るさ・コントラスト・彩度 */
  tone?: [number, number, number];
  pivot?: [number, number];
  /** 付け根→羽先の [角度rad, 横倍率, 縦倍率, 下がり] を WING_STEPS 個並べたもの */
  wing?: Float32Array;
  mirror?: boolean;
  /** 左上から差す光が、輪郭の光側だけを照らす強さ 0..1 */
  light?: number;
  /** 四辺をぼかして背景になじませる */
  mask?: boolean;
}

const VERT = `#version 300 es
in vec2 p;
out vec2 vUv;
uniform vec4 uRect; uniform vec4 uCam; uniform vec2 uPivot;
uniform vec4 uWing[${WING_STEPS}];
uniform float uT, uPhase, uAmp; uniform int uKind; uniform bool uMirror;
vec2 rot(vec2 d, float a){ float c=cos(a), s=sin(a); return vec2(c*d.x-s*d.y, s*d.x+c*d.y); }
// 体全体の呼吸と重心移動。足元は動かず、上へ行くほど動く（全パーツ共通なので継ぎ目が出ない）
vec2 body(vec2 q){
  float up = 1.0 - smoothstep(0.25, 0.66, q.y);
  float head = max(0.0, 0.31 - q.y);
  return vec2(0.0032*sin(uT*0.55)*up + 0.030*sin(uT*0.7+0.5)*head, -0.0020*sin(uT*1.25)*up);
}
void main(){
  vUv = p; vec2 q = p;
  if (uKind == 1) {
    vec2 d = q - uPivot;
    float r = clamp(length(d)/0.68, 0.0, 1.0);
    float f = r*float(${WING_STEPS - 1}); int i = int(min(floor(f), float(${WING_STEPS - 2})));
    vec4 w = mix(uWing[i], uWing[i+1], f-float(i));
    float wave = uAmp*sin(uT*1.5 - r*2.8 + uPhase)*r*r;
    q = uPivot + rot(d*w.yz, w.x + wave) + vec2(0.0, w.w);
    if (uMirror) q.x = 1.0 - q.x;
    q += body(uPivot);
  } else if (uKind == 2) {
    float h = max(0.0, q.y-0.2);
    float k = pow(h*1.4, 1.3)*uAmp;
    q.x += k*(0.028*sin(uT*0.9 - h*5.0 + uPhase) + 0.010*sin(uT*1.75 - h*9.0 + uPhase*2.0));
    q += body(p);
  } else if (uKind == 3) {
    float k = smoothstep(0.50, 0.95, q.y)*smoothstep(0.02, 0.35, abs(q.x-0.5))*uAmp;
    q += k*vec2(0.012*sin(uT*1.2 - p.y*7.0 + p.x*5.0), 0.008*sin(uT*1.35 - p.x*11.0));
    q += body(p);
  } else if (uKind == 4) {
    float asp = uRect.z/uRect.w;
    vec2 d = (q - uPivot)*vec2(asp, 1.0);
    float r = length(d);
    float side = smoothstep(0.05, 0.30, abs(d.x));
    float s = sin(uT*1.15 - r*2.4 + uPhase);
    d = rot(d, uAmp*s*side*sign(d.x));
    d.x *= 1.0 + 0.5*uAmp*side*s;
    q = uPivot + d/vec2(asp, 1.0);
    float low = smoothstep(0.42, 0.95, p.y)*(1.0-side);
    q.x += 0.16*uAmp*low*sin(uT*0.9 - p.y*6.0);
    q.y -= 0.0018*sin(uT*1.25)*(1.0-smoothstep(0.2, 0.7, p.y));
  } else { q += body(p); }
  vec2 px = uRect.xy + q*uRect.zw;
  vec2 o = vec2(${W / 2}.0, uCam.w);
  px = o + uCam.xy + (px - o)*uCam.z;
  gl_Position = vec4(px.x/${W / 2}.0 - 1.0, 1.0 - px.y/${H / 2}.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB; uniform float uMix, uOpacity; uniform vec3 uTone; uniform vec2 uGrad; uniform bool uMask; uniform int uKind; uniform float uLight; uniform bool uMirror;
uniform vec4 uBoxA, uBoxB;
vec4 pick(sampler2D s, vec4 box, vec2 uv){
  vec2 q = (uv - box.xy)/box.zw;
  vec4 c = texture(s, q);
  return q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ? vec4(0.0) : c;
}
void main(){
  float m = uMix;
  if (uGrad.y > uGrad.x) m = 1.0 - smoothstep(uGrad.x, uGrad.y, 1.0 - vUv.y);
  vec4 c = mix(pick(uA, uBoxA, vUv), pick(uB, uBoxB, vUv), m);
  if (c.a < 0.002) discard;
  vec3 k = c.rgb/c.a*uTone.x;
  k = (k-0.5)*uTone.y + 0.5;
  k = mix(vec3(dot(k, vec3(0.213, 0.715, 0.072))), k, uTone.z);
  if (abs(uLight) > 0.001) {
    vec2 dir = vec2(uMirror ? 0.0028 : -0.0028, -0.0022);
    float rim = clamp(c.a - pick(uA, uBoxA, vUv + dir).a, 0.0, 1.0) + 0.3*clamp(c.a - pick(uA, uBoxA, vUv + dir*2.6).a, 0.0, 1.0);
    float side = 1.0 - smoothstep(0.1, 0.8, gl_FragCoord.x/1920.0);
    if (uLight < 0.0) rim = 0.0; // 負の値は、輪郭なしで面だけ照らす
    k += abs(uLight)*side*(rim*vec3(0.72, 0.70, 0.66) + k*0.45);
  }
  float a = c.a*uOpacity;
  // 翼の絵は端で切れているので、切り口が見えないよう先を溶かす
  if (uKind == 1) a *= smoothstep(0.0,0.09,vUv.x)*smoothstep(0.0,0.09,1.0-vUv.x)*smoothstep(0.0,0.09,1.0-vUv.y);
  if (uMask) a *= smoothstep(0.0,0.07,vUv.x)*smoothstep(0.0,0.07,1.0-vUv.x)*smoothstep(0.0,0.03,vUv.y)*smoothstep(0.0,0.14,1.0-vUv.y);
  o = vec4(clamp(k, 0.0, 1.0)*a, a);
}`;

/** 透明な余白を切り詰めた絵。box は元の絵の中での位置 [左, 上, 幅, 高さ]（0..1） */
interface Sprite {
  tex: WebGLTexture;
  box: [number, number, number, number];
}

/** 透明でない範囲を調べる（GPUメモリを節約するため、余白はテクスチャに載せない） */
async function trim(img: ImageBitmap): Promise<{ img: ImageBitmap; box: Sprite["box"] }> {
  const { width: w, height: h } = img;
  const s = 4;
  const c = new OffscreenCanvas(Math.ceil(w / s), Math.ceil(h / s));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w / s, h / s);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let [x0, y0, x1, y1] = [c.width, c.height, 0, 0];
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (d[(y * c.width + x) * 4 + 3] > 2) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  if (x1 <= x0) return { img, box: [0, 0, 1, 1] };
  const left = Math.max(0, (x0 - 2) * s);
  const top = Math.max(0, (y0 - 2) * s);
  const cw = Math.min(w, (x1 + 2) * s) - left;
  const ch = Math.min(h, (y1 + 2) * s) - top;
  const cropped = await createImageBitmap(img, left, top, cw, ch, { premultiplyAlpha: "premultiply" });
  img.close();
  return { img: cropped, box: [left / w, top / h, cw / w, ch / h] };
}

interface Renderer {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  loc: (n: string) => WebGLUniformLocation | null;
  textures: Map<string, Sprite>;
  count: number;
}

let renderer: Renderer | null = null;
let loading: Promise<void> | null = null;

function create(): Renderer {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error("WebGL2 が使えません（レンダー時は chromiumOptions.gl を angle にする）");
  const prog = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  gl.useProgram(prog);

  const verts: number[] = [];
  const idx: number[] = [];
  for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) verts.push(x / GRID, y / GRID);
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const a = y * (GRID + 1) + x;
      idx.push(a, a + 1, a + GRID + 1, a + 1, a + GRID + 2, a + GRID + 1);
    }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.viewport(0, 0, W, H);

  const cache = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => {
    if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n));
    return cache.get(n) ?? null;
  };
  gl.uniform1i(loc("uA"), 0);
  gl.uniform1i(loc("uB"), 1);
  return { gl, canvas, loc, textures: new Map(), count: idx.length };
}

/** 使う絵をすべて読み込む。終わるまで Remotion 側で delayRender して待つ */
export function loadTextures(files: string[]): Promise<void> {
  if (!loading) {
    loading = (async () => {
      const r = create();
      const { gl } = r;
      await Promise.all(
        files.map(async (file) => {
          const res = await fetch(staticFile(`im-not-that-strong/${file}`));
          if (!res.ok) throw new Error(`絵を取得できない (${res.status}): ${file}`);
          const source = await createImageBitmap(await res.blob(), {
            premultiplyAlpha: "premultiply",
            // 2048pxの絵は画面で最大1520pxほどにしか映らないので、GPUメモリを節約する
            ...(file.includes("_hd/") ? { resizeWidth: 1536, resizeHeight: 1536, resizeQuality: "high" as const } : {}),
          }).catch((e) => {
            throw new Error(`絵を開けない: ${file} ${e}`);
          });
          const { img, box } = await trim(source);
          const tex = gl.createTexture()!;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          img.close();
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          r.textures.set(file, { tex, box });
        })
      );
      renderer = r;
    })();
  }
  return loading;
}

export function paint(target: HTMLCanvasElement, draws: Draw[]) {
  // 写し先は CPU 側に置く。グリッチでは十数枚重なるので、GPU メモリに置くとブラウザが落ちる
  const ctx = target.getContext("2d", { willReadFrequently: true });
  if (!renderer || !ctx) return;
  const { gl, loc, textures, count, canvas } = renderer;
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  for (const d of draws) {
    const opacity = d.opacity ?? 1;
    if (opacity <= 0.003) continue;
    const a = textures.get(d.tex);
    const b = textures.get(d.tex2 ?? d.tex);
    if (!a || !b) throw new Error(`絵が読み込まれていない: ${d.tex} ${d.tex2 ?? ""}`);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b.tex);
    gl.uniform4f(loc("uBoxA"), ...a.box);
    gl.uniform4f(loc("uBoxB"), ...b.box);
    gl.uniform4f(loc("uRect"), ...d.rect);
    gl.uniform4f(loc("uCam"), d.cam.x, d.cam.y, d.cam.scale, d.cam.originY);
    gl.uniform2f(loc("uPivot"), ...(d.pivot ?? [0.5, 0.5]));
    if (d.wing) gl.uniform4fv(loc("uWing"), d.wing);
    gl.uniform1f(loc("uT"), d.t);
    gl.uniform1f(loc("uPhase"), d.phase ?? 0);
    gl.uniform1f(loc("uAmp"), d.amp ?? 0);
    gl.uniform1i(loc("uKind"), KIND[d.kind]);
    gl.uniform1i(loc("uMirror"), d.mirror ? 1 : 0);
    gl.uniform1i(loc("uMask"), d.mask ? 1 : 0);
    gl.uniform1f(loc("uMix"), d.tex2 ? d.mix ?? 0 : 0);
    gl.uniform2f(loc("uGrad"), ...(d.grad ?? [0, 0]));
    gl.uniform1f(loc("uOpacity"), opacity);
    gl.uniform1f(loc("uLight"), d.light ?? 0);
    gl.uniform3f(loc("uTone"), ...(d.tone ?? [1, 1, 1]));
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  }
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(canvas, 0, 0);
}

import React, { useLayoutEffect, useRef } from 'react';

/**
 * 画面の両端から立つ炎。時刻から直接計算して描くので、ループの継ぎ目が無く何fpsでもなめらかに動く。
 * GL は1つだけ共有し、描いた結果を各 canvas に写す。黒地なので screen で重ねる。
 */
const W = 1280;
const H = 720;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform float uT, uGrow, uGold;
float hash(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a*noise(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 7.1; a *= 0.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy/vec2(${W}.0, ${H}.0);
  bool right = uv.x > 0.5;
  float d = right ? 1.0 - uv.x : uv.x;
  // 左右で別々に揺れるよう、模様の場所と時刻をずらす
  float s = right ? 41.7 : 3.2;
  float t = uT + (right ? 2.7 : 0.0);
  float y = uv.y - 0.03;
  float reach = 0.085 + 0.09*uGrow;
  float tall = (0.17 + 0.33*uGrow)*exp(-pow(d/reach, 1.5));
  tall *= 0.62 + 0.76*noise(vec2(d*13.0 + s, t*0.75));
  vec2 q = vec2(d*17.0 + s, y*4.6 - t*1.75);
  // 上へ行くほど大きくうねらせ、炎の舌に見せる
  q.x += (noise(vec2(d*6.0 + s, y*3.5 - t*1.1)) - 0.5)*(0.7 + 5.0*y);
  float n = fbm(q + 0.8*vec2(fbm(q*0.9 + 11.0), fbm(q*0.8 - 5.0)));
  float k = y/max(tall, 0.001);
  float heat = clamp((n*1.75 + 0.22 - k)*1.15, 0.0, 1.0)*smoothstep(0.004, 0.09, tall);
  heat *= 1.0 - 0.25*smoothstep(0.0, 1.0, k);
  vec3 deep = mix(vec3(0.62, 0.035, 0.03), vec3(0.80, 0.16, 0.025), uGold);
  vec3 mid = mix(vec3(0.95, 0.20, 0.05), vec3(1.0, 0.47, 0.09), uGold);
  vec3 core = mix(vec3(1.0, 0.46, 0.16), vec3(1.0, 0.70, 0.29), uGold);
  vec3 c = mix(mix(deep, mid, smoothstep(0.18, 0.55, heat)), core, smoothstep(0.55, 1.0, heat));
  o = vec4(c*smoothstep(0.0, 0.5, heat), 1.0);
}`;

type Shared = { gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; set: (n: string, v: number) => void };
let shared: Shared | null = null;

const create = (): Shared => {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('炎の描画に WebGL2 が必要（レンダー時は chromiumOptions.gl を angle にする）');
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0, 1); }'],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, W, H);
  return { gl, canvas, set: (n, v) => gl.uniform1f(gl.getUniformLocation(program, n), v) };
};

export const Flame: React.FC<{ t: number; grow: number; gold: number; opacity: number }> = ({
  t,
  grow,
  gold,
  opacity,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (shared?.gl.isContextLost()) shared = null;
    shared ??= create();
    const { gl, canvas, set } = shared;
    set('uT', t);
    set('uGrow', grow);
    set('uGold', gold);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ref.current!.getContext('2d')!.drawImage(canvas, 0, 0);
  }, [t, grow, gold]);
  return (
    <canvas
      ref={ref}
      width={W}
      height={H}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'screen', opacity }}
    />
  );
};

import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, cancelRender, continueRender, delayRender, Img, random } from 'remotion';
import { KOTONOHA_ASSETS, KOTONOHA_FPS } from './assets';
import { crackData } from './crackShards';
import { ease } from './Effects';
import { Blaze, Temple } from './VisualStage';

/**
 * 二番サビの入り。小面にひびが走り、息継ぎで闇に落ち、サビの頭で砕けて般若が現れる。
 * 本編だけで使う（縦ショートは VisualStage の従来の切り替わりのまま）。
 */
const { masks } = KOTONOHA_ASSETS;
/** 「腐ってゆく」の打点で面のアップへ切り替える */
const FROM = 172.54;
const BREATH = 174.16;
const BURST = 174.4;
const SECOND_HIT = 174.95;
/** 次の拍。ここで般若をかぶった姫の引きの絵へ切り替わる */
export const AWAKENING_END = 176.53;

export const awakeningCovers = (t: number) => t >= FROM && t < AWAKENING_END;

// 小面の切り抜き（586 × 870）を画面に置く大きさ
const W = 618;
const H = 917;
type Point = [number, number];
const impact: Point = [W * 0.53, H * 0.3];

const gofun = 'sepia(.42) contrast(1.16) saturate(.72)';

// ひびは音の打点ごとに一気に走り、間はじわじわ進む
const snaps: [number, number][] = [
  [172.6, 0.2],
  [172.88, 0.17],
  [173.25, 0.2],
  [173.6, 0.13],
  [173.87, 0.3],
];
const spreadAt = (t: number) =>
  snaps.reduce((sum, [at, gain]) => sum + (t > at ? gain * (1 - Math.exp(-17 * (t - at))) : 0), 0) +
  0.05 * ease(t, FROM, BREATH);
const jolt = (t: number) =>
  snaps.reduce((sum, [at, gain]) => sum + (t >= at ? 5 * gain * Math.exp(-15 * (t - at)) : 0), 0);

const CRACK_W = 879;
const CRACK_H = 1305;
const CRACK_FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uClean, uCracked, uMap;
uniform float uSpread, uHeat, uGlow, uT;
void main(){
  vec4 clean = texture(uClean, uv);
  vec4 map = texture(uMap, uv);
  float reached = smoothstep(map.r - 0.004, map.r + 0.035, uSpread);
  if (uGlow < 0.5) {
    vec4 cracked = texture(uCracked, uv);
    vec3 c = mix(clean.rgb, cracked.rgb, reached);
    o = vec4(c*clean.a, clean.a);
    return;
  }
  // 奥の火が、太い割れ目ほど強く、場所ごとにゆらいで漏れる
  float pulse = 0.82 + 0.18*sin(uT*9.0 + uv.y*11.0 + uv.x*7.0);
  float lag = smoothstep(map.r + 0.02, map.r + 0.2, uSpread);
  float core = pow(map.g, 2.4 - 1.4*uHeat)*uHeat*lag*pulse;
  float halo = map.b*uHeat*lag*pulse;
  vec3 c = vec3(1.0, 0.30, 0.07)*core*1.25 + vec3(1.0, 0.72, 0.34)*core*core*0.75 + vec3(0.95, 0.13, 0.03)*halo*0.62;
  c = min(c, 1.0)*clean.a;
  // 親が transform で隔離されて screen が効かないので、明るさをそのまま不透明度にする
  o = vec4(c, max(c.r, max(c.g, c.b)));
}`;

type Painter = { gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; set: (n: string, v: number) => void };
let painter: Promise<Painter> | null = null;

const createPainter = async (): Promise<Painter> => {
  const images = await Promise.all(
    [masks.koomoteWood, masks.koomoteCracked, masks.crackMap].map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }),
  );
  const canvas = document.createElement('canvas');
  canvas.width = CRACK_W;
  canvas.height = CRACK_H;
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('ひびの描画に WebGL2 が必要（レンダー時は chromiumOptions.gl を angle にする）');
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv = vec2(p.x, -p.y)*0.5 + 0.5; gl_Position = vec4(p, 0, 1); }'],
    [gl.FRAGMENT_SHADER, CRACK_FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  images.forEach((image, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, ['uClean', 'uCracked', 'uMap'][i]), i);
  });
  gl.viewport(0, 0, CRACK_W, CRACK_H);
  return { gl, canvas, set: (n, v) => gl.uniform1f(gl.getUniformLocation(program, n), v) };
};

const CrackSurface: React.FC<{ t: number; heat: number; brightness: number }> = ({ t, heat, brightness }) => {
  const base = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const handle = delayRender('言の葉葬 • 小面のひび');
    let live = true;
    painter ??= createPainter();
    painter
      .then(({ gl, canvas, set }) => {
        if (live) {
          set('uSpread', spreadAt(t));
          set('uHeat', heat);
          set('uT', t);
          [base, glow].forEach(({ current }, i) => {
            const context = current?.getContext('2d');
            if (!context) return;
            set('uGlow', i);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            context.clearRect(0, 0, CRACK_W, CRACK_H);
            context.drawImage(canvas, 0, 0);
          });
        }
        continueRender(handle);
      })
      .catch((error) => cancelRender(error));
    return () => {
      live = false;
    };
  }, [t, heat]);
  const fill: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  return (
    <>
      <canvas ref={base} width={CRACK_W} height={CRACK_H} style={{ ...fill, filter: `${gofun} brightness(${brightness})` }} />
      <canvas ref={glow} width={CRACK_W} height={CRACK_H} style={fill} />
    </>
  );
};

// ひびが届いた所から、欠けた塗りの粉がこぼれる
const crumbs = crackData.crumbs.map(([x, y, arrival], i) => {
  let birth: number = FROM;
  while (birth < BURST && spreadAt(birth) < arrival) birth += 1 / 120;
  return {
    x: x * W,
    y: y * H,
    birth: birth + 0.05 * random('crumb-t' + i),
    size: 0.9 + 3.6 * random('crumb-s' + i) ** 3,
    vx: (random('crumb-x' + i) - 0.5) * 70,
    vy: -20 - 60 * random('crumb-y' + i),
    spin: (random('crumb-r' + i) - 0.5) * 900,
  };
});

const Crumbs: React.FC<{ t: number; light: number }> = ({ t, light }) => (
  <svg width={W} height={H} style={{ position: 'absolute', overflow: 'visible', opacity: light }}>
    {crumbs.map(({ x, y, birth, size, vx, vy, spin }, i) => {
      const age = t - birth;
      if (age <= 0 || age > 1.3) return null;
      return (
        <path
          key={i}
          d="M-1 -.6 L.3 -1 1 -.1 .4 .8 -.7 .7Z"
          fill={i % 4 ? '#b9ab98' : '#6d523b'}
          opacity={1 - ease(age, 0.7, 1.3)}
          transform={`translate(${x + vx * age} ${y + vy * age + 520 * age * age}) rotate(${spin * age}) scale(${size})`}
        />
      );
    })}
  </svg>
);

const CrackedMask: React.FC<{ t: number }> = ({ t }) => {
  const breath = ease(t, BREATH - 0.05, BREATH + 0.04);
  const heat = 0.46 * ease(t, 173.3, 174.12) + 0.54 * breath;
  const shock = jolt(t) * (1 - breath);
  const x = shock * 3.4 * Math.sin(t * 97);
  const y = shock * 2.6 * Math.sin(t * 113 + 1);
  const scale = 0.98 + 0.17 * ease(t, FROM - 0.6, BURST + 0.6) + 0.006 * shock;
  const brightness = 0.8 * (1 - 0.88 * breath);
  return (
    <div
      style={{
        position: 'absolute',
        left: 960 - W / 2,
        top: 540 - H / 2,
        width: W,
        height: H,
        transform: `translate(${x}px,${y}px) scale(${scale}) rotate(${-2.5 * ease(t, FROM, BURST)}deg)`,
        transformOrigin: '50% 46%',
      }}
    >
      <CrackSurface t={t} heat={heat} brightness={brightness} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          maskImage: `url("${masks.koomoteWood}")`,
          maskSize: '100% 100%',
        }}
      >
        {/* 目の奥に、もう一つの面の火がともる */}
        {[0.245, 0.755].map((cx) => (
          <div
            key={cx}
            style={{
              position: 'absolute',
              left: `${cx * 100 - 13}%`,
              top: '47.4%',
              width: '26%',
              height: '5%',
              background: 'radial-gradient(ellipse, #ffb04e, #ee3a12 34%, transparent 70%)',
              mixBlendMode: 'screen',
              opacity: heat,
            }}
          />
        ))}
      </div>
      <Crumbs t={t} light={0.85 * (1 - 0.8 * breath)} />
    </div>
  );
};

// 素材と同じ割れ目で切った破片。入れ物を破片の大きさにして、重ね描きを軽くする
const shards = crackData.shards.map(({ area, points }, i) => {
  const xs = points.map(([x]) => x * W);
  const ys = points.map(([, y]) => y * H);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const dx = left + width / 2 - impact[0];
  const dy = top + height / 2 - impact[1];
  const far = Math.hypot(dx, dy);
  const light = 1 - Math.min(1, area / 0.03);
  return {
    left,
    top,
    width,
    height,
    clip: `polygon(${xs.map((x, k) => `${(x - left).toFixed(1)}px ${(ys[k] - top).toFixed(1)}px`).join(',')})`,
    dir: [dx / (far + 40), dy / (far + 40)],
    speed: 0.6 + 0.6 * random('shard-v' + i) + 0.35 * light,
    near: random('shard-z' + i),
    spin: [0, 1, 2].map((k) => (random(`shard-r${k}-${i}`) - 0.5) * (1.7 + 1.1 * light)),
  };
});

const Shards: React.FC<{ age: number }> = ({ age }) => (
  <div
    style={{
      position: 'absolute',
      left: 960 - W / 2,
      top: 540 - H / 2,
      width: W,
      height: H,
      transform: 'scale(1.13) rotate(-2.5deg)',
      transformOrigin: '50% 46%',
    }}
  >
    {shards.map(({ left, top, width, height, clip, dir, speed, near, spin }, i) => {
      // 一気に弾け、そのあとは宙をゆっくり流れて落ちる
      const out = (1 - Math.exp(-4.6 * age)) * 0.72 + 0.5 * age;
      const life = 1.05 + 0.6 * near;
      if (age > life) return null;
      const turn = spin.map((s) => s * (210 * (1 - Math.exp(-4 * age)) + 70 * age));
      const x = dir[0] * 1150 * speed * out;
      const y = dir[1] * 820 * speed * out + 260 * age * age;
      const size = 1 + near * 1.15 * out;
      const facing = Math.abs(Math.cos((turn[0] * Math.PI) / 180) * Math.cos((turn[1] * Math.PI) / 180));
      const edge = 5 * Math.min(1, age * 14);
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left,
            top,
            width,
            height,
            transform: `translate(${x}px,${y}px) scale(${size}) perspective(1100px) rotateX(${turn[0]}deg) rotateY(${turn[1]}deg) rotateZ(${turn[2] * 0.5}deg)`,
            opacity: 1 - ease(age, life * 0.62, life),
            // drop-shadow は割れ口の木の厚み
            filter: `${gofun} brightness(${0.34 + 0.62 * facing}) drop-shadow(${edge * Math.sin(turn[1] / 57)}px ${edge * 0.8}px 0 #4a3020)${near > 0.78 ? ` blur(${3 * out}px)` : ''}`,
          }}
        >
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', clipPath: clip }}>
            <Img src={masks.koomoteCracked} style={{ position: 'absolute', left: -left, top: -top, width: W, height: H, maxWidth: 'none' }} />
          </div>
        </div>
      );
    })}
  </div>
);

const sparks = Array.from({ length: 170 }, (_, i) => ({
  angle: random('spark-a' + i) * Math.PI * 2,
  reach: 420 + 1150 * random('spark-r' + i),
  size: 1.4 + 3.4 * random('spark-s' + i) ** 2,
  life: 0.7 + 1.3 * random('spark-l' + i),
}));

const Sparks: React.FC<{ age: number }> = ({ age }) => (
  <svg width="1920" height="1080" style={{ position: 'absolute', mixBlendMode: 'screen' }}>
    {sparks.map(({ angle, reach, size, life }, i) => {
      if (age >= life) return null;
      const at = (a: number): Point => {
        const out = 0.1 + 0.9 * (1 - Math.exp(-4.2 * Math.max(0, a)));
        return [960 + Math.cos(angle) * reach * out, 500 + Math.sin(angle) * reach * 0.7 * out - 70 * a * a];
      };
      const [x, y] = at(age);
      const [x0, y0] = at(age - 0.035);
      return (
        <line
          key={i}
          x1={x0}
          y1={y0}
          x2={x + 0.5}
          y2={y}
          stroke={i % 3 ? '#ff8a34' : '#ffd890'}
          strokeWidth={size}
          strokeLinecap="round"
          opacity={1 - ease(age, life * 0.4, life)}
        />
      );
    })}
  </svg>
);

const Demon: React.FC<{ t: number }> = ({ t }) => {
  const age = t - BURST;
  const second = t >= SECOND_HIT ? Math.exp(-8 * (t - SECOND_HIT)) : 0;
  const scale = 1.27 + 0.62 * Math.exp(-11 * age) + 0.075 * second + 0.05 * age;
  const flicker = 0.84 + 0.1 * Math.sin(t * 9.3) + 0.06 * Math.sin(t * 23.1);
  // 般若の切り抜き（530 × 723）
  const width = 694;
  const height = 947;
  const eyes = 0.62 * flicker + 0.4 * second + 0.5 * Math.exp(-4 * age);
  return (
    <div
      style={{
        position: 'absolute',
        left: 960 - width / 2,
        top: 540 - height / 2,
        width,
        height,
        transform: `translateY(-78px) scale(${scale}) rotate(${1.6 * Math.sin(age * 1.1)}deg)`,
        transformOrigin: '52% 56%',
      }}
    >
      <Img
        src={masks.hannyaWood}
        style={{
          width: '100%',
          height: '100%',
          filter: 'sepia(.2) contrast(1.2) brightness(.93) saturate(1.12) drop-shadow(0 0 34px #000c)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          maskImage: `url("${masks.hannyaWood}")`,
          maskSize: '100% 100%',
        }}
      >
        <AbsoluteFill
          style={{ background: 'linear-gradient(#070210d9 4%, #0a030d66 30%, transparent 52%)' }}
        />
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse 80% 46% at 50% 108%, #ff6a1c, #c5200c88 50%, transparent), radial-gradient(ellipse 30% 60% at 0% 74%, #ff541899, transparent), radial-gradient(ellipse 30% 60% at 100% 74%, #ff541899, transparent)',
            mixBlendMode: 'overlay',
            opacity: flicker,
          }}
        />
        {[0.366, 0.683].map((cx) => (
          <div
            key={cx}
            style={{
              position: 'absolute',
              left: `${cx * 100 - 9}%`,
              top: '50.2%',
              width: '18%',
              height: '6.6%',
              background: 'radial-gradient(ellipse, #ff8a2c, #e0380f 42%, transparent 70%)',
              mixBlendMode: 'color-dodge',
              opacity: Math.min(1, eyes),
            }}
          />
        ))}
      </div>
    </div>
  );
};

export const Awakening: React.FC<{ t: number; audioEnergy: number }> = ({ t, audioEnergy }) => {
  if (t < FROM || t >= AWAKENING_END) return null;
  const age = t - BURST;
  if (age < 0) {
    const breath = ease(t, BREATH - 0.05, BREATH + 0.04);
    return (
      <AbsoluteFill style={{ background: '#030207' }}>
        <AbsoluteFill
          style={{
            background: 'radial-gradient(ellipse 46% 66% at 50% 52%, #7c1418, #2a0610 55%, transparent)',
            opacity: (0.25 + 0.6 * ease(t, 172.7, 174.1)) * (1 - breath),
          }}
        />
        <CrackedMask t={t} />
      </AbsoluteFill>
    );
  }
  const second = t >= SECOND_HIT ? Math.exp(-7 * (t - SECOND_HIT)) : 0;
  const shake = 26 * Math.exp(-6 * age) + 12 * second;
  const frame = Math.round(t * KOTONOHA_FPS);
  const x = (random('awake-x' + frame) * 2 - 1) * shake;
  const y = (random('awake-y' + frame) * 2 - 1) * shake * 0.7;
  return (
    <AbsoluteFill style={{ background: '#030207', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${x}px,${y}px) scale(1.035)` }}>
        <Temple t={t} push={1.6 + 0.12 * age} red={1} dim={0.72} />
        <AbsoluteFill
          style={{
            background: 'radial-gradient(ellipse 60% 74% at 50% 60%, #ff4a16, #8d0d14 48%, transparent)',
            mixBlendMode: 'screen',
            opacity: 0.42 + 0.5 * Math.exp(-3 * age) + 0.25 * second,
          }}
        />
        <Demon t={t} />
        <Blaze
          t={t}
          flame={1}
          embers={Math.min(1, 0.85 + 0.15 * audioEnergy)}
          gold={0.5 + 0.55 * Math.exp(-2.2 * age) + 0.25 * second}
        />
        <AbsoluteFill
          style={{ background: 'linear-gradient(transparent 56%, #0b0206a8 76%, #0b0206c0)' }}
        />
        <Shards age={age} />
        <Sparks age={age} />
      </AbsoluteFill>
      {/* 砕けた瞬間の光。白く飛ばさず、火の色で一瞬だけ */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 75% 85% at 52% 38%, #fff0cf, #ff8a3a 38%, #a3160f 78%, transparent)',
          mixBlendMode: 'screen',
          opacity: 0.85 * Math.exp(-13 * age) + 0.16 * second,
        }}
      />
    </AbsoluteFill>
  );
};

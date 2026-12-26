// 「世界はまだ途中」横型 16:9 フル MV の 3D シーン（@remotion/three + GLSL シェーダー）
// 全編（4分28秒）を 1 枚の 3D キャンバスで描画：
//  - スケッチブック（線画 → クレヨン滲み → アニメ化 → 3Dページめくり）
//  - 3段階の 3D 紙破り突破（1番Bメロ境界線 / 2番Bメロ地球 / Bridge星空の丘）
//  - 3D ワールド空間（16:9 パララックス・光の粒・舞い散る塗り絵の紙片・瞳の無音ブレイク）
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { continueRender, delayRender, Easing, staticFile } from "remotion";
import {
  ASSET_DIR,
  EASE_IN,
  EASE_IO,
  EASE_OUT,
  PAGE_H,
  PAGE_SCENES,
  PAGE_W,
  PageScene,
  VH,
  VW,
  WORLD_CUTS,
  WorldCut,
  clamp01,
  isChorusTime,
  lin,
  pageXY,
} from "./data";

/* ------------------------------------------------------------------ */
/* テクスチャ定義 & ローダー                                             */
/* ------------------------------------------------------------------ */
const PAGE_KEYS = ["wakeup", "room", "rooftop", "globe", "girl", "boundary", "boundary2", "earth", "stars"] as const;

const FILES: Record<string, string> = {
  blank: "page_blank.jpg",
  desk: "desk.jpg",
  field_center: "field_center.png",
  field_stars: "field_stars.png",
  ...Object.fromEntries(
    PAGE_KEYS.flatMap((k) => [
      [`p_${k}_line`, `p_${k}_line.jpg`],
      [`p_${k}_color`, `p_${k}_color.jpg`],
      [`p_${k}_alive`, `p_${k}_alive.jpg`],
    ]),
  ),
  w_new_world: "w_new_world.jpg",
  w_new_world_aerial: "w_new_world_aerial.jpg",
  w_flying: "w_flying.jpg",
  w_bridge_stars: "w_bridge_stars.jpg",
  w_eye: "w_eye.jpg",
  w_bustup: "w_bustup.jpg",
  w_girl_face: "w_girl_face.jpg",
  w_girl_full: "w_girl_full.jpg",
  w_ending_smile: "w_ending_smile.jpg",
  w_town0: "w_town0.jpg",
  w_town1: "w_town1.jpg",
  w_sea1: "w_sea1.jpg",
  w_sea2: "w_sea2.jpg",
  w_terrace: "w_terrace.jpg",
  w_grass: "w_grass.jpg",
  w_city0: "w_city0.jpg",
  w_city1: "w_city1.jpg",
  w_city2: "w_city2.jpg",
  w_snow0: "w_snow0.jpg",
  w_snow3: "w_snow3.jpg",
  w_aurora2: "w_aurora2.jpg",
  w_aurora3: "w_aurora3.jpg",
  w_desert: "w_desert.jpg",
  w_earth_real: "w_earth_real.jpg",
  w_space1: "w_space1.jpg",
  w_space2: "w_space2.jpg",
  w_space3: "w_space3.jpg",
  w_real_stars: "w_real_stars.jpg",
  w_waterfall: "w_waterfall.jpg",
};

const texCache = new Map<string, THREE.Texture>();
const useTextures = () => {
  const [textures, setTextures] = useState<Record<string, THREE.Texture> | null>(null);
  useEffect(() => {
    const handle = delayRender("heart-full textures", { timeoutInMilliseconds: 120000 });
    const loader = new THREE.TextureLoader();
    Promise.all(
      Object.entries(FILES).map(
        ([k, file]) =>
          new Promise<[string, THREE.Texture]>((resolve, reject) => {
            const path = `${ASSET_DIR}/${file}`;
            const hit = texCache.get(path);
            if (hit) return resolve([k, hit]);
            loader.load(
              staticFile(path),
              (tex) => {
                tex.colorSpace = THREE.NoColorSpace;
                tex.anisotropy = 4;
                tex.minFilter = THREE.LinearMipmapLinearFilter;
                texCache.set(path, tex);
                resolve([k, tex]);
              },
              undefined,
              reject,
            );
          }),
      ),
    )
      .then((list) => {
        setTextures(Object.fromEntries(list));
        continueRender(handle);
      })
      .catch((e) => {
        console.error("heart-full texture load failed", e);
        continueRender(handle);
      });
  }, []);
  return textures;
};

/* ------------------------------------------------------------------ */
/* GLSL シェーダー                                                      */
/* ------------------------------------------------------------------ */
const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const NOISE = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

const PAGE_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tBlank, tLine, tColor, tAlive, tField;
uniform float uLine, uPaint, uAlive, uDim, uHole, uGlow, uFill, uOpacity;
uniform vec2 uHoleC;
${NOISE}
void main() {
  vec2 pv = vec2(vUv.x, 1.0 - vUv.y);
  float f = texture2D(tField, vUv).r;
  vec3 c = texture2D(tBlank, vUv).rgb;
  // 線画
  float lm = clamp((uLine * 1.45 - f) / 0.14, 0.0, 1.0);
  c = mix(c, texture2D(tLine, vUv).rgb, lm);
  // クレヨン／水彩のにじみ
  float x = uPaint * 1.38 - f;
  float pm = clamp(x / 0.075, 0.0, 1.0);
  float rim = exp(-pow((x - 0.02) / 0.03, 2.0)) * pow(max(1.0 - uPaint, 0.0), 0.5) * 0.2 * step(0.001, uPaint);
  c = mix(c, texture2D(tColor, vUv).rgb, pm) * (1.0 - rim);
  // アニメ化（絵が生きはじめる）
  float xa = uAlive * 1.38 - f;
  float am = clamp(xa / 0.12, 0.0, 1.0);
  vec3 alive = texture2D(tAlive, vUv).rgb;
  c = mix(c, alive, am);
  // 自然光 → 夜の部屋
  float sun = 0.95 + 0.07 * (1.0 - pv.y) * (1.0 - pv.x * 0.6);
  vec3 night = c * vec3(0.32, 0.37, 0.52);
  float lum = dot(alive, vec3(0.3, 0.55, 0.15));
  float inDraw = step(0.095, pv.x) * step(pv.x, 0.905) * step(0.08, pv.y) * step(pv.y, 0.89);
  night += alive * smoothstep(0.55, 0.95, lum) * 0.55 * am * inDraw;
  c = mix(c * sun, night, uDim);
  // 紙が破れる
  vec2 d = (pv - uHoleC) * vec2(${(PAGE_W / PAGE_H).toFixed(5)}, 1.0);
  float r = length(d);
  vec2 dir = d / max(r, 1e-4);
  float wob = (vnoise(dir * 3.0 + 1.7) - 0.5) * 0.55 + (vnoise(dir * 9.0 + 5.1) - 0.5) * 0.25 + (vnoise(dir * 31.0) - 0.5) * 0.1;
  float edge = uHole * (1.0 + wob);
  if (uHole > 0.0 && r < edge) {
    if (uFill <= 0.001) discard;
    float core = exp(-r / max(edge, 1e-4) * 1.2);
    gl_FragColor = vec4(mix(vec3(0.55, 0.68, 1.0), vec3(1.0, 0.98, 0.95), core), uFill * uOpacity);
    return;
  }
  float fib = vnoise(dir * 60.0 + r * 40.0);
  float rimW = 0.006 + 0.01 * fib;
  float torn = uHole > 0.0 ? smoothstep(edge + rimW, edge, r) : 0.0;
  c = mix(c, vec3(0.98, 0.97, 0.94) * mix(1.0, 0.75, uDim), torn * 0.85);
  float glow = exp(-max(r - edge, 0.0) / (0.035 + uHole * 0.4)) * uGlow;
  c += vec3(0.62, 0.74, 1.0) * glow * 0.55;
  gl_FragColor = vec4(c, uOpacity);
}`;

const PHOTO_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map;
uniform float opacity, torn, seed;
uniform vec3 tint;
uniform vec4 rect;
${NOISE}
void main() {
  vec2 uv = rect.xy + vUv * rect.zw;
  vec3 c = texture2D(map, uv).rgb;
  if (torn > 0.0) {
    float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float n = vnoise(vUv * 7.0 + seed) * 0.16 + vnoise(vUv * 41.0 + seed) * 0.05;
    if (e < n * torn) discard;
    float rim = smoothstep(n * torn + 0.035, n * torn, e);
    c = mix(c, vec3(0.97, 0.96, 0.93), rim * 0.9);
  }
  gl_FragColor = vec4(c * tint, opacity);
}`;

const DESK_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map;
uniform float uDim;
void main() {
  vec3 c = texture2D(map, vUv).rgb;
  float v = 1.0 - 0.48 * pow(length(vUv - vec2(0.5, 0.52)) * 1.35, 2.0);
  c *= v;
  gl_FragColor = vec4(mix(c, vec3(0.025, 0.035, 0.08), uDim), 1.0);
}`;

const SHADOW_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float opacity;
void main() {
  vec2 q = abs(vUv - 0.5) * 2.0;
  vec2 k = vec2(16.0 / 17.6, 9.0 / 10.6);
  vec2 dd = max(q - k * 0.94, 0.0) / (1.0 - k * 0.94);
  float a = 1.0 - smoothstep(0.0, 1.0, length(dd));
  gl_FragColor = vec4(0.13, 0.1, 0.08, a * opacity);
}`;

const POINT_VERT = /* glsl */ `
attribute float aSize;
attribute float aSeed;
attribute float aSpeed;
uniform float uRise, uFlow, uTime, uScale, uNear;
varying float vTw;
void main() {
  vec3 p = position;
  p.z += aSpeed * uRise;
  if (uFlow > 0.0) p.z = -28.0 + mod(p.z + 28.0 + uFlow * aSpeed, 27.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.05);
  gl_PointSize = min(aSize * uScale / dist, 180.0);
  vTw = (0.55 + 0.45 * sin(uTime * (1.6 + aSeed * 2.6) + aSeed * 40.0)) * smoothstep(uNear * 0.3, uNear, dist);
}`;

const POINT_FRAG = /* glsl */ `
uniform float uOpacity;
uniform vec3 uColor;
varying float vTw;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  float core = exp(-r * r * 70.0);
  float cross = (exp(-abs(c.x) * 46.0) * exp(-abs(c.y) * 7.0) + exp(-abs(c.y) * 46.0) * exp(-abs(c.x) * 7.0)) * 0.5;
  float a = (core + cross * 0.55) * vTw * uOpacity;
  gl_FragColor = vec4(uColor, a);
}`;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const shake = (t: number, scale: number) => ({
  x: (Math.sin(t * 1.31) * 0.6 + Math.sin(t * 2.73 + 1.2) * 0.3 + Math.sin(t * 5.1 + 0.4) * 0.1) * scale,
  y: (Math.sin(t * 1.07 + 2.1) * 0.6 + Math.sin(t * 3.11 + 0.3) * 0.3 + Math.sin(t * 4.7 + 2.4) * 0.1) * scale,
});

const makePhoto = (map: THREE.Texture, rect = new THREE.Vector4(0, 0, 1, 1), torn = 0, seed = 0) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: PHOTO_FRAG,
    uniforms: {
      map: { value: map },
      opacity: { value: 1 },
      torn: { value: torn },
      seed: { value: seed },
      tint: { value: new THREE.Color(1, 1, 1) },
      rect: { value: rect },
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  });

/* ------------------------------------------------------------------ */
/* アクティブシーン検索                                                 */
/* ------------------------------------------------------------------ */
const findPageScene = (t: number): PageScene | null =>
  PAGE_SCENES.find((s) => t >= s.start && t < s.end) ?? null;

const findWorldCut = (t: number): WorldCut | null =>
  WORLD_CUTS.find((c) => t >= c.start && t < c.end) ?? null;

/* ------------------------------------------------------------------ */
/* カメラリグ（16:9 ワイド最適化）                                        */
/* ------------------------------------------------------------------ */
const WORLD_X = 400;

const CamRig: React.FC<{ t: number }> = ({ t }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = 40;
  camera.aspect = VW / VH;
  camera.near = 0.03;
  camera.far = 400;

  const page = findPageScene(t);
  const world = findWorldCut(t);

  if (page && !world) {
    const p = clamp01((t - page.start) / Math.max(page.end - page.start, 0.01));
    let px = lin(p, 0, 1, page.camPanX[0], page.camPanX[1], EASE_IO);
    let py = lin(p, 0, 1, page.camPanY[0], page.camPanY[1], EASE_IO);
    let pz = lin(p, 0, 1, page.camZ[0], page.camZ[1], EASE_IO);
    let lx = px * 0.7;
    let ly = py * 0.7;
    let lz = 0;
    let roll = 0;

    // 3D 紙破り突破のカメラワーク
    if (page.tear) {
      const { start: tTear, through: tThru, holeU, holeV, behindEnd } = page.tear;
      const hole = pageXY(holeU, holeV);
      const tiltStart = page.dimRange ? page.dimRange[0] - 2.4 : tTear - 3.6;

      if (page.id === "p14_stars_climax_tear") {
        // Bridge 特別カメラ：手元アップ → ページ全体へ引き → 3D 傾き → 指先へ飛び込み → 星空の丘を見上げる
        if (t < 191.4) {
          px = lin(t, 180.0, 191.4, hole.x * 0.75, 0, EASE_IO);
          py = lin(t, 180.0, 191.4, hole.y * 0.7 - 0.3, 0, EASE_IO);
          pz = lin(t, 180.0, 191.4, 8.2, 14.6, EASE_IO);
          lx = px * 0.9;
          ly = py * 0.9;
        } else if (t < tTear) {
          const k = clamp01((t - 191.4) / (tTear - 191.4));
          px = lin(k, 0, 1, 0, hole.x - 0.4, EASE_IO);
          py = lin(k, 0, 1, 0, hole.y - 5.2, EASE_IO);
          pz = lin(k, 0, 1, 14.6, 10.2, EASE_IO);
          lx = lin(k, 0, 1, 0, hole.x, EASE_IO);
          ly = lin(k, 0, 1, 0, hole.y + 0.2, EASE_IO);
          roll = lin(k, 0, 1, 0, 0.045, EASE_IO);
        } else if (t < tThru) {
          const k = clamp01((t - tTear) / (tThru - tTear));
          px = lin(k, 0, 1, hole.x - 0.4, hole.x, Easing.inOut(Easing.cubic));
          py = lin(k, 0, 1, hole.y - 5.2, hole.y, Easing.inOut(Easing.cubic));
          pz = lin(k, 0, 1, 10.2, -3.5, Easing.inOut(Easing.cubic));
          lx = hole.x;
          ly = hole.y;
          lz = lin(k, 0, 1, 0, -28, EASE_IN);
          roll = lin(k, 0, 1, 0.045, 0, EASE_OUT);
        } else {
          // 穴を抜けた後：本物の星空の丘をゆったり見上げる
          const k = clamp01((t - tThru) / Math.max(behindEnd - tThru, 0.1));
          px = lin(k, 0, 1, hole.x, 0.2, EASE_IO);
          py = lin(k, 0, 1, hole.y, 0.5, EASE_IO);
          pz = lin(k, 0, 1, -3.5, -13.5, EASE_IN);
          lx = lin(k, 0, 1, hole.x, 0.3, EASE_IO);
          ly = lin(k, 0, 1, hole.y, 0.9, EASE_IO);
          lz = -30;
          roll = lin(k, 0, 1, -0.015, 0.015);
        }
      } else {
        // 1番Bメロ・2番Bメロの 3D 突破カメラ
        if (t >= tiltStart && t < tTear) {
          const k = clamp01((t - tiltStart) / Math.max(tTear - tiltStart, 0.1));
          const tilt = (page.tiltPeak ?? 0.75) * 4.2;
          px = lin(k, 0, 1, px, hole.x, EASE_IO);
          py = lin(k, 0, 1, py, hole.y - tilt, EASE_IO);
          pz = lin(k, 0, 1, pz, 10.5, EASE_IO);
          lx = hole.x;
          ly = hole.y;
          roll = lin(k, 0, 1, 0, 0.035, EASE_IO);
        } else if (t >= tTear && t < tThru) {
          const k = clamp01((t - tTear) / Math.max(tThru - tTear, 0.1));
          const tilt = (page.tiltPeak ?? 0.75) * 4.2;
          px = hole.x;
          py = lin(k, 0, 1, hole.y - tilt, hole.y, Easing.inOut(Easing.cubic));
          pz = lin(k, 0, 1, 10.5, -4.0, Easing.inOut(Easing.cubic));
          lx = hole.x;
          ly = hole.y;
          lz = lin(k, 0, 1, 0, -28, EASE_IN);
          roll = lin(k, 0, 1, 0.035, 0, EASE_OUT);
        } else if (t >= tThru) {
          const k = clamp01((t - tThru) / Math.max(behindEnd - tThru, 0.1));
          px = lin(k, 0, 1, hole.x, 0, EASE_IO);
          py = lin(k, 0, 1, hole.y, 0, EASE_IO);
          pz = lin(k, 0, 1, -4.0, -13.0, EASE_IN);
          lx = 0;
          ly = 0;
          lz = -30;
        }
      }
    }

    const sh = shake(t, 0.018);
    camera.position.set(px + sh.x, py + sh.y, pz);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(lx + sh.x * 0.5, ly + sh.y * 0.5, lz);
  } else {
    // 3D ワールド空間（16:9 サビ等）
    const active = world ?? WORLD_CUTS[0];
    const p = clamp01((t - active.start) / Math.max(active.end - active.start, 0.01));
    const roll = active.roll[0] + (active.roll[1] - active.roll[0]) * p;
    const sh = shake(t, active.kind === "eye" ? 0.004 : 0.012);
    camera.position.set(WORLD_X + sh.x, sh.y, 0);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(WORLD_X + sh.x * 0.4, sh.y * 0.4, -10);
  }

  camera.updateProjectionMatrix();
  return null;
};

/* ------------------------------------------------------------------ */
/* スケッチブックページ（机 + 影 + ページシェーダー + 穴の向こうの世界）     */
/* ------------------------------------------------------------------ */
const SketchbookStage: React.FC<{ t: number; scene: PageScene; tex: Record<string, THREE.Texture> }> = ({ t, scene, tex }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: PAGE_FRAG,
        uniforms: {
          tBlank: { value: tex.blank },
          tLine: { value: tex.blank },
          tColor: { value: tex.blank },
          tAlive: { value: tex.blank },
          tField: { value: tex.field_center },
          uLine: { value: 0 },
          uPaint: { value: 0 },
          uAlive: { value: 0 },
          uDim: { value: 0 },
          uHole: { value: 0 },
          uGlow: { value: 0 },
          uFill: { value: 1 },
          uOpacity: { value: 1 },
          uHoleC: { value: new THREE.Vector2(0.5, 0.45) },
        },
        side: THREE.DoubleSide,
        transparent: true,
      }),
    [tex],
  );

  const deskMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: DESK_FRAG,
        uniforms: { map: { value: tex.desk }, uDim: { value: 0 } },
      }),
    [tex],
  );

  const shadowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: SHADOW_FRAG,
        uniforms: { opacity: { value: 0.5 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  const behindMat = useMemo(() => {
    const m = makePhoto(tex.w_real_stars);
    m.depthTest = true;
    return m;
  }, [tex]);

  const u = mat.uniforms;
  const isBlank = scene.pageKey === "blank";
  u.tBlank.value = tex.blank;
  u.tLine.value = isBlank ? tex.blank : tex[`p_${scene.pageKey}_line`];
  u.tColor.value = isBlank ? tex.blank : tex[`p_${scene.pageKey}_color`];
  u.tAlive.value = isBlank ? tex.blank : tex[`p_${scene.pageKey}_alive`];
  u.tField.value = tex[scene.fieldKey];

  u.uLine.value = isBlank ? 0 : lin(t, scene.lineRange[0], scene.lineRange[1], 0, 1, Easing.out(Easing.sin));
  u.uPaint.value = isBlank ? 0 : lin(t, scene.paintRange[0], scene.paintRange[1], 0, 1, EASE_IO);
  u.uAlive.value =
    isBlank || !scene.aliveRange ? 0 : lin(t, scene.aliveRange[0], scene.aliveRange[1], 0, 1, EASE_IO);

  const dim = scene.dimRange ? lin(t, scene.dimRange[0], scene.dimRange[1], 0, 1, EASE_IO) : 0;
  u.uDim.value = dim;

  // 3D ページめくり（入りの 0.45 秒）
  const turnP = scene.turnIn ? clamp01((t - scene.start) / 0.45) : 1;
  const turnRotY = (1 - EASE_OUT(turnP)) * -0.45;
  const turnZ = (1 - EASE_OUT(turnP)) * 0.6;
  u.uOpacity.value = scene.turnIn ? clamp01((t - scene.start) / 0.22) : 1;

  // 紙破りパラメータ
  let holeVal = 0;
  let glowVal = 0;
  let fillVal = 1;
  let showDesk = true;
  let showBehind = false;

  if (scene.tear) {
    const { start: tTear, through: tThru, holeU, holeV, behindKey } = scene.tear;
    u.uHoleC.value.set(holeU, holeV);
    glowVal = lin(t, tTear - 1.2, tTear, 0, 1.0, EASE_IN) * (1 - lin(t, tThru, tThru + 0.6, 0, 0.6));
    if (t >= tTear) {
      const k = clamp01((t - tTear) / Math.max(tThru - tTear, 0.1));
      holeVal = Math.pow(k, 2.2) * 1.15;
    }
    fillVal = 1 - lin(t, tTear + 0.7, tTear + 1.25, 0, 1);
    showDesk = t < tTear - 0.15;
    showBehind = t >= tTear - 0.15;
    behindMat.uniforms.map.value = tex[behindKey];
    const b = lin(t, tTear, tThru + 1.2, 0.78, 1.08);
    behindMat.uniforms.tint.value.setRGB(b, b, b * 1.02);
  }

  u.uHole.value = holeVal;
  u.uGlow.value = glowVal;
  u.uFill.value = fillVal;

  deskMat.uniforms.uDim.value = dim;
  shadowMat.uniforms.opacity.value = 0.48 * (1 - dim * 0.75);

  const showPage = !scene.tear || t < scene.tear.through + 0.65;

  return (
    <group>
      {showDesk ? (
        <mesh position={[0, 0, -0.08]} material={deskMat}>
          <planeGeometry args={[48, 30]} />
        </mesh>
      ) : null}
      {showDesk ? (
        <mesh position={[0.3, -0.35, -0.04]} material={shadowMat}>
          <planeGeometry args={[17.6, 10.6]} />
        </mesh>
      ) : null}
      {showPage ? (
        <mesh position={[0, 0, turnZ]} rotation={[0, turnRotY, 0]} material={mat}>
          <planeGeometry args={[PAGE_W, PAGE_H]} />
        </mesh>
      ) : null}
      {showBehind ? (
        <mesh position={[0, 0, -30]} material={behindMat} renderOrder={-1}>
          <planeGeometry args={[42.667, 24]} />
        </mesh>
      ) : null}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 紙から浮かび上がる星（3D 突破前の演出）                                 */
/* ------------------------------------------------------------------ */
const RisingStars: React.FC<{ t: number; scene: PageScene }> = ({ t, scene }) => {
  const { geo, mat } = useMemo(() => {
    const r = rng(7);
    const n = 120;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const seed = new Float32Array(n);
    const speed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = pageXY(0.1 + r() * 0.8, 0.08 + r() * 0.55);
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = 0.02;
      size[i] = 0.045 + r() * r() * 0.18;
      seed[i] = r();
      speed[i] = 0.4 + r() * 5.0;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      uniforms: {
        uRise: { value: 0 },
        uFlow: { value: 0 },
        uTime: { value: 0 },
        uScale: { value: 1650 },
        uNear: { value: 0.6 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(1.0, 0.93, 0.78) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, []);

  if (!scene.tear || !scene.tear.risingStars || !scene.aliveRange) return null;
  const tStart = scene.aliveRange[0];
  const tThru = scene.tear.through;
  if (t < tStart || t > tThru + 0.8) return null;

  mat.uniforms.uRise.value = lin(t, tStart, tThru + 0.4, 0, 1, Easing.out(Easing.sin));
  mat.uniforms.uTime.value = t;
  mat.uniforms.uOpacity.value =
    lin(t, tStart, tStart + 1.5, 0, 0.9) * (1 - lin(t, tThru - 0.3, tThru + 0.6, 0, 1));

  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />;
};

/* ------------------------------------------------------------------ */
/* 穴のふちから舞う紙片（3D 紙破りの瞬間）                                 */
/* ------------------------------------------------------------------ */
const TearScraps: React.FC<{ t: number; scene: PageScene; tex: Record<string, THREE.Texture> }> = ({ t, scene, tex }) => {
  const holeU = scene.tear?.holeU ?? 0.5;
  const holeV = scene.tear?.holeV ?? 0.45;
  const hole = pageXY(holeU, holeV);
  const aliveTex = scene.pageKey === "blank" ? tex.blank : tex[`p_${scene.pageKey}_alive`];

  const items = useMemo(() => {
    const r = rng(19);
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2 + r() * 0.3;
      const rad = 0.25 + r() * 0.55;
      const sz = 0.22 + r() * 0.45;
      const pu = holeU + (Math.cos(a) * rad) / PAGE_W;
      const pv = holeV - (Math.sin(a) * rad) / PAGE_H;
      const rw = sz / PAGE_W;
      const rh = (sz * 1.2) / PAGE_H;
      const rect = new THREE.Vector4(pu - rw / 2, 1 - pv - rh / 2, rw, rh);
      return {
        a,
        rad,
        sz,
        delay: r() * 0.45,
        out: 2.2 + r() * 5.2,
        fwd: 2.0 + r() * 6.5,
        spin: (r() - 0.5) * 9,
        tilt: (r() - 0.5) * 6,
        mat: makePhoto(aliveTex, rect, 1, r() * 50),
      };
    });
  }, [aliveTex, holeU, holeV]);

  if (!scene.tear) return null;
  const t0 = scene.tear.start + 0.6;
  if (t < t0 || t > t0 + 2.2) return null;

  return (
    <group>
      {items.map((s, i) => {
        const p = clamp01((t - t0 - s.delay) / 1.5);
        if (p <= 0) return null;
        const e = EASE_OUT(p);
        const rr = s.rad + s.out * e;
        s.mat.uniforms.opacity.value = 1 - clamp01((p - 0.72) / 0.28);
        s.mat.uniforms.tint.value.setScalar(0.8);
        return (
          <mesh
            key={i}
            material={s.mat}
            position={[hole.x + Math.cos(s.a) * rr, hole.y + Math.sin(s.a) * rr, s.fwd * e]}
            rotation={[s.tilt * e, s.tilt * 0.6 * e, s.spin * e]}
            renderOrder={6}
          >
            <planeGeometry args={[s.sz, s.sz * 1.2]} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 3D ワールド空間のカット（16:9 フルワイド・パララックス）                 */
/* ------------------------------------------------------------------ */
const WorldPlane: React.FC<{ t: number; cut: WorldCut; index: number; tex: THREE.Texture }> = ({ t, cut, index, tex }) => {
  const mat = useMemo(() => makePhoto(tex), [tex]);
  const p = clamp01((t - cut.start) / Math.max(cut.end - cut.start, 0.01));
  const e = cut.id === "c3_04" ? EASE_IN(p) : Easing.out(Easing.sin)(p);
  const zoom = cut.zoom[0] + (cut.zoom[1] - cut.zoom[0]) * e;
  const panX = cut.panX[0] + (cut.panX[1] - cut.panX[0]) * e;
  const panY = cut.panY[0] + (cut.panY[1] - cut.panY[0]) * e;

  // 16:9 画面（plane 32x18, fov 40°）で z = -24.72 がちょうど等倍
  const baseZ = 24.72;
  const d = baseZ / zoom;
  const maxPanX = Math.max(0, (zoom - 1) * 14);
  const maxPanY = Math.max(0, (zoom - 1) * 7.8);

  const out = clamp01((t - cut.end) / 0.3);
  const fadeIn = cut.kind === "eye" ? clamp01((t - cut.start) / 0.35) : cut.kind === "climax" ? 1 : clamp01((t - cut.start) / 0.24);
  mat.uniforms.opacity.value = fadeIn * (1 - out * 0.25);

  let b = 1.0;
  if (cut.kind === "eye") b = 0.4 + 0.6 * clamp01((t - cut.start) / 0.5);
  if (cut.kind === "climax") b = 1.0 + 0.22 * Math.exp(-(t - cut.start) / 0.35);
  mat.uniforms.tint.value.setScalar(b);

  return (
    <mesh position={[WORLD_X + panX * maxPanX, panY * maxPanY, -d + out * 6.5]} material={mat} renderOrder={10 + index}>
      <planeGeometry args={[32, 18]} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ */
/* サビ空間の光の粒（FlowDust）& 舞う塗り絵紙片（DriftScraps）             */
/* ------------------------------------------------------------------ */
const FlowDust: React.FC<{ t: number }> = ({ t }) => {
  const { geo, mat } = useMemo(() => {
    const r = rng(23);
    const n = 160;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const seed = new Float32Array(n);
    const speed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = WORLD_X + (r() - 0.5) * 36;
      pos[i * 3 + 1] = (r() - 0.5) * 20;
      pos[i * 3 + 2] = -28 + r() * 27;
      size[i] = 0.04 + r() * r() * 0.15;
      seed[i] = r();
      speed[i] = 1.2 + r() * 3.0;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      uniforms: {
        uRise: { value: 0 },
        uFlow: { value: 0 },
        uTime: { value: 0 },
        uScale: { value: 1650 },
        uNear: { value: 2.5 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(1.0, 0.91, 0.76) },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, []);

  const inChorus = isChorusTime(t);
  if (!inChorus) return null;

  const isEyeBreath = t >= 216.25 && t < 217.24;
  // 無音ブレイクの一瞬だけ粒子をピタッと止める
  const effectiveT = isEyeBreath ? 216.25 : t;
  mat.uniforms.uFlow.value = 0.001 + effectiveT * 1.15;
  mat.uniforms.uTime.value = effectiveT;
  mat.uniforms.uOpacity.value = isEyeBreath ? 0.22 : 0.72;

  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={40} />;
};

const DriftScraps: React.FC<{ t: number; tex: Record<string, THREE.Texture> }> = ({ t, tex }) => {
  const items = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 5 }, () => {
      const sz = 0.65 + r() * 0.85;
      const pu = 0.12 + r() * 0.76;
      const pv = 0.1 + r() * 0.75;
      const rw = sz / PAGE_W;
      const rh = (sz * 1.25) / PAGE_H;
      return {
        x: (r() - 0.5) * 18,
        y: (r() - 0.5) * 10,
        z: -9 - r() * 9,
        sz,
        vx: (r() - 0.5) * 0.55,
        vy: 0.25 + r() * 0.45,
        spin: (r() - 0.5) * 1.5,
        flip: 0.6 + r() * 1.4,
        ph: r() * 6,
        mat: makePhoto(tex.p_stars_color, new THREE.Vector4(pu - rw / 2, 1 - pv - rh / 2, rw, rh), 1, r() * 50),
      };
    });
  }, [tex]);

  if (!isChorusTime(t) || (t >= 216.25 && t < 217.24) || t >= 237.84) return null;
  const dt = t % 40;
  return (
    <group>
      {items.map((s, i) => {
        s.mat.uniforms.opacity.value = 0.52;
        s.mat.uniforms.tint.value.setScalar(0.92);
        return (
          <mesh
            key={i}
            material={s.mat}
            position={[
              WORLD_X + s.x + Math.sin(dt * 0.45 + s.ph) * 2.4,
              ((s.y + s.vy * dt + 7) % 14) - 7,
              s.z,
            ]}
            rotation={[Math.sin(dt * s.flip + s.ph) * 1.0, Math.cos(dt * s.flip * 0.8 + s.ph) * 0.9, s.spin * dt + s.ph]}
            renderOrder={30}
          >
            <planeGeometry args={[s.sz, s.sz * 1.25]} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* メインシーン                                                         */
/* ------------------------------------------------------------------ */
const Scene: React.FC<{ t: number; tex: Record<string, THREE.Texture> }> = ({ t, tex }) => {
  const page = findPageScene(t);
  const world = findWorldCut(t);

  return (
    <>
      <color attach="background" args={["#070d1c"]} />
      <CamRig t={t} />
      {page && !world ? (
        <>
          <SketchbookStage t={t} scene={page} tex={tex} />
          <RisingStars t={t} scene={page} />
          <TearScraps t={t} scene={page} tex={tex} />
        </>
      ) : null}
      {WORLD_CUTS.map((c, i) =>
        t >= c.start && t < c.end + 0.32 ? (
          <WorldPlane key={c.id} t={t} cut={c} index={i} tex={tex[c.texKey]} />
        ) : null,
      )}
      <FlowDust t={t} />
      <DriftScraps t={t} tex={tex} />
    </>
  );
};

export const HeartFullScene3D: React.FC<{ t: number }> = ({ t }) => {
  const tex = useTextures();
  return (
    <ThreeCanvas
      width={VW}
      height={VH}
      flat
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ fov: 40, position: [0, 0, 14], near: 0.03, far: 400 }}
    >
      {tex ? <Scene t={t} tex={tex} /> : null}
    </ThreeCanvas>
  );
};

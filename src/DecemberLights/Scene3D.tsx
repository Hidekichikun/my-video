// December Lights — 3D アニメMV プロトタイプ（@remotion/three + GLSL シェーダー）
// Google Flow を使わず、Remotion + Three.js だけで
// 「12月のイルミネーション並木道を3Dカメラが駆け抜ける・回り込む・見上げる」立体感を検証する
// v7: 高精細テクスチャ（ファサード／濡れ石畳／イルミネーション樹／東京夜景）でリアルな東京の並木道に
// v8: 主人公を 2D スプライト切替から VRM 1.0 の本物の 3D アニメキャラクターへ
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils, type VRM, type VRMHumanBoneName } from "@pixiv/three-vrm";
import { continueRender, delayRender, staticFile } from "remotion";
import {
  CHORUS_DROP_LOCAL_SEC,
  HEIGHT,
  PROTO_START_SEC,
  WIDTH,
  beatPulse,
  mulberry32,
  smoothstep,
} from "./data";

/* ------------------------------------------------------------------ */
/* 主人公の 3D 座標                                                     */
/*  白猫プロジェクトの勝利カメラのように、並木道の中央に佇む彼女を軸に      */
/*  カメラ側がロマンチックにぐるっと回り込む（ぴょこぴょこ上下動はさせない） */
/* ------------------------------------------------------------------ */
const HERO_START_Z = -4.0;

const getHeroPos = (_localSec: number): [number, number, number] => {
  return [0, 0, HERO_START_Z];
};

/* ------------------------------------------------------------------ */
/* 3D カメラリグ（白猫プロジェクト勝利カメラ風・ロマンチック構成）          */
/*  0〜7s     : Pre-Chorus 静かに歩み寄るような映画的ドリーイン            */
/*  7〜13.8s  : サビ頭 — 低い位置から勢いよく回り始め、正面でふわっと減速   */
/*              して収まる「白猫の勝利カメラ」風 360° ロマンチックオービット */
/*  13.8〜17.6s: 正面でゆっくり寄りながら余韻を味わう＋見上げカットへ       */
/*  17.6〜22s : そのまま澄んだ冬の星空と舞う雪へ広がるティルトアップ        */
/* ------------------------------------------------------------------ */
const CamRig: React.FC<{ localSec: number; songSec: number }> = ({ localSec, songSec }) => {
  const { camera } = useThree();
  const [hx, , hz] = getHeroPos(localSec);
  const pulse = beatPulse(songSec);
  const inChorus = localSec >= CHORUS_DROP_LOCAL_SEC;

  let cx = 0;
  let cy = 1.55;
  let cz = 5.6;
  let lx = hx;
  let ly = 1.42;
  let lz = hz;
  let fov = 42;
  let roll = 0;

  if (!inChorus) {
    // 0〜7秒（Pre-Chorus）: イルミネーション並木道を手前から静かに歩み寄る
    const p = smoothstep(0, CHORUS_DROP_LOCAL_SEC, localSec);
    const sway = Math.sin(localSec * 0.55) * 0.08;
    cx = -0.9 * (1 - p) + sway;
    cy = 1.52 - p * 0.78; // サビ頭の低いアングル（0.74m）へ滑らかに下げる
    cz = 5.6 - p * 1.1; // 5.6m → 4.5m
    lx = hx;
    ly = 1.38 + p * 0.04;
    lz = hz;
    fov = 43 - p * 2;
  } else {
    const ct = localSec - CHORUS_DROP_LOCAL_SEC; // 0..15s
    if (ct < 6.8) {
      // Phase 1 (7.0〜13.8s): 白猫プロジェクト勝利カメラ風の 360° ロマンチックオービット
      // 最初はスッと勢いよく回り込み、正面に戻るにつれてふわっとスローモーションのように減速！
      const raw = ct / 6.8;
      const easeOut = 1 - Math.pow(1 - raw, 2.35);
      const angle = easeOut * Math.PI * 2.0; // きっちり1周して正面へピタッと収まる
      const radius = 4.5 - easeOut * 2.15; // 4.5m（全身）→ 2.35m（ロマンチックなバストアップ寄り）
      cx = hx + Math.sin(angle) * radius;
      cz = hz + Math.cos(angle) * radius;
      // 低い位置（0.74m）からふわっと目の高さ（1.46m）へ螺旋状に上昇
      cy = 0.74 + easeOut * 0.72 + Math.sin(raw * Math.PI) * 0.08;
      lx = hx;
      ly = 1.38 + easeOut * 0.14;
      lz = hz;
      fov = 47 - easeOut * 6 + pulse * 0.45;
      // 回り込み中盤だけごく繊細な映画的傾き
      roll = Math.sin(raw * Math.PI) * 0.045;
    } else if (ct < 10.6) {
      // Phase 2 (13.8〜17.6s): 正面でうっとり見惚れるようなスロー・プッシュイン（回転なし）
      const p = smoothstep(6.8, 10.6, ct);
      const angle = Math.sin(p * Math.PI) * 0.14; // わずかに斜めへ揺らぐだけ
      const radius = 2.35 - p * 0.48; // 2.35m → 1.87m
      cx = hx + Math.sin(angle) * radius;
      cz = hz + Math.cos(angle) * radius;
      cy = 1.46 + p * 0.06;
      lx = hx;
      ly = 1.52 + p * 0.05;
      lz = hz;
      fov = 41 - p * 2 + pulse * 0.25;
      roll = 0;
    } else {
      // Phase 3 (17.6〜22.0s): 見上げの余韻から、澄んだ冬の星空と舞う雪へ一気に広がるティルトアップ
      const p = smoothstep(10.6, 15.0, ct);
      const easeOut = 1 - Math.pow(1 - p, 2.4);
      const radius = 1.87 + easeOut * 1.05;
      cx = hx;
      cz = hz + radius;
      cy = 1.52 - easeOut * 0.62;
      lx = hx;
      ly = 1.57 + Math.pow(p, 1.32) * 16.0;
      lz = hz - easeOut * 14.5;
      fov = 39 + easeOut * 28;
      roll = 0;
    }
  }

  camera.position.set(cx, cy, cz);
  camera.lookAt(lx, ly, lz);
  if (roll !== 0) {
    camera.rotateZ(roll);
  }
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

/* ------------------------------------------------------------------ */
/* 冬の夜空ドーム（ミッドナイトブルー＋地平線の街明かり＋星空）             */
/* ------------------------------------------------------------------ */
const WinterSky: React.FC<{ localSec: number }> = ({ localSec }) => {
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vWorldPos;
          uniform float uTime;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 zenith = vec3(0.015, 0.028, 0.075);
            vec3 mid = vec3(0.045, 0.075, 0.175);
            vec3 horizon = vec3(0.16, 0.14, 0.24);
            vec3 col = mix(horizon, mid, smoothstep(0.45, 0.68, h));
            col = mix(col, zenith, smoothstep(0.62, 0.92, h));
            // 並木道の奥（-Z方向）に温かい街明かりのグロー
            float cityGlow = pow(max(0.0, -dir.z), 3.0) * smoothstep(0.35, 0.52, h) * (1.0 - smoothstep(0.52, 0.72, h));
            col += vec3(0.45, 0.30, 0.14) * cityGlow * 0.85;
            // 天頂付近に広がる澄んだ冬の夜空の淡い光帯（見上げた瞬間の解放感）
            float band = exp(-pow((dir.x * 0.65 - dir.z * 0.35), 2.0) * 5.0) * smoothstep(0.58, 0.86, h);
            col += vec3(0.10, 0.20, 0.42) * band * 0.75;
            col += vec3(0.28, 0.22, 0.14) * pow(band, 2.0) * 0.45;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );

  const stars = useMemo(() => {
    const r = mulberry32(1208);
    const count = 420;
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const theta = r() * Math.PI * 2;
      const phi = r() * Math.PI * 0.44;
      const rad = 145;
      pos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = rad * Math.cos(phi) + 5;
      pos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta) - 35;
      size[i] = 1.6 + r() * 3.4;
      phase[i] = r() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        varying float vAlpha;
        uniform float uTime;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * (280.0 / -mv.z);
          vAlpha = 0.45 + 0.55 * sin(uTime * 2.4 + aPhase);
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = exp(-d * d * 24.0);
          gl_FragColor = vec4(vec3(0.85, 0.93, 1.0), core * vAlpha);
        }
      `,
    });
    return { geo, mat };
  }, []);

  skyMat.uniforms.uTime.value = localSec;
  stars.mat.uniforms.uTime.value = localSec;

  return (
    <group>
      <mesh material={skyMat} position={[0, 0, -30]}>
        <sphereGeometry args={[175, 24, 16]} />
      </mesh>
      <points geometry={stars.geo} material={stars.mat} frustumCulled={false} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 街並み用の高精細テクスチャ（Codex 生成素材）                          */
/* ------------------------------------------------------------------ */
type EnvKey = "facade" | "pavement" | "tree" | "skyline";
const ENV_FILES: Record<EnvKey, string> = {
  facade: "tex_building_facade.png",
  pavement: "tex_wet_pavement.png",
  tree: "tex_tree_illum.png",
  skyline: "tex_tokyo_skyline.png",
};
const ENV_KEYS = Object.keys(ENV_FILES) as EnvKey[];

let cachedEnvTextures: Record<EnvKey, THREE.Texture> | null = null;
const useEnvTextures = () => {
  const [texs, setTexs] = useState<Record<EnvKey, THREE.Texture> | null>(cachedEnvTextures);
  useEffect(() => {
    if (cachedEnvTextures) {
      setTexs(cachedEnvTextures);
      return;
    }
    const handle = delayRender("december-lights-env-textures", { timeoutInMilliseconds: 60000 });
    const loader = new THREE.TextureLoader();
    Promise.all(
      ENV_KEYS.map(
        (key) =>
          new Promise<[EnvKey, THREE.Texture]>((resolve, reject) => {
            loader.load(
              staticFile(`december-lights/${ENV_FILES[key]}`),
              (t) => {
                t.colorSpace = THREE.NoColorSpace;
                t.anisotropy = 16;
                t.generateMipmaps = true;
                t.minFilter = THREE.LinearMipmapLinearFilter;
                t.magFilter = THREE.LinearFilter;
                const tiled = key === "facade" || key === "pavement";
                t.wrapS = tiled ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
                t.wrapT = tiled ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
                t.needsUpdate = true;
                resolve([key, t]);
              },
              undefined,
              reject,
            );
          }),
      ),
    )
      .then((entries) => {
        cachedEnvTextures = Object.fromEntries(entries) as Record<EnvKey, THREE.Texture>;
        setTexs(cachedEnvTextures);
        continueRender(handle);
      })
      .catch((err) => {
        console.error("Failed to load December Lights environment textures", err);
        continueRender(handle);
      });
  }, []);
  return texs;
};

/* ------------------------------------------------------------------ */
/* 並木道のレイアウト（路面の反射シェーダーとも共有する定数）               */
/* ------------------------------------------------------------------ */
const FOG_COLOR = new THREE.Color(0.035, 0.063, 0.14);
const FOG_DENSITY = 0.011;
const WALL_X = 9.6; // 左右のビル正面（路面の幅 = 19.2m）
const FACADE_TILE_W = 9.0; // ファサード 1 枚 = 幅 9m
const FACADE_TILE_H = 13.5; //               高さ 13.5m（1F の扉が約 3.3m）
const TREE_X = 5.8;
const TREE_Z0 = 76;
const TREE_STEP = 8;
const TREE_COUNT = 25; // z = 76 〜 -116
const LAMP_X = 4.6;
const TREE_RIGHT_SHIFT = -2; // 右側の並木は 2m ずらして互い違いに
const LAMP_SHIFT = 4; // 街路灯は街路樹と街路樹のちょうど中間

const GLSL_FOG = `
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  vec3 applyFog(vec3 col, vec3 worldPos) {
    float d = length(worldPos - cameraPosition);
    float f = 1.0 - exp(-pow(uFogDensity * d, 2.0));
    return mix(col, uFogColor, clamp(f, 0.0, 1.0));
  }
`;

// ファサード画像の縦方向の割り当て：1F ショーウィンドウ → オフィス階（繰り返し）→ 最上部のコーニス
const GLSL_FACADE_V = `
  float facadeV(float y, float tileH, float top) {
    float yA = tileH * 0.486;
    float band = tileH * 0.462;
    float cap = tileH * 0.052;
    if (y < yA) return y / tileH;
    if (y > top - cap) return 0.948 + (y - (top - cap)) / tileH;
    return 0.486 + fract((y - yA) / band) * 0.462;
  }
`;

const fogUniforms = () => ({
  uFogColor: { value: FOG_COLOR.clone() },
  uFogDensity: { value: FOG_DENSITY },
});

/* ------------------------------------------------------------------ */
/* 濡れた石畳の並木道（タイル質感＋ショーウィンドウの映り込み＋光の筋）     */
/* ------------------------------------------------------------------ */
const WetAvenueRoad: React.FC<{ localSec: number; pulse: number; env: Record<EnvKey, THREE.Texture> }> = ({
  localSec,
  pulse,
  env,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 0 },
          uPave: { value: env.pavement },
          uFacade: { value: env.facade },
          ...fogUniforms(),
        },
        vertexShader: `
          varying vec3 vWorld;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vWorld;
          uniform float uTime;
          uniform float uPulse;
          uniform sampler2D uPave;
          uniform sampler2D uFacade;
          ${GLSL_FOG}
          ${GLSL_FACADE_V}

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }

          // 光源 L の濡れ路面への映り込み：カメラ→鏡像点の線と地面の交点を中心に、視線方向へ伸びる光の筋
          float streak(vec3 L, vec3 C, vec2 P, float across) {
            float t = C.y / (C.y + L.y);
            vec2 Q = C.xz + (L.xz - C.xz) * t;
            vec2 dir = normalize(L.xz - C.xz + vec2(1e-4));
            float dC = length(Q - C.xz);
            vec2 d = P - Q;
            float a = dot(d, dir);
            vec2 perp = d - dir * a;
            float sAlong = 0.35 + dC * 0.26;
            float sAcross = across + dC * 0.015;
            return exp(-a * a / (sAlong * sAlong) - dot(perp, perp) / (sAcross * sAcross));
          }

          void main() {
            vec3 P = vWorld;
            vec3 C = cameraPosition;

            // 石畳（1 タイル = 3.6m 四方に 6×6 枚 → 石 1 枚 60cm）
            vec3 pave = texture2D(uPave, P.xz / 3.6).rgb;
            float lum = dot(pave, vec3(0.299, 0.587, 0.114));
            float joint = smoothstep(0.025, 0.085, lum); // 目地は映り込みが切れる
            vec3 col = pave * vec3(0.62, 0.64, 0.74);

            // 雪解けの水たまり（低周波ノイズ）＝ 濡れ具合
            float wet = 0.5 + 0.5 * smoothstep(0.32, 0.72, vnoise(P.xz * 0.21 + 3.1));
            wet *= joint;

            vec3 V = normalize(C - P);
            float fres = 0.03 + 0.97 * pow(1.0 - clamp(V.y, 0.0, 1.0), 5.0);

            // 冷たい夜空の映り込み（遠くほど強い）
            col += vec3(0.07, 0.10, 0.22) * fres * wet * 0.9;

            // 左右のショーウィンドウ・ビル正面の映り込み（実際のファサード画像を鏡面サンプリング）
            vec3 R = vec3(-V.x, V.y, -V.z);
            float ripple = (vnoise(P.xz * 3.3 + uTime * 0.35) - 0.5) * 0.06;
            R.x += ripple;
            if (abs(R.x) > 0.02) {
              float wallX = sign(R.x) * ${WALL_X.toFixed(2)};
              float s = (wallX - P.x) / R.x;
              if (s > 0.0) {
                float hitY = R.y * s;
                float hitZ = P.z + R.z * s;
                if (hitY < 22.0) {
                  float u = (hitZ / ${FACADE_TILE_W.toFixed(2)}) * (wallX > 0.0 ? 1.0 : -1.0);
                  vec3 fac = texture2D(uFacade, vec2(u, facadeV(hitY, ${FACADE_TILE_H.toFixed(2)}, 22.0)), 2.5).rgb;
                  float near = exp(-s * 0.035);
                  col += fac * fac * 1.15 * fres * wet * near;
                }
              }
            }

            // 街路樹イルミネーションと街路灯の金色の光の筋＋足元の光だまり
            vec3 gold = vec3(1.0, 0.72, 0.30);
            vec3 lampCol = vec3(1.0, 0.82, 0.52);
            float treeRef = 0.0;
            float lampRef = 0.0;
            float pool = 0.0;
            for (int i = 0; i < ${TREE_COUNT}; i++) {
              float zl = ${TREE_Z0.toFixed(1)} - float(i) * ${TREE_STEP.toFixed(1)};
              float zr = zl + ${TREE_RIGHT_SHIFT.toFixed(1)};
              if (abs(zl - P.z) > 70.0) continue;
              treeRef += streak(vec3(-${TREE_X.toFixed(2)}, 4.6, zl), C, P.xz, 0.85);
              treeRef += streak(vec3(${TREE_X.toFixed(2)}, 4.6, zr), C, P.xz, 0.85);
              lampRef += streak(vec3(-${LAMP_X.toFixed(2)}, 3.45, zl + ${LAMP_SHIFT.toFixed(1)}), C, P.xz, 0.16);
              lampRef += streak(vec3(${LAMP_X.toFixed(2)}, 3.45, zr + ${LAMP_SHIFT.toFixed(1)}), C, P.xz, 0.16);
              vec2 dl = P.xz - vec2(-${TREE_X.toFixed(2)}, zl);
              vec2 dr = P.xz - vec2(${TREE_X.toFixed(2)}, zr);
              pool += exp(-dot(dl, dl) / 7.0) + exp(-dot(dr, dr) / 7.0);
              vec2 ll = P.xz - vec2(-${LAMP_X.toFixed(2)}, zl + ${LAMP_SHIFT.toFixed(1)});
              vec2 lr = P.xz - vec2(${LAMP_X.toFixed(2)}, zr + ${LAMP_SHIFT.toFixed(1)});
              pool += (exp(-dot(ll, ll) / 3.2) + exp(-dot(lr, lr) / 3.2)) * 0.8;
            }
            // 重なった筋が白飛びしないよう柔らかく頭打ちにする
            treeRef = treeRef / (1.0 + treeRef * 0.9);
            lampRef = lampRef / (1.0 + lampRef * 0.6);
            pool = pool / (1.0 + pool * 0.5);
            float shimmer = 0.78 + 0.22 * vnoise(vec2(P.x * 6.0, P.z * 1.4) + uTime * 0.6);
            col += gold * treeRef * (0.40 + uPulse * 0.12) * wet * shimmer * (0.35 + fres);
            col += lampCol * lampRef * 0.8 * wet * shimmer * (0.35 + fres);
            col += pave * vec3(1.0, 0.74, 0.40) * pool * 1.15;

            // 石畳表面の細かなキラメキ（濡れた粒）
            float sparkle = pow(hash(floor(P.xz * 70.0)), 90.0) * (pool + treeRef) * joint;
            col += vec3(1.0, 0.9, 0.7) * sparkle * 0.35;

            col = applyFog(col, P);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [env],
  );

  mat.uniforms.uTime.value = localSec;
  mat.uniforms.uPulse.value = pulse;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -25]} material={mat}>
      <planeGeometry args={[WALL_X * 2 + 0.4, 300]} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ */
/* 丸の内／表参道風のビル街（高精細ファサードを歪みなく貼った 3D ビル）      */
/* ------------------------------------------------------------------ */
const FACADE_FRAGMENT = `
  varying vec3 vWorld;
  varying vec3 vN;
  uniform sampler2D uFacade;
  uniform float uTop;
  uniform float uSide;
  uniform vec3 uTint;
  uniform float uPulse;
  ${GLSL_FOG}
  ${GLSL_FACADE_V}
  void main() {
    vec3 n = normalize(vN);
    vec3 col;
    if (n.y > 0.5) {
      // 屋上：夜空に溶ける暗い面
      col = vec3(0.016, 0.022, 0.048);
    } else {
      float u;
      float shade = 1.0;
      if (abs(n.x) > 0.5) {
        // 並木道に面した正面（路面の映り込みと同じ割り当て）
        u = (vWorld.z / ${FACADE_TILE_W.toFixed(2)}) * uSide;
      } else {
        // 建物の妻側：同じ素材を少し暗く
        u = (vWorld.x / ${FACADE_TILE_W.toFixed(2)}) * (n.z > 0.0 ? 1.0 : -1.0);
        shade = 0.5;
      }
      vec3 t = texture2D(uFacade, vec2(u, facadeV(vWorld.y, ${FACADE_TILE_H.toFixed(2)}, uTop))).rgb;
      // 夜の色調：外壁の石は青く沈め、窓の灯り（明部）は温かく残す
      float l = dot(t, vec3(0.299, 0.587, 0.114));
      vec3 night = mix(vec3(0.42, 0.47, 0.66), vec3(1.0, 0.95, 0.86), smoothstep(0.35, 0.85, l));
      col = t * night * uTint * shade;
      // 上層ほど暗く（地上のイルミネーションの照り返しが届かない）
      col *= mix(1.0, 0.62, smoothstep(9.0, 34.0, vWorld.y));
      // 1F 付近は並木のシャンパンゴールドの照り返し
      col += t * vec3(0.16, 0.10, 0.03) * (1.0 - smoothstep(0.0, 7.0, vWorld.y)) * (1.0 + uPulse * 0.3);
      // コーニス（屋上の縁）に細い光
      col += vec3(0.25, 0.20, 0.13) * smoothstep(uTop - 0.25, uTop - 0.05, vWorld.y) * shade;
    }
    col = applyFog(col, vWorld);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const FACADE_VERTEX = `
  varying vec3 vWorld;
  varying vec3 vN;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CityBuildings: React.FC<{ pulse: number; env: Record<EnvKey, THREE.Texture> }> = ({ pulse, env }) => {
  const blocks = useMemo(() => {
    const r = mulberry32(31207);
    const out: Array<{ side: number; z0: number; len: number; top: number; depth: number; tint: THREE.Color }> = [];
    const yA = FACADE_TILE_H * 0.486;
    const band = FACADE_TILE_H * 0.462;
    const cap = FACADE_TILE_H * 0.052;
    for (const side of [-1, 1]) {
      // ファサードの継ぎ目が路面の映り込みと揃うよう、ビルの区切りは 9m グリッド上に置く
      let z = 99; // +Z 側の端（= 11 タイル）
      while (z > -126) {
        const tiles = r() < 0.55 ? 2 : 3;
        const len = tiles * FACADE_TILE_W;
        const far = z < -50 ? 1 : 0;
        const bands = far ? (r() < 0.7 ? 2 : 3) : 2 + Math.floor(r() * 3); // 奥のビルは低めにして東京タワーを見せる
        const top = yA + bands * band + cap;
        const warm = r();
        const tint = new THREE.Color(1.0, 0.97 + warm * 0.03, 0.94 + (1 - warm) * 0.08);
        out.push({ side, z0: z - len, len, top, depth: 14 + r() * 6, tint });
        z -= len;
      }
    }
    return out;
  }, []);

  const mats = useMemo(
    () =>
      blocks.map(
        (b) =>
          new THREE.ShaderMaterial({
            uniforms: {
              uFacade: { value: env.facade },
              uTop: { value: b.top },
              uSide: { value: b.side > 0 ? 1 : -1 },
              uTint: { value: b.tint },
              uPulse: { value: 0 },
              ...fogUniforms(),
            },
            vertexShader: FACADE_VERTEX,
            fragmentShader: FACADE_FRAGMENT,
          }),
      ),
    [blocks, env],
  );
  for (const m of mats) m.uniforms.uPulse.value = pulse;

  return (
    <group>
      {blocks.map((b, i) => (
        <mesh
          key={i}
          material={mats[i]}
          position={[b.side * (WALL_X + b.depth / 2), b.top / 2, b.z0 + b.len / 2]}
        >
          <boxGeometry args={[b.depth, b.top, b.len]} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 3D イルミネーション街路樹（高精細テクスチャ × 3 枚のクロスプレーン）      */
/*  黒背景はシェーダーで抜き、幹の暗い色は「覆い」として残す（前乗算合成）   */
/* ------------------------------------------------------------------ */
const TREE_TEX = { w: 1024, h: 1536, top: 90, bottom: 1390 };

const TREE_FRAGMENT = `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vN;
  uniform sampler2D uTree;
  uniform float uPulse;
  uniform float uTime;
  uniform float uSeed;
  ${GLSL_FOG}
  void main() {
    vec3 t = texture2D(uTree, vUv).rgb;
    float m = max(t.r, max(t.g, t.b));
    // 背景は完全な #000 → 0。幹の暗い樹皮（約 0.14）は覆いとして残す
    float occ = smoothstep(0.012, 0.09, m);
    if (occ < 0.004) discard;
    // 板を真横から見たときの細い線を消す（3 枚のうち正面寄りの板が主役になる）
    vec3 V = normalize(cameraPosition - vWorld);
    float facing = smoothstep(0.08, 0.42, abs(dot(V, normalize(vN))));
    // LED のきらめき：明るい粒だけをゆっくり明滅
    float led = smoothstep(0.55, 0.95, m);
    float tw = 0.88 + 0.12 * sin(uTime * 2.6 + uSeed * 7.0 + vUv.y * 40.0 + vUv.x * 23.0);
    vec3 col = t * (1.0 + led * (tw - 1.0 + uPulse * 0.18)) * 1.08;
    // フォグ：前乗算なので覆いの分だけフォグ色を足す
    float d = length(vWorld - cameraPosition);
    float f = clamp(1.0 - exp(-pow(uFogDensity * d, 2.0)), 0.0, 1.0);
    col = mix(col, uFogColor * occ, f);
    float a = occ * facing * 0.94;
    gl_FragColor = vec4(col * facing, a);
  }
`;

const TREE_VERTEX = `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vN;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const IlluminationAvenue: React.FC<{ localSec: number; pulse: number; env: Record<EnvKey, THREE.Texture> }> = ({
  localSec,
  pulse,
  env,
}) => {
  const { trees, lamps, bulbGeo, bulbMat, haloGeo, haloMat } = useMemo(() => {
    const r = mulberry32(202612);
    const trs: Array<{ x: number; z: number; h: number; yaw: number; seed: number }> = [];
    const lps: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < TREE_COUNT; i++) {
      const zl = TREE_Z0 - i * TREE_STEP;
      const zr = zl + TREE_RIGHT_SHIFT;
      trs.push({ x: -TREE_X, z: zl, h: 7.2 + r() * 1.0, yaw: r() * Math.PI, seed: r() });
      trs.push({ x: TREE_X, z: zr, h: 7.2 + r() * 1.0, yaw: r() * Math.PI, seed: r() });
      lps.push({ x: -LAMP_X, z: zl + LAMP_SHIFT });
      lps.push({ x: LAMP_X, z: zr + LAMP_SHIFT });
    }

    // 枝先に散る立体 LED（テクスチャの板の間を埋めて、どの角度からも厚みが出るように）
    const bulbsPerTree = 30;
    const total = trs.length * bulbsPerTree;
    const pos = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    const size = new Float32Array(total);
    const phase = new Float32Array(total);
    let idx = 0;
    for (const tr of trs) {
      for (let k = 0; k < bulbsPerTree; k++) {
        const ang = r() * Math.PI * 2;
        const hN = r();
        const crown = Math.sin(Math.min(1, hN * 1.15) * Math.PI * 0.92 + 0.15); // 樹冠のふくらみ
        const rad = (0.35 + Math.pow(r(), 0.6) * 2.25) * crown;
        pos[idx * 3] = tr.x + Math.cos(ang) * rad;
        pos[idx * 3 + 1] = tr.h * 0.42 + hN * tr.h * 0.55;
        pos[idx * 3 + 2] = tr.z + Math.sin(ang) * rad;
        const pick = r();
        const c = pick < 0.86 ? [1.0, 0.84, 0.5] : pick < 0.95 ? [1.0, 0.66, 0.3] : [0.6, 0.85, 1.0];
        col[idx * 3] = c[0];
        col[idx * 3 + 1] = c[1];
        col[idx * 3 + 2] = c[2];
        size[idx] = 1.4 + r() * 2.2;
        phase[idx] = r() * 6.283;
        idx++;
      }
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    bGeo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    bGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    bGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    const bMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uTime;
        uniform float uPulse;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = max(1.5, -mv.z);
          gl_PointSize = clamp(aSize * (120.0 / dist) * (1.0 + uPulse * 0.16), 1.5, 40.0);
          vColor = aColor;
          vAlpha = (0.55 + 0.45 * sin(uTime * 3.1 + aPhase)) * smoothstep(110.0, 30.0, dist);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = exp(-d * d * 30.0);
          float halo = exp(-d * d * 7.0) * 0.35;
          gl_FragColor = vec4(vColor * (1.2 * core + halo), (core + halo) * vAlpha);
        }
      `,
    });

    // 街路灯ランタンの柔らかな光暈
    const hPos = new Float32Array(lps.length * 3);
    lps.forEach((l, i) => {
      hPos[i * 3] = l.x;
      hPos[i * 3 + 1] = 3.45;
      hPos[i * 3 + 2] = l.z;
    });
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute("position", new THREE.BufferAttribute(hPos, 3));
    const hMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPulse: { value: 0 } },
      vertexShader: `
        varying float vFade;
        uniform float uPulse;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = max(1.0, -mv.z);
          gl_PointSize = clamp(260.0 / dist * (1.0 + uPulse * 0.08), 3.0, 220.0);
          vFade = smoothstep(120.0, 20.0, dist);
        }
      `,
      fragmentShader: `
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float g = exp(-d * d * 6.0) * 0.55 + exp(-d * d * 40.0) * 0.6;
          gl_FragColor = vec4(vec3(1.0, 0.80, 0.50) * g * vFade, 1.0);
        }
      `,
    });

    return { trees: trs, lamps: lps, bulbGeo: bGeo, bulbMat: bMat, haloGeo: hGeo, haloMat: hMat };
  }, []);

  const treeMats = useMemo(
    () =>
      trees.map(
        (tr) =>
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.CustomBlending,
            blendEquation: THREE.AddEquation,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            uniforms: {
              uTree: { value: env.tree },
              uPulse: { value: 0 },
              uTime: { value: 0 },
              uSeed: { value: tr.seed },
              ...fogUniforms(),
            },
            vertexShader: TREE_VERTEX,
            fragmentShader: TREE_FRAGMENT,
          }),
      ),
    [trees, env],
  );
  for (const m of treeMats) {
    m.uniforms.uPulse.value = pulse;
    m.uniforms.uTime.value = localSec;
  }
  bulbMat.uniforms.uTime.value = localSec;
  bulbMat.uniforms.uPulse.value = pulse;
  haloMat.uniforms.uPulse.value = pulse;

  // 板の寸法：テクスチャ内の樹の高さ（上端 90px〜根元 1390px）を tr.h m に合わせる
  const contentPx = TREE_TEX.bottom - TREE_TEX.top;

  return (
    <group>
      {trees.map((tr, i) => {
        const mPerPx = tr.h / contentPx;
        const ph = TREE_TEX.h * mPerPx;
        const pw = TREE_TEX.w * mPerPx;
        const cy = ph / 2 - (TREE_TEX.h - TREE_TEX.bottom) * mPerPx;
        return (
          <group key={i} position={[tr.x, 0, tr.z]} rotation={[0, tr.yaw, 0]}>
            {[0, 1, 2].map((k) => (
              <mesh
                key={k}
                material={treeMats[i]}
                position={[0, cy, 0]}
                rotation={[0, (k * Math.PI) / 3, 0]}
                scale={[k === 1 ? -1 : 1, 1, 1]}
              >
                <planeGeometry args={[pw, ph]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* 枝先の立体 LED */}
      <points geometry={bulbGeo} material={bulbMat} frustumCulled={false} renderOrder={15} />

      {/* クラシックな街路灯（黒いポール＋暖かく灯るランタン） */}
      {lamps.map((l, i) => (
        <group key={i} position={[l.x, 0, l.z]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.11, 0.15, 0.5, 12]} />
            <meshBasicMaterial color="#0d0f15" />
          </mesh>
          <mesh position={[0, 1.65, 0]}>
            <cylinderGeometry args={[0.045, 0.065, 3.0, 10]} />
            <meshBasicMaterial color="#12141b" />
          </mesh>
          <mesh position={[0, 3.18, 0]}>
            <cylinderGeometry args={[0.1, 0.07, 0.1, 10]} />
            <meshBasicMaterial color="#1a1c24" />
          </mesh>
          {/* ガラスの火袋（中が温かく発光） */}
          <mesh position={[0, 3.45, 0]}>
            <cylinderGeometry args={[0.15, 0.12, 0.44, 8]} />
            <meshBasicMaterial color="#ffd89a" toneMapped={false} />
          </mesh>
          {/* 笠 */}
          <mesh position={[0, 3.74, 0]}>
            <coneGeometry args={[0.24, 0.2, 8]} />
            <meshBasicMaterial color="#14161d" />
          </mesh>
          <mesh position={[0, 3.88, 0]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshBasicMaterial color="#14161d" />
          </mesh>
        </group>
      ))}
      <points geometry={haloGeo} material={haloMat} frustumCulled={false} renderOrder={16} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 並木道の先に輝く東京タワーの夜景（下端・左右・上端をフェードで馴染ませる） */
/* ------------------------------------------------------------------ */
const SKYLINE_W = 190;
const SKYLINE_H = SKYLINE_W * (936 / 1664);
const SKYLINE_Z = -178;
const SKYLINE_BOTTOM = -3.0;

const TokyoSkyline: React.FC<{ pulse: number; env: Record<EnvKey, THREE.Texture> }> = ({ pulse, env }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        uniforms: { uSky: { value: env.skyline }, uPulse: { value: 0 }, uFogColor: { value: FOG_COLOR.clone() } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform sampler2D uSky;
          uniform float uPulse;
          uniform vec3 uFogColor;
          void main() {
            vec3 t = texture2D(uSky, vUv).rgb;
            // 遠景の大気：わずかにフォグ色へ寄せて手前の並木と空気感を揃える
            vec3 col = mix(t, uFogColor * 1.8, 0.16);
            // 東京タワー周辺の明部だけビートでほんのり呼吸
            float l = dot(t, vec3(0.299, 0.587, 0.114));
            col *= 1.0 + smoothstep(0.45, 0.9, l) * uPulse * 0.12;
            float a = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
            a *= 1.0 - smoothstep(0.5, 0.86, vUv.y); // 星空部分は空ドームへ溶かす
            a *= smoothstep(0.0, 0.03, vUv.y);
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    [env],
  );
  mat.uniforms.uPulse.value = pulse;
  return (
    <mesh position={[0, SKYLINE_BOTTOM + SKYLINE_H / 2, SKYLINE_Z]} material={mat} renderOrder={-1}>
      <planeGeometry args={[SKYLINE_W, SKYLINE_H]} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ */
/* 主人公：VRM 1.0 の本物の 3D アニメキャラクター（@pixiv/three-vrm）     */
/*  - Remotion はフレームを順不同・複数タブで描くので、ポーズ・表情は      */
/*    すべて localSec の純粋関数で決める（揺れもの物理は使わない）          */
/*  - VRM 1.0 は +Z 向きが正面 → 回転なしでカメラ（+Z 側）を向く            */
/* ------------------------------------------------------------------ */
const HERO_HEIGHT = 1.62; // 足元〜頭頂（m）。v7 のカメラ構図（目線 1.4〜1.5m）に合わせる

type HeroVrm = { vrm: VRM; scale: number; footOffset: number };
let cachedVrm: HeroVrm | null = null;

// 12 月のヒロイン（栗色の髪・ネイビーの冬服・黒タイツ／ブーツ）へ寄せる色味（テクスチャに乗算）
const tintHeroMaterials = (vrm: VRM) => {
  const tints: Array<{ match: RegExp; lit: string; shade: string }> = [
    { match: /HAIR/i, lit: "#8e5c45", shade: "#4a2a22" }, // 栗色
    { match: /Tops/i, lit: "#33407c", shade: "#161c3c" }, // ネイビーのコート
    { match: /Bottoms/i, lit: "#3a3f5c", shade: "#1a1c2c" }, // 濃紺スカート
    { match: /Shoes/i, lit: "#3a3236", shade: "#141116" }, // 黒ブーツ
    { match: /EyeIris/i, lit: "#9aa2ff", shade: "#5a5ab8" }, // 青紫の瞳
  ];
  vrm.scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of list) {
      const t = tints.find((x) => x.match.test(m.name));
      const mt = m as THREE.Material & {
        color?: THREE.Color;
        shadeColorFactor?: THREE.Color;
        parametricRimColorFactor?: THREE.Color;
        parametricRimFresnelPowerFactor?: number;
        rimLightingMixFactor?: number;
      };
      if (t && mt.color) {
        mt.color.set(t.lit);
        if (mt.shadeColorFactor) mt.shadeColorFactor.set(t.shade);
      }
      if (/Body_00_SKIN/.test(m.name)) dressSkin(m as THREE.ShaderMaterial);
      // MToon のパラメトリック・リム：背後のイルミネーションに縁取られるシャンパンゴールド
      if (mt.parametricRimColorFactor) {
        mt.parametricRimColorFactor.set("#7a5a2a");
        mt.parametricRimFresnelPowerFactor = 4.0;
        mt.rimLightingMixFactor = 0.6;
      }
    }
  });
};

// 素肌の脚を黒タイツ、腕をネイビーの長袖に（バインドポーズの頂点位置でマスクして MToon に差し込む）
// 位置は VRM のバインドポーズ（T ポーズ・未スケール）：膝上 y≈0.52、手首 |x|≈0.544
const dressSkin = (mat: THREE.ShaderMaterial) => {
  if (!mat.vertexShader || mat.userData.dressed) return;
  mat.userData.dressed = true;
  mat.vertexShader = mat.vertexShader
    .replace("void main() {", "varying vec3 vBindPos;\nvoid main() {\n  vBindPos = position;");
  mat.fragmentShader = mat.fragmentShader
    .replace("void main() {", "varying vec3 vBindPos;\nvoid main() {")
    .replace(
      "material.shadingShift = shadingShiftFactor;",
      `{
        vec3 skin = material.diffuseColor;
        // 黒タイツ：ショートパンツの裾から下。ほんのり肌が透ける 60 デニール程度
        float tights = 1.0 - smoothstep(0.76, 0.79, vBindPos.y);
        vec3 tightsLit = vec3(0.05, 0.047, 0.062) + skin * 0.09;
        // ネイビーの長袖：二の腕（半袖の袖口より先）〜手首
        float ax = abs(vBindPos.x);
        float sleeve = smoothstep(0.2, 0.215, ax) * (1.0 - smoothstep(0.528, 0.538, ax)) * step(1.05, vBindPos.y);
        vec3 sleeveLit = vec3(0.030, 0.045, 0.17);
        material.diffuseColor = mix(material.diffuseColor, tightsLit, tights);
        material.shadeColor = mix(material.shadeColor, vec3(0.03, 0.03, 0.045), tights);
        material.diffuseColor = mix(material.diffuseColor, sleeveLit, sleeve);
        material.shadeColor = mix(material.shadeColor, vec3(0.010, 0.014, 0.05), sleeve);
      }
      material.shadingShift = shadingShiftFactor;`,
    );
  mat.needsUpdate = true;
};

// 首に巻く生成りのニットマフラー（トーラスの輪＋胸元に垂れる 2 本の端）
const buildMuffler = (neckRadius: number) => {
  const knit = (() => {
    // 縦畝のリブ編み風のバンプを手続き生成（決定論的）
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d")!;
    for (let x = 0; x < 128; x++) {
      const rib = 0.5 + 0.5 * Math.cos((x / 128) * Math.PI * 2 * 12);
      const v = Math.round(200 + rib * 55);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, 0, 1, 128);
    }
    for (let y = 0; y < 128; y += 8) {
      g.fillStyle = "rgba(0,0,0,0.08)";
      g.fillRect(0, y, 128, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const makeMat = (repeatX: number, repeatY: number) => {
    const map = knit.clone();
    map.repeat.set(repeatX, repeatY);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ color: "#fff4e0", map, roughness: 0.95, metalness: 0, emissive: "#6a5c48", emissiveMap: map });
  };
  const group = new THREE.Group();
  group.name = "KnitMuffler";
  // 首周りの輪（2 重に巻いてふんわり厚みを出す）
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(neckRadius + 0.028, 0.034, 14, 40), makeMat(10, 1));
  ring1.rotation.x = Math.PI / 2;
  ring1.scale.set(1.0, 0.92, 1.05);
  ring1.position.set(0, 0.0, 0.004);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(neckRadius + 0.034, 0.03, 14, 40), makeMat(10, 1));
  ring2.rotation.x = Math.PI / 2 - 0.12;
  ring2.scale.set(1.04, 0.95, 1.06);
  ring2.position.set(0, -0.036, 0.008);
  group.add(ring1, ring2);
  // 前に垂れるマフラー端（少し左寄りに 2 枚重ね・先端にフリンジ）
  const tails: THREE.Mesh[] = [];
  for (const [i, x, len, rz] of [
    [0, 0.045, 0.26, -0.06],
    [1, 0.008, 0.2, 0.1],
  ] as const) {
    const geo = new THREE.BoxGeometry(0.085, len, 0.022, 2, 8, 1);
    geo.translate(0, -len / 2, 0);
    // 胸のふくらみに沿って少し前へ反らせる
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k);
      const s = -y / len;
      p.setZ(k, p.getZ(k) + Math.sin(s * Math.PI * 0.9) * 0.05 + s * 0.012);
    }
    geo.computeVertexNormals();
    const tail = new THREE.Mesh(geo, makeMat(1.2, 3));
    tail.position.set(x, -0.03 - i * 0.012, neckRadius + 0.06 + i * 0.012);
    tail.rotation.set(-0.08, 0, rz);
    // フリンジ
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.01), makeMat(6, 1));
    fr.position.set(0, -len - 0.012, 0.05 * Math.sin(Math.PI * 0.9) + 0.012);
    tail.add(fr);
    tails.push(tail);
    group.add(tail);
  }
  group.traverse((o) => {
    (o as THREE.Mesh).frustumCulled = false;
  });
  return group;
};

const useHeroVrm = () => {
  const [hero, setHero] = useState<HeroVrm | null>(cachedVrm);
  useEffect(() => {
    if (cachedVrm) {
      setHero(cachedVrm);
      return;
    }
    const handle = delayRender("december-lights-hero-vrm", { timeoutInMilliseconds: 120000 });
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    loader.load(
      staticFile("december-lights/heroine.vrm"),
      (gltf) => {
        const vrm = gltf.userData.vrm as VRM;
        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        VRMUtils.combineSkeletons(gltf.scene);
        tintHeroMaterials(vrm);
        // 揺れもの物理は使わない（フレーム順不同のため）。表情の自動視線も切る
        if (vrm.lookAt) vrm.lookAt.autoUpdate = false;

        // 身長と足元：Tポーズの外接箱から求める
        vrm.scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(vrm.scene);
        const scale = HERO_HEIGHT / (box.max.y - box.min.y);
        const footOffset = -box.min.y * scale;

        // マフラーは首の正規化ボーンに取り付ける（軸がワールドと平行なので位置合わせが素直）
        const neck = vrm.humanoid.getNormalizedBoneNode("neck");
        if (neck) {
          const m = buildMuffler(0.052);
          m.position.set(0, 0.03, 0.006);
          neck.add(m);
        }
        cachedVrm = { vrm, scale, footOffset };
        setHero(cachedVrm);
        continueRender(handle);
      },
      undefined,
      (err) => {
        console.error("Failed to load December Lights heroine VRM", err);
        continueRender(handle);
      },
    );
  }, []);
  return hero;
};

// 見上げ区間（15.5〜20s）：頭と首をゆっくり上へ。カメラのティルトアップへ繋ぐ
const LOOKUP_RANGE = { inStart: 15.5, inEnd: 17.3, outStart: 21.2, outEnd: 22.5 } as const;

const lookUpAmount = (t: number) =>
  smoothstep(LOOKUP_RANGE.inStart, LOOKUP_RANGE.inEnd, t) * (1 - smoothstep(LOOKUP_RANGE.outStart, LOOKUP_RANGE.outEnd, t));

// 3〜4 秒おきの自然なまばたき（間隔は決定論的な擬似乱数）
const BLINK_TIMES = (() => {
  const r = mulberry32(4120);
  const out: number[] = [];
  let t = 1.1;
  while (t < 30) {
    out.push(t);
    t += 3.0 + r() * 1.1;
  }
  return out;
})();
const blinkWeight = (t: number) => {
  for (const b of BLINK_TIMES) {
    const d = t - b;
    if (d < 0 || d > 0.22) continue;
    // 閉じるのは速く（0.08s）、開くのはゆっくり（0.14s）
    return d < 0.08 ? smoothstep(0, 0.08, d) : 1 - smoothstep(0.08, 0.22, d);
  }
  return 0;
};

const poseHero = (vrm: VRM, t: number, pulse: number) => {
  const h = vrm.humanoid;
  const bone = (name: VRMHumanBoneName) => h.getNormalizedBoneNode(name);
  h.resetNormalizedPose();
  const look = lookUpAmount(t);
  const breath = Math.sin(t * Math.PI * 2 * 0.24); // 約 4 秒周期の呼吸
  const wind = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 1.13 + 1.3) * 0.4; // 冬の風のゆらぎ

  const set = (name: VRMHumanBoneName, x: number, y: number, z: number) => {
    const b = bone(name);
    if (b) b.rotation.set(x, y, z);
  };

  // 体幹：ごく繊細な揺らぎ＋呼吸
  set("hips", 0, Math.sin(t * 0.45) * 0.015, wind * 0.008);
  set("spine", -0.02 + breath * 0.008, 0, -wind * 0.006);
  set("chest", breath * 0.014 - look * 0.06, 0, 0);
  set("upperChest", breath * 0.01 - look * 0.05, 0, 0);
  // 首と頭：少し首をかしげた佇まい → 見上げ（x が負 = 上向き）
  set("neck", 0.04 - look * 0.32, 0.03 * Math.sin(t * 0.35), 0.03 - look * 0.02);
  set("head", 0.05 - look * 0.42 + breath * 0.006, 0.04 * Math.sin(t * 0.3 + 0.6) - look * 0.05, 0.06 - look * 0.05);

  // 脚：わずかに片足重心（左足に体重、右膝をゆるめる）
  set("leftUpperLeg", 0, 0, 0.015);
  set("rightUpperLeg", -0.06, 0, -0.03);
  set("rightLowerLeg", 0.12, 0, 0);
  set("rightFoot", -0.06, 0, 0);

  // 腕：体側へ下ろし、手は体の前でふんわり重ねる（T ポーズを完全に崩す）
  const shoulderBreath = breath * 0.012;
  set("leftShoulder", 0, 0, -0.06 - shoulderBreath);
  set("rightShoulder", 0, 0, 0.06 + shoulderBreath);
  set("leftUpperArm", 0.0, -0.42, -1.18 + wind * 0.006);
  set("rightUpperArm", 0.0, 0.42, 1.18 - wind * 0.006);
  set("leftLowerArm", 0, -1.05, 0.0);
  set("rightLowerArm", 0, 1.05, 0.0);
  set("leftHand", 0.0, -0.1, -0.2);
  set("rightHand", 0.0, 0.1, 0.2);
  // 指：軽く丸める
  for (const side of ["left", "right"] as const) {
    const s = side === "left" ? -1 : 1;
    for (const f of ["Index", "Middle", "Ring", "Little"] as const) {
      const curl = 0.28 + (f === "Little" ? 0.12 : f === "Ring" ? 0.06 : 0);
      set(`${side}${f}Proximal` as VRMHumanBoneName, 0, 0, s * curl);
      set(`${side}${f}Intermediate` as VRMHumanBoneName, 0, 0, s * curl * 1.1);
      set(`${side}${f}Distal` as VRMHumanBoneName, 0, 0, s * curl * 0.8);
    }
    set(`${side}ThumbProximal` as VRMHumanBoneName, 0, s * 0.25, 0);
  }

  // 表情
  const em = vrm.expressionManager;
  if (em) {
    const chorus = smoothstep(CHORUS_DROP_LOCAL_SEC - 0.4, CHORUS_DROP_LOCAL_SEC + 0.8, t);
    em.setValue("relaxed", 0.3 * (1 - chorus) + 0.2 * chorus);
    em.setValue("happy", (0.4 + pulse * 0.04) * chorus * (1 - look * 0.25));
    em.setValue("lookUp", look * 0.85);
    em.setValue("blink", blinkWeight(t));
    em.update();
  }
  h.update();
  vrm.nodeConstraintManager?.update();
};

const HeroineVRM3D: React.FC<{ localSec: number; pulse: number; hero: HeroVrm }> = ({ localSec, pulse, hero }) => {
  const { camera } = useThree();
  const [hx, hy, hz] = getHeroPos(localSec);
  const inChorus = localSec >= CHORUS_DROP_LOCAL_SEC;

  poseHero(hero.vrm, localSec, pulse);

  // 主人公専用ライト：カメラ側から顔を包む柔らかいフィル＋背面上方のシャンパンゴールドのリム
  const lights = useMemo(() => {
    const fill = new THREE.DirectionalLight("#fff1e2", 0.9);
    const rim = new THREE.DirectionalLight("#ffd08a", 1.0);
    const target = new THREE.Object3D();
    fill.target = target;
    rim.target = target;
    return { fill, rim, target };
  }, []);
  const faceY = hy + HERO_HEIGHT * 0.9;
  lights.target.position.set(hx, faceY, hz);
  const toCam = new THREE.Vector3(camera.position.x - hx, 0, camera.position.z - hz).normalize();
  lights.fill.position.set(hx + toCam.x * 3 + 0.6, faceY + 1.3, hz + toCam.z * 3);
  lights.fill.intensity = 0.85 + lookUpAmount(localSec) * 0.2;
  lights.rim.position.set(hx - toCam.x * 3 + 0.4, faceY + 2.0, hz - toCam.z * 3);
  lights.rim.intensity = (inChorus ? 1.1 : 0.8) + pulse * 0.25;

  const haloMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uStrength: { value: 0 } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uStrength;
          void main() {
            float r = length(vUv - 0.5) * 2.0;
            float g = exp(-r * r * 5.5) * (1.0 - smoothstep(0.8, 1.0, r));
            gl_FragColor = vec4(vec3(1.0, 0.80, 0.48) * g * uStrength, 1.0);
          }
        `,
      }),
    [],
  );
  haloMat.uniforms.uStrength.value = 0.2 + pulse * 0.1;

  // 口元からふわりと昇る白い息（見上げ中は上へ）
  const look = lookUpAmount(localSec);
  const mouthY = hy + HERO_HEIGHT * 0.87;
  const breathPuffs = [0, 1, 2, 3];

  return (
    <>
      <primitive object={lights.target} />
      <primitive object={lights.fill} />
      <primitive object={lights.rim} />
      <group position={[hx, 0, hz]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} material={haloMat}>
          <planeGeometry args={[1.8, 1.8]} />
        </mesh>
        <group position={[0, hy + hero.footOffset, 0]} scale={hero.scale}>
          <primitive object={hero.vrm.scene} />
        </group>
        {breathPuffs.map((k) => {
          const cycle = (localSec * 0.48 + k * 0.25) % 1.0;
          const alpha = Math.sin(cycle * Math.PI) * (inChorus ? 0.16 : 0.26);
          if (alpha < 0.005) return null;
          return (
            <mesh
              key={k}
              position={[
                Math.sin(localSec * 1.4 + k) * 0.05,
                mouthY + cycle * (0.3 + look * 0.25),
                0.13 + cycle * (0.22 - look * 0.12),
              ]}
            >
              <sphereGeometry args={[0.03 + cycle * 0.1, 10, 10]} />
              <meshBasicMaterial color="#e8f3ff" transparent opacity={alpha} depthWrite={false} />
            </mesh>
          );
        })}
      </group>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 多層 3D 玉ボケ＆冬の光粒（前ボケがカメラ横を駆け抜ける圧倒的立体感）      */
/* ------------------------------------------------------------------ */
const BokehParticles: React.FC<{ localSec: number; pulse: number }> = ({ localSec, pulse }) => {
  const { geo, mat } = useMemo(() => {
    const r = mulberry32(9912);
    const count = 320;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const speed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 22;
      pos[i * 3 + 1] = 0.4 + r() * 11.5;
      pos[i * 3 + 2] = 40 - r() * 145;
      const warm = r() < 0.68;
      col[i * 3] = warm ? 1.0 : 0.55;
      col[i * 3 + 1] = warm ? 0.82 : 0.85;
      col[i * 3 + 2] = warm ? 0.46 : 1.0;
      size[i] = 6.0 + Math.pow(r(), 2.0) * 28.0;
      speed[i] = 0.4 + r() * 1.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aSpeed;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uTime;
        uniform float uPulse;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * aSpeed + p.z * 0.2) * 0.45;
          p.x += cos(uTime * aSpeed * 0.7 + p.y) * 0.35;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = max(1.2, -mv.z);
          gl_PointSize = clamp(aSize * (52.0 / dist) * (1.0 + uPulse * 0.14), 3.0, 140.0);
          vColor = aColor;
          vAlpha = smoothstep(90.0, 18.0, dist) * (0.28 + 0.18 * sin(uTime * 2.2 + p.x));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          // 劇場版アニメ風のやわらかい玉ボケ（わずかに縁が明るい）
          float disc = 1.0 - smoothstep(0.36, 0.5, d);
          float rim = smoothstep(0.28, 0.44, d) * (1.0 - smoothstep(0.44, 0.5, d));
          gl_FragColor = vec4(vColor, (disc * 0.65 + rim * 0.45) * vAlpha);
        }
      `,
    });
    return { geo: g, mat: m };
  }, []);

  mat.uniforms.uTime.value = localSec;
  mat.uniforms.uPulse.value = pulse;

  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={25} />;
};

/* ------------------------------------------------------------------ */
/* ロマンチックに舞い降りる 3D 粉雪（主人公の周りをスローモーションで漂う） */
/* ------------------------------------------------------------------ */
const RomanticSnowfall: React.FC<{ localSec: number }> = ({ localSec }) => {
  const { geo, mat } = useMemo(() => {
    const r = mulberry32(1225);
    const count = 380;
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const speed = new Float32Array(count);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 18;
      pos[i * 3 + 1] = r() * 14;
      pos[i * 3 + 2] = 6 - r() * 34;
      size[i] = 2.4 + Math.pow(r(), 1.8) * 7.5;
      speed[i] = 0.45 + r() * 0.65;
      phase[i] = r() * 6.283;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
    g.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute float aSize;
        attribute float aSpeed;
        attribute float aPhase;
        varying float vAlpha;
        uniform float uTime;
        void main() {
          vec3 p = position;
          p.y = mod(p.y - uTime * aSpeed, 14.0);
          p.x += sin(uTime * 0.85 + aPhase) * 0.55;
          p.z += cos(uTime * 0.65 + aPhase) * 0.35;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = max(1.0, -mv.z);
          gl_PointSize = clamp(aSize * (34.0 / dist), 2.0, 26.0);
          vAlpha = smoothstep(32.0, 4.0, dist) * (0.45 + 0.35 * sin(uTime * 1.9 + aPhase));
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float soft = exp(-d * d * 12.0);
          gl_FragColor = vec4(vec3(0.96, 0.97, 1.0), soft * vAlpha);
        }
      `,
    });
    return { geo: g, mat: m };
  }, []);

  mat.uniforms.uTime.value = localSec;
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={26} />;
};

/* ------------------------------------------------------------------ */
/* メイン 3D シーンエクスポート                                           */
/* ------------------------------------------------------------------ */
export const DecemberLightsScene3D: React.FC<{ localSec: number }> = ({ localSec }) => {
  const songSec = PROTO_START_SEC + localSec;
  const pulse = beatPulse(songSec);
  const inChorus = localSec >= CHORUS_DROP_LOCAL_SEC;
  const [hx, , hz] = getHeroPos(localSec);
  const hero = useHeroVrm();
  const envTexs = useEnvTextures();

  return (
    <ThreeCanvas
      width={WIDTH}
      height={HEIGHT}
      flat
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ fov: 44, position: [0, 1.7, 7], near: 0.1, far: 300 }}
    >
      <color attach="background" args={["#050914"]} />
      <fogExp2 attach="fog" args={["#091024", 0.011]} />

      <ambientLight intensity={0.55} color="#7ea4e8" />
      <directionalLight position={[6, 12, 8]} intensity={0.35} color="#ffe0a8" />
      {/* 主人公の背後から照らす温かい金色の逆光（リムライト用） */}
      <pointLight position={[hx, 3.2, hz - 3.5]} intensity={inChorus ? 2.2 + pulse * 0.8 : 1.5} distance={12} color="#ffcf7d" />

      <CamRig localSec={localSec} songSec={songSec} />
      <WinterSky localSec={localSec} />
      {envTexs ? (
        <>
          <TokyoSkyline pulse={pulse} env={envTexs} />
          <WetAvenueRoad localSec={localSec} pulse={pulse} env={envTexs} />
          <CityBuildings pulse={pulse} env={envTexs} />
          <IlluminationAvenue localSec={localSec} pulse={pulse} env={envTexs} />
        </>
      ) : null}
      {hero ? <HeroineVRM3D localSec={localSec} pulse={pulse} hero={hero} /> : null}
      <BokehParticles localSec={localSec} pulse={pulse} />
      <RomanticSnowfall localSec={localSec} />
    </ThreeCanvas>
  );
};

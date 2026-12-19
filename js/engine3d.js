// Henry Street Dash — Photoreal 3D Engine
// Three.js r170 + Poly Haven CC0 HDRI/PBR + photoreal facade textures + rigged Mixamo humans
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const Audio = window.HSD.Audio;
const params = new URLSearchParams(location.search);
const LOW = params.has('low') || window.matchMedia('(pointer: coarse)').matches;
const DEBUG_PUNCH = params.get('debug') === 'punch';

// ---------------------------------------------------------------------------
// DOM
// ---------------------------------------------------------------------------
const container = document.getElementById('viewport3d');
const fxCanvas = document.getElementById('fxCanvas');
const fxCtx = fxCanvas.getContext('2d');
const scoreEl = document.getElementById('scoreVal');
const bestEl = document.getElementById('bestVal');
const comboEl = document.getElementById('comboVal');
const heartsEl = document.getElementById('heartsVal');
const rushWrap = document.getElementById('rushWrap');
const rushFill = document.getElementById('rushFill');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlaySub = document.getElementById('overlaySub');
const goStats = document.getElementById('goStats');
const startBtn = document.getElementById('startBtn');
const muteBtn = document.getElementById('muteBtn');
const pauseBtn = document.getElementById('pauseBtn');

// ---------------------------------------------------------------------------
// Renderer, camera, post-processing
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1c2333, 0.0088);
scene.background = new THREE.Color(0x1c2333);

const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 400);
camera.position.set(0, 2.15, 4.4);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1 : 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
container.appendChild(renderer.domElement);

const composerTarget = new THREE.WebGLRenderTarget(1280, 720, {
  type: THREE.HalfFloatType,
  samples: LOW ? 0 : 4
});
const composer = new EffectComposer(renderer, composerTarget);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.55, 0.5, 0.86);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Cinematic grade: split-tone, contrast, vignette, film grain, chromatic aberration
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    rush: { value: 0 },
    damage: { value: 0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float rush;
    uniform float damage;
    varying vec2 vUv;
    float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float ca = 0.0016 + rush * 0.006 + damage * 0.01;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + c * ca).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - c * ca).b;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col *= mix(vec3(0.9, 1.0, 1.1), vec3(1.1, 1.0, 0.88), smoothstep(0.15, 0.75, l));
      col = (col - 0.5) * 1.07 + 0.5;
      col = mix(vec3(l), col, 1.1);
      float v = smoothstep(0.92, 0.3, length(c * vec2(1.0, 0.85)));
      col *= mix(0.55, 1.0, v);
      col = mix(col, vec3(1.0, 0.15, 0.1), damage * 0.35 * (1.0 - v));
      col += (rand(vUv * vec2(1920.0, 1080.0) + fract(time)) - 0.5) * 0.04;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};
const gradePass = new ShaderPass(GradeShader);
composer.addPass(gradePass);

let reflector = null;

function resize() {
  const rect = container.getBoundingClientRect();
  const w = Math.max(320, Math.floor(rect.width));
  const h = Math.max(180, Math.floor(rect.height));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
  fxCanvas.width = w;
  fxCanvas.height = h;
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------------------
// Lighting
// ---------------------------------------------------------------------------
const hemi = new THREE.HemisphereLight(0x8ea6d6, 0x2a1d14, 0.35);
scene.add(hemi);

const skyLight = new THREE.DirectionalLight(0xb4c8ff, 1.15);
skyLight.position.set(6, 18, 6);
skyLight.castShadow = true;
skyLight.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
skyLight.shadow.camera.near = 1;
skyLight.shadow.camera.far = 60;
skyLight.shadow.camera.left = -14;
skyLight.shadow.camera.right = 14;
skyLight.shadow.camera.top = 16;
skyLight.shadow.camera.bottom = -16;
skyLight.shadow.bias = -0.0004;
skyLight.shadow.normalBias = 0.02;
scene.add(skyLight);
scene.add(skyLight.target);

// Recycled pools of warm lamp + shop-window spill lights (keeps forward-render cost low)
const lampLights = [];
const spillLights = [];
for (let i = 0; i < (LOW ? 3 : 6); i++) {
  const l = new THREE.PointLight(0xffb066, 60, 20, 2);
  scene.add(l);
  lampLights.push(l);
}
for (let i = 0; i < (LOW ? 0 : 6); i++) {
  const l = new THREE.PointLight(0xffd7a0, 35, 14, 2);
  scene.add(l);
  spillLights.push(l);
}

// ---------------------------------------------------------------------------
// Loaders
// ---------------------------------------------------------------------------
const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
const gltfLoader = new GLTFLoader(manager);
const rgbeLoader = new RGBELoader(manager);

function loadTex(path, srgb = true) {
  return new Promise((resolve) => {
    texLoader.load(path, (t) => {
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      resolve(t);
    }, undefined, () => resolve(null));
  });
}
function loadGLTF(path) {
  return new Promise((resolve) => gltfLoader.load(path, resolve, undefined, () => resolve(null)));
}
function loadHDR(path) {
  return new Promise((resolve) => rgbeLoader.load(path, resolve, undefined, () => resolve(null)));
}

// Isolate bright (lit window) pixels from a facade photo -> emissive map for bloom
function makeEmissiveMask(img) {
  const w = 1024;
  const h = Math.round((w * img.height) / img.width);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h);
  const p = d.data;
  const ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i] / 255;
    const gg = p[i + 1] / 255;
    const b = p[i + 2] / 255;
    const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
    // Very bright pixels (cool-lit shop interiors) or warm + bright pixels (lit windows).
    // Pale stone / red brick stay dark so only real light sources bloom.
    const k = Math.min(1, ss(0.78, 0.97, l) + ss(0.1, 0.28, r - b) * ss(0.5, 0.75, l));
    const kk = 0.16 + k * 1.5;
    p[i] *= kk;
    p[i + 1] *= kk;
    p[i + 2] *= kk;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mirroredTex(tex) {
  const t = tex.clone();
  t.repeat.x = -1;
  t.offset.x = 1;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------
// World constants
// ---------------------------------------------------------------------------
const LANE_W = 2.4;
const STREET_HALF = 7.0;
const SEG_LEN = 22;
const SEG_COUNT = 12;
const SPAWN_Z = -75;

// Sign placement measured from each photo's blank fascia:
// u = horizontal centre (0..1), y = vertical centre from the bottom (0..1), w/h in metres
const FACADES = {
  arnotts: {
    file: 'assets/facades/facade_arnotts.jpg', light: 0xffc98a,
    signs: [{ u: 0.5, y: 0.3, w: 10, h: 0.72, bg: '#11352a', fg: '#f3d27a' }]
  },
  penneys: {
    file: 'assets/facades/facade_penneys.jpg', light: 0xdbe9ff,
    signs: [{ u: 0.5, y: 0.266, w: 11, h: 0.8, bg: '#16399a', fg: '#ffffff' }]
  },
  georgian: {
    file: 'assets/facades/facade_georgian.jpg', light: 0xffd29a,
    signs: [
      { u: 0.25, y: 0.275, w: 8.2, h: 0.6, bg: '#7a1418', fg: '#fbe7b0' },
      { u: 0.745, y: 0.275, w: 8.2, h: 0.6, bg: '#1b2127', fg: '#e9c46a' }
    ]
  },
  stone: {
    file: 'assets/facades/facade_stone.jpg', light: 0xffdcae,
    signs: [{ u: 0.69, y: 0.25, w: 10, h: 0.66, bg: '#0f1113', fg: '#e8c66a' }]
  }
};
const LEFT_SEQ = [
  { f: 'arnotts', signs: ['ARNOTTS'], flip: false },
  { f: 'georgian', signs: ['DELI & ROLLS', 'PHONE REPAIRS'], flip: false },
  { f: 'stone', signs: ['ILAC CENTRE'], flip: false },
  { f: 'georgian', signs: ['THE CHIPPER', 'BOOKMAKERS'], flip: true }
];
const RIGHT_SEQ = [
  { f: 'penneys', signs: ['PENNEYS'], flip: false },
  { f: 'stone', signs: ['JERVIS'], flip: true },
  { f: 'georgian', signs: ['BUTLERS', 'EASONS'], flip: true },
  { f: 'arnotts', signs: ['DUNNES STORES'], flip: true }
];

const assets = { facades: {} };
const streetSegments = [];
let roadTextures = [];

// ---------------------------------------------------------------------------
// Signs (crisp, backlit letters on the blank fascia)
// ---------------------------------------------------------------------------
function makeSign(text, bg, fg, w, h) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.max(48, Math.round((1024 * h) / w));
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg;
  g.font = `700 ${Math.round(c.height * 0.62)}px "Georgia", "Times New Roman", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = fg;
  g.shadowBlur = 14;
  g.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  // Emissive only from letters
  const ce = document.createElement('canvas');
  ce.width = c.width;
  ce.height = c.height;
  const ge = ce.getContext('2d');
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, ce.width, ce.height);
  ge.fillStyle = fg;
  ge.font = g.font;
  ge.textAlign = 'center';
  ge.textBaseline = 'middle';
  ge.fillText(text, ce.width / 2, ce.height / 2 + 4);
  const etex = new THREE.CanvasTexture(ce);
  etex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: etex,
    emissive: 0xffffff,
    emissiveIntensity: 2.2,
    roughness: 0.4,
    metalness: 0.1
  });
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat);
}

// ---------------------------------------------------------------------------
// Street construction
// ---------------------------------------------------------------------------
function buildRoad(diff, nor, rough) {
  const length = 320;
  if (!LOW) {
    const dpr = renderer.getPixelRatio();
    reflector = new Reflector(new THREE.PlaneGeometry(STREET_HALF * 2, length), {
      clipBias: 0.003,
      textureWidth: Math.floor(window.innerWidth * dpr * 0.5),
      textureHeight: Math.floor(window.innerHeight * dpr * 0.5),
      color: 0x8c96a3
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(0, -0.005, -length / 2 + 20);
    scene.add(reflector);
  }

  const repeatX = 5;
  const repeatY = length / 2.8;
  for (const t of [diff, nor, rough]) {
    if (!t) continue;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  roadTextures = [diff, nor, rough].filter(Boolean);

  const roadMat = new THREE.MeshStandardMaterial({
    map: diff,
    normalMap: nor,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughnessMap: rough,
    roughness: 0.55,
    metalness: 0.0,
    color: 0x9a9a9a,
    transparent: !LOW,
    opacity: LOW ? 1 : 0.8,
    envMapIntensity: 1.2
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(STREET_HALF * 2, length), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.004, -length / 2 + 20);
  road.receiveShadow = true;
  road.renderOrder = -1;
  scene.add(road);
}

const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.8 });
const massMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.95 });

function buildFacadeSide(seg, side, entry) {
  const cfg = FACADES[entry.f];
  const fa = assets.facades[entry.f];
  const width = SEG_LEN;
  const height = fa ? (width * fa.aspectInv) : 12.4;

  let mat;
  if (fa) {
    mat = new THREE.MeshStandardMaterial({
      map: entry.flip ? fa.mapFlip : fa.map,
      emissiveMap: entry.flip ? fa.emFlip : fa.em,
      emissive: 0xffffff,
      emissiveIntensity: 1.6,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.35
    });
  } else {
    mat = new THREE.MeshStandardMaterial({ color: 0x5a3a30, roughness: 0.9 });
  }
  const facade = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  const x = side * STREET_HALF;
  facade.position.set(x, height / 2, 0);
  facade.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  facade.receiveShadow = true;
  seg.add(facade);

  // Building mass + cornice give the facade real depth and a crisp roofline
  const mass = new THREE.Mesh(new THREE.BoxGeometry(10, height + 0.6, width), massMat);
  mass.position.set(x + side * 5.05, (height + 0.6) / 2, 0);
  seg.add(mass);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, width), stoneMat);
  cornice.position.set(x - side * 0.25, height + 0.1, 0);
  cornice.castShadow = true;
  seg.add(cornice);

  // Fascia signs (children of the facade so they share its orientation; mirrored facades flip u)
  cfg.signs.forEach((s, idx) => {
    const text = entry.signs[idx];
    if (!text) return;
    const sign = makeSign(text, s.bg, s.fg, s.w, s.h);
    const u = entry.flip ? 1 - s.u : s.u;
    sign.position.set((u - 0.5) * width, (s.y - 0.5) * height, 0.05);
    facade.add(sign);
  });

  // Lamp
  if (assets.lamp) {
    const lamp = assets.lamp.clone();
    lamp.position.set(side * (STREET_HALF - 1.6), 0, -SEG_LEN / 2);
    seg.add(lamp);
  }

  seg.userData.lights.push(
    { kind: 'lamp', local: new THREE.Vector3(side * (STREET_HALF - 1.6), 5.0, -SEG_LEN / 2), color: 0xffb066 },
    { kind: 'spill', local: new THREE.Vector3(side * (STREET_HALF - 1.2), 1.8, -4), color: cfg.light },
    { kind: 'spill', local: new THREE.Vector3(side * (STREET_HALF - 1.2), 1.8, 5), color: cfg.light }
  );
}

function buildStreetWorld() {
  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = new THREE.Group();
    seg.userData.lights = [];
    seg.position.z = 10 - i * SEG_LEN;
    buildFacadeSide(seg, -1, LEFT_SEQ[i % LEFT_SEQ.length]);
    buildFacadeSide(seg, 1, RIGHT_SEQ[i % RIGHT_SEQ.length]);
    scene.add(seg);
    streetSegments.push(seg);
  }

  if (assets.spire) {
    const spire = assets.spire.clone();
    spire.position.set(0, 0, -230);
    spire.scale.setScalar(1.9);
    scene.add(spire);
  }
}

const _tmpV = new THREE.Vector3();
function updateLightPools() {
  const lamps = [];
  const spills = [];
  for (const seg of streetSegments) {
    for (const L of seg.userData.lights) {
      _tmpV.copy(L.local).add(seg.position);
      if (_tmpV.z < -45 || _tmpV.z > 10) continue;
      const entry = { pos: _tmpV.clone(), color: L.color, d: Math.abs(_tmpV.z + 8) };
      (L.kind === 'lamp' ? lamps : spills).push(entry);
    }
  }
  lamps.sort((a, b) => a.d - b.d);
  spills.sort((a, b) => a.d - b.d);
  lampLights.forEach((l, i) => {
    const e = lamps[i];
    l.visible = !!e;
    if (e) l.position.copy(e.pos);
  });
  spillLights.forEach((l, i) => {
    const e = spills[i];
    l.visible = !!e;
    if (e) {
      l.position.copy(e.pos);
      l.color.setHex(e.color);
    }
  });
}

// ---------------------------------------------------------------------------
// Rain
// ---------------------------------------------------------------------------
const RAIN_COUNT = LOW ? 250 : 600;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (Math.random() - 0.5) * 16;
  const ry = Math.random() * 10;
  const rz = 6 - Math.random() * 60;
  rainPositions.set([rx, ry, rz, rx - 0.03, ry - 0.42, rz + 0.12], i * 6);
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainLines = new THREE.LineSegments(
  rainGeo,
  new THREE.LineBasicMaterial({ color: 0xc8dcff, transparent: true, opacity: 0.22, fog: true })
);
rainLines.frustumCulled = false;
scene.add(rainLines);

// ---------------------------------------------------------------------------
// Characters (rigged Mixamo humans + animated bird)
// ---------------------------------------------------------------------------
const clips = {};
const tintCache = new Map();

function stripRootMotion(clip) {
  const c = clip.clone();
  c.tracks = c.tracks.filter((t) => !t.name.endsWith('.position'));
  return c;
}

function tintedMaterial(mat, tintHex) {
  const key = `${mat.uuid}|${tintHex}`;
  if (!tintCache.has(key)) {
    const m = mat.clone();
    m.color.multiply(new THREE.Color(tintHex));
    tintCache.set(key, m);
  }
  return tintCache.get(key);
}

const _facingFix = { soldier: 0, michelle: 0 };

function makeHuman(kind, { tint = null, clip = 'Walk', scale = 1, timeScale = 1 } = {}) {
  const src = assets[kind];
  const base = SkeletonUtils.clone(src.scene);
  base.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (tint !== null) {
        o.material = Array.isArray(o.material)
          ? o.material.map((m) => tintedMaterial(m, tint))
          : tintedMaterial(o.material, tint);
      }
    }
  });
  base.rotation.y = _facingFix[kind];
  const root = new THREE.Group();
  root.add(base);
  root.scale.setScalar(scale);

  const mixer = new THREE.AnimationMixer(base);
  const clipSet = clips[kind];
  const c = clipSet[clip] || clipSet.Walk || clipSet.Idle;
  let action = null;
  if (c) {
    action = mixer.clipAction(c);
    action.play();
    action.time = Math.random() * c.duration;
    action.timeScale = timeScale;
  }
  let rightArm = null;
  let spine = null;
  base.traverse((o) => {
    if (o.isBone && /RightArm$/.test(o.name)) rightArm = o;
    if (o.isBone && /Spine1$/.test(o.name)) spine = o;
  });
  return { root, base, mixer, action, rightArm, spine };
}

function makeSeagull() {
  const src = assets.stork;
  const g = new THREE.Group();
  if (!src) return { root: g, mixer: null };
  const bird = SkeletonUtils.clone(src.scene);
  bird.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.material = o.material.clone();
      o.material.color = new THREE.Color(0xf2f4f7);
      o.material.roughness = 0.6;
    }
  });
  bird.scale.setScalar(0.0085);
  g.add(bird);
  const mixer = new THREE.AnimationMixer(bird);
  if (src.animations[0]) {
    const a = mixer.clipAction(src.animations[0]);
    a.play();
    a.timeScale = 1.3;
  }
  return { root: g, mixer };
}

// ---------------------------------------------------------------------------
// Props built in code
// ---------------------------------------------------------------------------
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc0c6cc, metalness: 0.95, roughness: 0.28 });
function buildTrolley() {
  const g = new THREE.Group();
  const rod = (len, pos, rot) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 6), chromeMat);
    m.position.copy(pos);
    m.rotation.set(rot.x, rot.y, rot.z);
    m.castShadow = true;
    g.add(m);
  };
  const W = 0.56, H = 0.45, D = 0.85, Y0 = 0.55;
  for (const sx of [-W / 2, W / 2]) {
    for (const sy of [Y0, Y0 + H]) rod(D, new THREE.Vector3(sx, sy, 0), new THREE.Euler(Math.PI / 2, 0, 0));
    for (let k = 0; k <= 6; k++) rod(H, new THREE.Vector3(sx, Y0 + H / 2, -D / 2 + (k * D) / 6), new THREE.Euler(0, 0, 0));
  }
  for (const sz of [-D / 2, D / 2]) {
    for (const sy of [Y0, Y0 + H]) rod(W, new THREE.Vector3(0, sy, sz), new THREE.Euler(0, 0, Math.PI / 2));
    for (let k = 0; k <= 4; k++) rod(H, new THREE.Vector3(-W / 2 + (k * W) / 4, Y0 + H / 2, sz), new THREE.Euler(0, 0, 0));
  }
  for (const sx of [-W / 2 + 0.05, W / 2 - 0.05]) {
    for (const sz of [-D / 2 + 0.05, D / 2 - 0.05]) {
      rod(0.5, new THREE.Vector3(sx, 0.3, sz), new THREE.Euler(0, 0, 0));
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), massMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.05, sz);
      g.add(wheel);
    }
  }
  rod(W + 0.1, new THREE.Vector3(0, Y0 + H + 0.12, D / 2 + 0.1), new THREE.Euler(0, 0, Math.PI / 2));
  // Bags of belongings in the basket
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6, metalness: 0.1 });
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bagMat);
  sack.scale.set(1, 0.8, 1.2);
  sack.position.set(0, Y0 + H, 0);
  sack.castShadow = true;
  g.add(sack);
  return g;
}

let bagLabelTex = null;
function buildShoppingBag() {
  if (!bagLabelTex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#a4774a';
    g.fillRect(0, 0, 256, 320);
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = `rgba(60,35,15,${Math.random() * 0.08})`;
      g.fillRect(Math.random() * 256, Math.random() * 320, 2, 2);
    }
    g.fillStyle = '#1f4fa3';
    g.font = '700 40px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('PENNEYS', 128, 170);
    bagLabelTex = new THREE.CanvasTexture(c);
    bagLabelTex.colorSpace = THREE.SRGBColorSpace;
  }
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: bagLabelTex, roughness: 0.9 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.16), mat);
  bag.position.y = 0.24;
  bag.castShadow = true;
  g.add(bag);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0x6b4a2a }));
  handle.position.y = 0.48;
  g.add(handle);
  return g;
}

let glowTex = null;
function makeGlowSprite(color, size) {
  if (!glowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  s.scale.setScalar(size);
  return s;
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------
let playerRig = null;
const playerGroup = new THREE.Group();
scene.add(playerGroup);

const punchRingMat = new THREE.MeshBasicMaterial({
  color: 0xffe27a, transparent: true, opacity: 0, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const punchRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.6, 32), punchRingMat);
punchRing.position.set(0.25, 1.35, -0.9);
playerGroup.add(punchRing);

const rushLight = new THREE.PointLight(0xff6a1a, 0, 10, 2);
rushLight.position.set(0, 1.4, 0.5);
playerGroup.add(rushLight);

// ---------------------------------------------------------------------------
// Background crowd (non-colliding pedestrians on the shopfront edges)
// ---------------------------------------------------------------------------
const crowd = [];
const CROWD_TINTS = [null, 0xb0b8c8, 0x8a8f99, 0xd8c8b8, 0x9fb0a0, 0xc0a0a0, 0x707680];
function spawnCrowd() {
  const n = LOW ? 6 : 14;
  for (let i = 0; i < n; i++) {
    const kind = i % 2 === 0 ? 'michelle' : 'soldier';
    const idle = Math.random() < 0.25;
    const h = makeHuman(kind, {
      tint: CROWD_TINTS[i % CROWD_TINTS.length],
      clip: idle ? 'Idle' : 'Walk',
      scale: 0.94 + Math.random() * 0.12
    });
    const side = Math.random() < 0.5 ? -1 : 1;
    const dir = Math.random() < 0.5 ? 1 : -1; // +1 walks towards camera
    h.root.position.set(side * (4.3 + Math.random() * 1.6), 0, 8 - Math.random() * 120);
    h.root.rotation.y = idle ? (side < 0 ? -Math.PI / 2 : Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
    scene.add(h.root);
    crowd.push({ h, dir: idle ? 0 : dir, walk: 1.2 + Math.random() * 0.4 });
  }
}

// ---------------------------------------------------------------------------
// Gameplay state (same mechanics as the 2.5D version)
// ---------------------------------------------------------------------------
const OBSTACLE_TYPES = [
  { id: 'hobo', quote: '"ANY CHANGE PAL?!"', kind: 'punchable', badgeColor: '#f59e0b' },
  { id: 'busker', quote: '"♪ WONDERWALL ♪"', kind: 'low', badgeColor: '#38bdf8' },
  { id: 'seller', quote: '"€5 FOR 3 ROLLS!"', kind: 'punchable', badgeColor: '#ec4899' },
  { id: 'kids', quote: '"PASS THE BALL!"', kind: 'low', badgeColor: '#22c55e', drifts: true },
  { id: 'seagull', quote: '"GIMME THAT ROLL!"', kind: 'high', badgeColor: '#f8fafc' },
  { id: 'lads_wall', quote: '"HOWYA LAD!"', kind: 'wall', badgeColor: '#ef4444' },
  { id: 'penneys_bags', quote: '"ONLY WENT FOR SOCKS!"', kind: 'punchable', badgeColor: '#38bdf8' },
  { id: 'puddle', quote: '"SPLASH!"', kind: 'low', badgeColor: '#0ea5e9' }
];
const PUNCH_QUIPS = ['EXCUSE ME!', "G'WAY!", 'NOT TODAY!', 'SOZ PAL!', 'MOVE IT!', 'OUTTA THE WAY!'];
const HIT_QUIPS = ['ME ROLL!!', 'WATCH IT PAL!', 'SOAKED!', 'AWRIGHT?!'];

let bestScore = Number(localStorage.getItem('hsd_best_v4') || 0);
bestEl.textContent = `${bestScore} m`;

let ready = false;
let state = 'menu';
let distance = 0;
let worldSpeed = 11;
let spawnTimer = 0.8;
let shakeTime = 0;
let hitStop = 0;
let flashRed = 0;
let combo = 1;
let comboTimer = 0;
let rushTimer = 0;
let punchesLanded = 0;
let rollsGrabbed = 0;

const player = {
  lane: 0, targetLane: 0, x: 0, y: 0, vy: 0,
  duckTimer: 0, punchTimer: 0, invulnTimer: 0, hp: 3, runPhase: 0
};

let obstacles = [];
let collectibles = [];
let popups = [];
let particles3D = [];

const particleGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
function spawn3DParticles(pos, count, colorHex) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(particleGeo, mat);
    m.position.copy(pos);
    scene.add(m);
    particles3D.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 6,
      vy: 1.5 + Math.random() * 4,
      vz: (Math.random() - 0.5) * 6,
      life: 0.6
    });
  }
}

function worldToScreen(vec3) {
  const v = vec3.clone().project(camera);
  return { x: (v.x * 0.5 + 0.5) * fxCanvas.width, y: (-v.y * 0.5 + 0.5) * fxCanvas.height, visible: v.z < 1 };
}
function addPopup(text, worldPos, color = '#fde047', big = false) {
  const sc = worldToScreen(worldPos);
  popups.push({ text, x: sc.x, y: sc.y, vy: -70, life: 0.95, maxLife: 0.95, color, big });
}
function bumpCombo() {
  combo = Math.min(8, combo + 1);
  comboTimer = 3.8;
}
function updateHUD() {
  scoreEl.textContent = `${Math.floor(distance)} m`;
  bestEl.textContent = `${bestScore} m`;
  comboEl.textContent = `x${combo}`;
  heartsEl.textContent = '❤️'.repeat(Math.max(0, player.hp)) + '🖤'.repeat(Math.max(0, 3 - player.hp));
  if (rushTimer > 0) {
    rushWrap.classList.add('active');
    rushFill.style.width = `${Math.max(0, (rushTimer / 4.5) * 100)}%`;
  } else {
    rushWrap.classList.remove('active');
  }
}

function clearEntities() {
  for (const ob of obstacles) scene.remove(ob.group);
  for (const c of collectibles) scene.remove(c.mesh);
  for (const p of particles3D) scene.remove(p.mesh);
  obstacles = [];
  collectibles = [];
  particles3D = [];
  popups = [];
}

function resetGame() {
  if (!ready) return;
  clearEntities();
  distance = 0;
  worldSpeed = 11;
  spawnTimer = 0.8;
  shakeTime = 0;
  hitStop = 0;
  flashRed = 0;
  combo = 1;
  comboTimer = 0;
  rushTimer = 0;
  punchesLanded = 0;
  rollsGrabbed = 0;
  Object.assign(player, { lane: 0, targetLane: 0, x: 0, y: 0, vy: 0, duckTimer: 0, punchTimer: 0, invulnTimer: 0, hp: 3, runPhase: 0 });
  state = 'playing';
  goStats.style.display = 'none';
  overlay.classList.add('hidden');
  updateHUD();
  Audio.sfxStart();
  Audio.startMusic();
}

function triggerGameOver() {
  state = 'gameover';
  Audio.stopMusic();
  overlayTitle.textContent = 'FLAT OUT ON HENRY ST!';
  overlaySub.textContent = 'The Dublin street chaos got the better of you. Shake it off and protect that Chicken Fillet Roll!';
  goStats.innerHTML = `
    <div class="go-pill"><strong>${Math.floor(distance)} m</strong><span>Distance</span></div>
    <div class="go-pill"><strong>${bestScore} m</strong><span>Best Run</span></div>
    <div class="go-pill"><strong>${punchesLanded}</strong><span>Shoves Landed</span></div>
    <div class="go-pill"><strong>${rollsGrabbed}</strong><span>Rolls Grabbed</span></div>`;
  goStats.style.display = 'flex';
  startBtn.textContent = 'Run Henry St Again';
  overlay.classList.remove('hidden');
}

function triggerAction(action) {
  if (state === 'menu' || state === 'gameover') {
    if (action === 'jump' || action === 'punch') resetGame();
    return;
  }
  if (state !== 'playing') return;
  if (action === 'left') {
    player.targetLane = Math.max(-1, player.targetLane - 1);
    Audio.sfxLane();
  } else if (action === 'right') {
    player.targetLane = Math.min(1, player.targetLane + 1);
    Audio.sfxLane();
  } else if (action === 'jump') {
    if (player.y <= 0.04) {
      player.vy = 8.6;
      player.duckTimer = 0;
      Audio.sfxJump();
    }
  } else if (action === 'duck') {
    player.duckTimer = 0.6;
    if (player.y > 0) player.vy = -12;
    Audio.sfxDuck();
  } else if (action === 'punch') {
    if (player.punchTimer <= 0.05) {
      player.punchTimer = 0.32;
      Audio.sfxPunchSwing();
      checkPunchHits(false);
    }
  }
}
window.HSD.triggerAction = triggerAction;

// ---------------------------------------------------------------------------
// Obstacles
// ---------------------------------------------------------------------------
function buildObstacle(typeId) {
  const g = new THREE.Group();
  const mixers = [];
  const add = (h) => {
    g.add(h.root);
    if (h.mixer) mixers.push(h.mixer);
    return h;
  };

  if (typeId === 'hobo') {
    const h = add(makeHuman('soldier', { tint: 0x8c7a66, clip: 'Walk', timeScale: 0.7 }));
    h.root.position.x = -0.25;
    const t = buildTrolley();
    t.position.set(0.25, 0, 0.75);
    g.add(t);
  } else if (typeId === 'busker') {
    add(makeHuman('michelle', { clip: 'SambaDance' }));
    if (assets.buskerGear) {
      const gear = assets.buskerGear.clone();
      gear.position.set(0, 0, 0.7);
      g.add(gear);
    }
  } else if (typeId === 'seller') {
    const h = add(makeHuman('michelle', { tint: 0xc8b0e0, clip: 'Idle' }));
    h.root.position.z = -0.7;
    if (assets.stall) g.add(assets.stall.clone());
  } else if (typeId === 'kids') {
    const k1 = add(makeHuman('michelle', { tint: 0xffb0a0, clip: 'Run', scale: 0.6, timeScale: 1.2 }));
    k1.root.position.set(-0.45, 0, 0);
    const k2 = add(makeHuman('soldier', { tint: 0xa0d0ff, clip: 'Run', scale: 0.58, timeScale: 1.25 }));
    k2.root.position.set(0.45, 0, 0.3);
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.11, 2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    ball.position.set(0, 0.11, 0.8);
    ball.castShadow = true;
    ball.name = 'ball';
    g.add(ball);
  } else if (typeId === 'seagull') {
    const s = makeSeagull();
    s.root.position.y = 1.55;
    g.add(s.root);
    if (s.mixer) mixers.push(s.mixer);
  } else if (typeId === 'penneys_bags') {
    const h = add(makeHuman('michelle', { tint: 0xd0d8e8, clip: 'Walk', timeScale: 0.8 }));
    h.root.position.z = -0.1;
    for (const sx of [-0.42, 0.42]) {
      const bag = buildShoppingBag();
      bag.position.set(sx, 0.18, 0.05);
      g.add(bag);
    }
    for (const sx of [-0.62, 0.62]) {
      const bag = buildShoppingBag();
      bag.position.set(sx, 0.0, 0.25);
      bag.rotation.y = sx * 0.6;
      g.add(bag);
    }
  } else if (typeId === 'puddle') {
    const pud = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x0a1220, roughness: 0.03, metalness: 0.0, transparent: true, opacity: LOW ? 0.7 : 0.35,
        clearcoat: 1, clearcoatRoughness: 0.02
      })
    );
    pud.rotation.x = -Math.PI / 2;
    pud.scale.set(1.15, 0.75, 1);
    pud.position.y = 0.012;
    g.add(pud);
  }
  return { group: g, mixers };
}

function spawnEntity() {
  const pool = ['hobo', 'busker', 'seller', 'kids', 'seagull', 'lads_wall', 'penneys_bags', 'puddle'];
  const pickId = pool[Math.floor(Math.random() * pool.length)];
  const type = OBSTACLE_TYPES.find((t) => t.id === pickId);

  if (pickId === 'lads_wall') {
    const wallGroup = new THREE.Group();
    wallGroup.position.set(0, 0, SPAWN_Z);
    const tints = [0x5a6068, 0x3c4048, 0x6e747c];
    const lads = [];
    const mixers = [];
    for (let i = 0; i < 3; i++) {
      const h = makeHuman('soldier', { tint: tints[i], clip: 'Walk', timeScale: 0.9 });
      h.root.position.set((i - 1) * LANE_W, 0, (Math.random() - 0.5) * 0.4);
      wallGroup.add(h.root);
      mixers.push(h.mixer);
      lads.push({ lane: i - 1, mesh: h.root, knocked: false, vx: 0, vy: 0, vz: 0 });
    }
    scene.add(wallGroup);
    obstacles.push({ type, group: wallGroup, lads, mixers, z: SPAWN_Z, hit: false, cleared: false });
    return;
  }

  const laneIdx = [-1, 0, 1][Math.floor(Math.random() * 3)];
  const { group, mixers } = buildObstacle(pickId);
  group.position.set(laneIdx * LANE_W, 0, SPAWN_Z);
  scene.add(group);
  const driftDir = type.drifts ? (laneIdx === -1 ? 1 : laneIdx === 1 ? -1 : (Math.random() < 0.5 ? -1 : 1)) : 0;
  obstacles.push({
    type, group, mixers, lane: laneIdx, driftDir, z: SPAWN_Z,
    knocked: false, vx: 0, vy: 0, vz: 0, hit: false, soundPlayed: false
  });

  if (Math.random() < 0.46) {
    const otherLanes = [-1, 0, 1].filter((l) => l !== laneIdx);
    const cLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
    const kind = Math.random() < 0.18 ? 'spicebag' : 'roll';
    const src = kind === 'spicebag' ? assets.spiceBag : assets.chickenRoll;
    const holder = new THREE.Group();
    if (src) {
      const m = src.clone();
      m.scale.setScalar(kind === 'spicebag' ? 0.9 : 0.8);
      holder.add(m);
    }
    holder.add(makeGlowSprite(kind === 'spicebag' ? 0xff7a1a : 0x7dffa8, 1.4));
    holder.position.set(cLane * LANE_W, 1.0, SPAWN_Z);
    scene.add(holder);
    collectibles.push({ mesh: holder, lane: cLane, z: SPAWN_Z, kind, collected: false });
  }
}

function knock(target, side) {
  target.vx = side * (5 + Math.random() * 2);
  target.vy = 6.5;
  target.vz = -7;
}

function checkPunchHits(fromRush) {
  for (const ob of obstacles) {
    if (ob.type.id === 'lads_wall') {
      if (ob.z > -4.5 && ob.z < 1.2) {
        for (const lad of ob.lads) {
          if (!lad.knocked && Math.abs(lad.lane - player.lane) < 0.58) {
            lad.knocked = true;
            knock(lad, lad.lane >= 0 ? 1 : -1);
            ob.cleared = true;
            onPunchLanded(20, fromRush, 0xffe27a);
          }
        }
      }
      continue;
    }
    if (ob.knocked) continue;
    if (Math.abs(ob.lane - player.lane) < 0.6 && ob.z > -4.5 && ob.z < 1.2) {
      if (fromRush || ob.type.kind === 'punchable' || ob.type.id === 'seagull') {
        ob.knocked = true;
        knock(ob, ob.lane >= 0 ? 1 : -1);
        if (ob.type.id === 'seagull') Audio.sfxSeagull();
        onPunchLanded(15, fromRush, ob.type.id === 'seagull' ? 0xffffff : 0xffe27a);
      }
    }
  }
}

function onPunchLanded(base, fromRush, color) {
  punchesLanded++;
  bumpCombo();
  const pts = base * combo;
  distance += pts;
  shakeTime = 0.18;
  if (!fromRush) hitStop = 0.05;
  const wp = new THREE.Vector3(player.x, 1.4, -1.1);
  spawn3DParticles(wp, 14, color);
  addPopup(`${PUNCH_QUIPS[Math.floor(Math.random() * PUNCH_QUIPS.length)]} +${pts}m`, wp, '#ffb347', true);
  Audio.sfxPunchHit();
}

function damagePlayer() {
  if (player.invulnTimer > 0 || rushTimer > 0 || DEBUG_PUNCH) return;
  player.hp -= 1;
  player.invulnTimer = 1.2;
  combo = 1;
  shakeTime = 0.3;
  flashRed = 0.7;
  addPopup(HIT_QUIPS[Math.floor(Math.random() * HIT_QUIPS.length)], new THREE.Vector3(player.x, 2.1, 0), '#ff6b6b', true);
  Audio.sfxHit();
  updateHUD();
  if (player.hp <= 0) triggerGameOver();
}

// ---------------------------------------------------------------------------
// Update loop
// ---------------------------------------------------------------------------
function updateCrowd(dt, dz) {
  for (const c of crowd) {
    c.h.root.position.z += dz + c.dir * c.walk * dt;
    if (c.h.root.position.z > 12) c.h.root.position.z -= 135 + Math.random() * 20;
    if (c.h.root.position.z < -140) c.h.root.position.z += 140;
    c.h.mixer.update(dt);
  }
}

function update(dt) {
  const time = performance.now() * 0.001;
  gradePass.uniforms.time.value = time;

  // Rain streams towards the camera as you run through it
  const runDz = state === 'playing' ? worldSpeed * (rushTimer > 0 ? 1.45 : 1) * dt : 0;
  const rp = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_COUNT; i++) {
    const o = i * 6;
    rp[o + 1] -= 14 * dt;
    rp[o + 4] -= 14 * dt;
    rp[o + 2] += runDz;
    rp[o + 5] += runDz;
    if (rp[o + 1] < 0 || rp[o + 2] > 6) {
      const nx = player.x + (Math.random() - 0.5) * 16;
      const ny = 7 + Math.random() * 4;
      const nz = rp[o + 2] > 6 ? rp[o + 2] - 60 : rp[o + 2];
      rp.set([nx, ny, nz, nx - 0.03, ny - 0.42, nz + 0.12], o);
    }
  }
  rainGeo.attributes.position.needsUpdate = true;

  if (!ready) return;

  if (state !== 'playing') {
    // Slow cinematic dolly on the title screen
    const dz = 2.2 * dt;
    for (const t of roadTextures) t.offset.y += dz / 2.8;
    for (const seg of streetSegments) {
      seg.position.z += dz;
      if (seg.position.z > SEG_LEN + 12) seg.position.z -= SEG_COUNT * SEG_LEN;
    }
    updateCrowd(dt, dz);
    if (playerRig) {
      playerRig.mixer.update(dt);
      playerRig.action.timeScale = 0.55;
    }
    camera.position.set(Math.sin(time * 0.25) * 1.6, 1.9 + Math.sin(time * 0.4) * 0.15, 4.6);
    camera.lookAt(0, 1.6, -20);
    updateLightPools();
    return;
  }

  if (hitStop > 0) {
    hitStop -= dt;
    return;
  }

  const rushMult = rushTimer > 0 ? 1.45 : 1.0;
  worldSpeed = Math.min(22, worldSpeed + dt * 0.12);
  const activeSpeed = worldSpeed * rushMult;
  const dz = activeSpeed * dt;
  distance += dz;

  if (Math.floor(distance) > bestScore) {
    bestScore = Math.floor(distance);
    localStorage.setItem('hsd_best_v4', String(bestScore));
  }

  for (const t of roadTextures) t.offset.y += dz / 2.8;
  for (const seg of streetSegments) {
    seg.position.z += dz;
    if (seg.position.z > SEG_LEN + 12) seg.position.z -= SEG_COUNT * SEG_LEN;
  }
  updateCrowd(dt, dz);
  updateLightPools();

  // Player motion
  player.lane += (player.targetLane - player.lane) * Math.min(1, dt * 12);
  player.x = player.lane * LANE_W;
  if (player.y > 0 || player.vy !== 0) {
    player.y += player.vy * dt;
    player.vy -= 24 * dt;
    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
    }
  }
  if (DEBUG_PUNCH) player.punchTimer = 0.2;
  player.duckTimer = Math.max(0, player.duckTimer - dt);
  player.punchTimer = Math.max(0, player.punchTimer - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  shakeTime = Math.max(0, shakeTime - dt);
  flashRed = Math.max(0, flashRed - dt * 2.2);
  rushTimer = Math.max(0, rushTimer - dt);
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  // Animate rig
  if (playerRig) {
    playerRig.action.timeScale = 0.75 + activeSpeed / 18;
    playerRig.mixer.update(dt);
    const ducking = player.duckTimer > 0;
    const punching = player.punchTimer > 0;
    const lean = (player.lane - player.targetLane) * 0.35;
    playerGroup.position.set(player.x, player.y + (ducking ? -0.25 : 0), 0);
    playerGroup.rotation.set(ducking ? -0.75 : 0, 0, lean);
    playerRig.root.position.z = punching ? -Math.sin((player.punchTimer / 0.32) * Math.PI) * 0.35 : 0;
    if (punching && playerRig.rightArm) {
      // Throw the right arm forward over the run cycle
      playerRig.rightArm.rotateX(-1.25);
      playerRig.rightArm.rotateZ(0.35);
    }
    playerGroup.visible = !(player.invulnTimer > 0 && Math.floor(performance.now() / 80) % 2 === 0);
  }
  punchRingMat.opacity = player.punchTimer > 0 ? Math.min(0.9, player.punchTimer * 3) : 0;
  punchRing.scale.setScalar(1 + (0.32 - player.punchTimer) * 3);
  rushLight.intensity = rushTimer > 0 ? 45 + Math.sin(time * 30) * 12 : 0;
  gradePass.uniforms.rush.value += ((rushTimer > 0 ? 1 : 0) - gradePass.uniforms.rush.value) * Math.min(1, dt * 5);
  gradePass.uniforms.damage.value = flashRed;

  // Chase camera
  const targetFov = rushTimer > 0 ? 66 : 55 + (worldSpeed - 11) * 0.3;
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
  camera.updateProjectionMatrix();
  const bob = player.y > 0.1 ? 0 : Math.abs(Math.sin(time * (8 + activeSpeed * 0.4))) * 0.045;
  const sx = shakeTime > 0 ? (Math.random() - 0.5) * shakeTime * 0.9 : 0;
  const sy = shakeTime > 0 ? (Math.random() - 0.5) * shakeTime * 0.9 : 0;
  camera.position.set(player.x * 0.6 + sx, 2.15 + player.y * 0.45 + bob + sy, 4.4);
  camera.lookAt(player.x * 0.3, 1.35 + player.y * 0.25, -18);

  // Shadow frustum follows the player
  skyLight.position.set(player.x + 6, 18, 2);
  skyLight.target.position.set(player.x, 0, -8);

  // Spawning
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEntity();
    spawnTimer = Math.max(0.62, 1.45 - (worldSpeed - 11) * 0.05) + Math.random() * 0.35;
  }
  if (rushTimer > 0) checkPunchHits(true);

  // Obstacles
  for (const ob of obstacles) {
    for (const m of ob.mixers) m.update(dt);

    if (ob.type.id === 'lads_wall') {
      ob.z += dz * 0.86 + dt * 1.2;
      ob.group.position.z = ob.z;
      for (const lad of ob.lads) {
        if (!lad.knocked) continue;
        lad.mesh.position.x += lad.vx * dt;
        lad.mesh.position.y += lad.vy * dt;
        lad.mesh.position.z += lad.vz * dt;
        lad.vy -= 20 * dt;
        lad.mesh.rotation.x -= 7 * dt;
        lad.mesh.rotation.z += 5 * dt * Math.sign(lad.vx);
      }
      if (player.punchTimer > 0.08 && ob.z > -4.5 && ob.z < 1.0) checkPunchHits(false);
      if (!ob.hit && ob.z > -0.9 && ob.z < 0.8) {
        const blocking = ob.lads.find((l) => !l.knocked && Math.abs(l.lane - player.lane) < 0.45);
        if (blocking && player.y < 1.2) {
          ob.hit = true;
          damagePlayer();
        }
      }
      continue;
    }

    if (ob.knocked) {
      ob.group.position.x += ob.vx * dt;
      ob.group.position.y += ob.vy * dt;
      ob.group.position.z += ob.vz * dt + dz;
      ob.vy -= 20 * dt;
      ob.group.rotation.x -= 7 * dt;
      ob.group.rotation.z += 5 * dt * Math.sign(ob.vx);
      continue;
    }

    const walkIn = ob.type.id === 'seagull' ? 6 : ob.type.id === 'kids' ? 2.5 : ob.type.id === 'puddle' || ob.type.id === 'seller' || ob.type.id === 'busker' ? 0 : 1.1;
    ob.z += dz + walkIn * dt;
    ob.group.position.z = ob.z;

    if (ob.type.id === 'seagull') {
      ob.group.position.y = Math.sin(time * 5 + ob.z) * 0.12;
      ob.group.rotation.z = Math.sin(time * 3) * 0.18;
    }
    if (ob.type.id === 'kids') {
      const ball = ob.group.getObjectByName('ball');
      if (ball) ball.rotation.x += dt * 12;
    }
    if (ob.type.drifts && ob.z > -45 && ob.z < -10) {
      ob.lane = Math.max(-1, Math.min(1, ob.lane + ob.driftDir * dt * 0.6));
      ob.group.position.x = ob.lane * LANE_W;
      ob.group.rotation.y = -ob.driftDir * 0.5;
    }
    if (!ob.soundPlayed && ob.z > -28) {
      ob.soundPlayed = true;
      if (ob.type.id === 'seagull') Audio.sfxSeagull();
      else if (ob.type.id === 'busker') Audio.sfxGuitar();
    }
    if (player.punchTimer > 0.08 && Math.abs(ob.lane - player.lane) < 0.54 && ob.z > -4.5 && ob.z < 1.0) {
      if (ob.type.kind === 'punchable' || ob.type.id === 'seagull') {
        checkPunchHits(false);
        continue;
      }
    }
    if (!ob.hit && ob.z > -0.9 && ob.z < 0.8 && Math.abs(ob.lane - player.lane) < 0.45) {
      const avoidedHigh = ob.type.kind === 'high' && player.duckTimer > 0;
      const avoidedLow = ob.type.kind === 'low' && player.y > 0.7;
      if (!avoidedHigh && !avoidedLow) {
        ob.hit = true;
        if (ob.type.id === 'puddle') spawn3DParticles(new THREE.Vector3(player.x, 0.3, 0), 18, 0x9fd4ff);
        damagePlayer();
      }
    }
  }
  obstacles = obstacles.filter((o) => {
    if (o.z > 10 || o.group.position.y < -6) {
      scene.remove(o.group);
      return false;
    }
    return true;
  });

  // Collectibles
  for (const c of collectibles) {
    c.z += dz;
    c.mesh.position.z = c.z;
    c.mesh.rotation.y += dt * 2.5;
    c.mesh.position.y = 1.05 + Math.sin(time * 4 + c.z) * 0.12;
    if (!c.collected && c.z > -1.0 && c.z < 1.0 && Math.abs(c.lane - player.lane) < 0.5) {
      c.collected = true;
      scene.remove(c.mesh);
      bumpCombo();
      const wp = new THREE.Vector3(player.x, 1.9, 0);
      if (c.kind === 'spicebag') {
        rushTimer = 4.5;
        distance += 40 * combo;
        spawn3DParticles(wp, 18, 0xff7a1a);
        addPopup('SPICE BAG RUSH!!', wp, '#ffd34d', true);
        Audio.sfxSpiceBag();
      } else {
        rollsGrabbed++;
        const pts = 25 * combo;
        distance += pts;
        spawn3DParticles(wp, 10, 0x7dffa8);
        addPopup(`CHICKEN FILLET ROLL +${pts}m`, wp, '#7dffa8', false);
        Audio.sfxPickup();
      }
    }
  }
  collectibles = collectibles.filter((c) => {
    if (c.collected) return false;
    if (c.z > 10) {
      scene.remove(c.mesh);
      return false;
    }
    return true;
  });

  particles3D = particles3D.filter((p) => {
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.vy -= 14 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      return false;
    }
    return true;
  });

  for (const p of popups) {
    p.y += p.vy * dt;
    p.life -= dt;
  }
  popups = popups.filter((p) => p.life > 0);
  updateHUD();
}

// ---------------------------------------------------------------------------
// 2D overlay: speech bubbles + popups
// ---------------------------------------------------------------------------
function drawFXOverlay() {
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  if (state === 'playing') {
    for (const ob of obstacles) {
      if (ob.knocked || ob.cleared || ob.z < -40 || ob.z > -4) continue;
      const wp = ob.type.id === 'lads_wall'
        ? new THREE.Vector3(0, 2.3, ob.z)
        : new THREE.Vector3(ob.lane * LANE_W, ob.type.id === 'seagull' ? 2.4 : ob.type.id === 'puddle' ? 0.9 : 2.2, ob.z);
      const sc = worldToScreen(wp);
      if (!sc.visible) continue;
      const hint = ob.type.id === 'lads_wall' ? 'PUNCH / JUMP'
        : ob.type.kind === 'high' ? 'DUCK / PUNCH'
        : ob.type.kind === 'low' ? 'JUMP'
        : 'PUNCH';
      const fade = Math.min(1, (ob.z + 40) / 8);
      fxCtx.save();
      fxCtx.globalAlpha = fade;
      fxCtx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      const label = ob.type.quote;
      const w1 = fxCtx.measureText(label).width;
      fxCtx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      const w2 = fxCtx.measureText(hint).width;
      const w = Math.max(w1, w2) + 20;
      fxCtx.fillStyle = 'rgba(5, 8, 14, 0.72)';
      fxCtx.beginPath();
      fxCtx.roundRect(sc.x - w / 2, sc.y - 20, w, 38, 6);
      fxCtx.fill();
      fxCtx.fillStyle = ob.type.badgeColor;
      fxCtx.fillRect(sc.x - w / 2, sc.y - 20, 3, 38);
      fxCtx.fillStyle = '#ffffff';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      fxCtx.fillText(label, sc.x, sc.y - 6);
      fxCtx.fillStyle = '#ffd34d';
      fxCtx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      fxCtx.fillText(hint, sc.x, sc.y + 9);
      fxCtx.restore();
    }
  }
  for (const p of popups) {
    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.maxLife) * 1.4));
    fxCtx.font = `800 ${p.big ? 26 : 20}px "Segoe UI", system-ui, sans-serif`;
    fxCtx.textAlign = 'center';
    fxCtx.lineWidth = 5;
    fxCtx.strokeStyle = 'rgba(0,0,0,0.85)';
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.fillStyle = p.color;
    fxCtx.fillText(p.text, p.x, p.y);
    fxCtx.restore();
  }
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyP' || e.code === 'Escape') {
    togglePause();
    return;
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') triggerAction('left');
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') triggerAction('right');
  else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') triggerAction('jump');
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') triggerAction('duck');
  else if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'Enter') triggerAction('punch');
});

let touchStartX = 0;
let touchStartY = 0;
container.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });
container.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.hypot(dx, dy) < 24) triggerAction('punch');
  else if (Math.abs(dx) > Math.abs(dy)) triggerAction(dx > 0 ? 'right' : 'left');
  else triggerAction(dy < 0 ? 'jump' : 'duck');
}, { passive: true });

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    Audio.stopMusic();
    overlayTitle.textContent = 'PAUSED';
    overlaySub.textContent = 'Catch your breath outside Arnotts. Press P or Resume when ready.';
    goStats.style.display = 'none';
    startBtn.textContent = 'Resume Run';
    overlay.classList.remove('hidden');
  } else if (state === 'paused') {
    state = 'playing';
    overlay.classList.add('hidden');
    Audio.startMusic();
  }
}

startBtn.addEventListener('click', () => {
  if (state === 'paused') togglePause();
  else resetGame();
});
muteBtn.addEventListener('click', () => {
  muteBtn.textContent = Audio.toggleMute() ? '🔇' : '🔊';
});
pauseBtn.addEventListener('click', togglePause);

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
startBtn.disabled = true;
startBtn.textContent = 'Loading Henry Street…';
manager.onProgress = (_url, loaded, total) => {
  if (!ready) startBtn.textContent = `Loading Henry Street… ${Math.round((loaded / total) * 100)}%`;
};

async function boot() {
  const facadeKeys = Object.keys(FACADES);
  const [hdr, diff, nor, rough, soldier, michelle, stork, lamp, spire, buskerGear, stall, chickenRoll, spiceBag, ...facadeTexs] =
    await Promise.all([
      loadHDR('assets/hdri/evening_street_2k.hdr'),
      loadTex('assets/textures/paving/diff.jpg'),
      loadTex('assets/textures/paving/nor.jpg', false),
      loadTex('assets/textures/paving/rough.jpg', false),
      loadGLTF('assets/characters/Soldier.glb'),
      loadGLTF('assets/characters/Michelle.glb'),
      loadGLTF('assets/characters/Stork.glb'),
      loadGLTF('assets/models/dublin_lamp.glb'),
      loadGLTF('assets/models/spire.glb'),
      loadGLTF('assets/models/busker_gear.glb'),
      loadGLTF('assets/models/market_stall.glb'),
      loadGLTF('assets/models/chicken_roll.glb'),
      loadGLTF('assets/models/spice_bag.glb'),
      ...facadeKeys.map((k) => loadTex(FACADES[k].file))
    ]);

  if (hdr) {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = hdr;
    scene.environmentIntensity = 0.8;
    scene.background = hdr;
    scene.backgroundBlurriness = 0.45;
    scene.backgroundIntensity = 0.5;
  }

  facadeKeys.forEach((k, i) => {
    const t = facadeTexs[i];
    if (!t) return;
    const em = makeEmissiveMask(t.image);
    assets.facades[k] = {
      map: t,
      mapFlip: mirroredTex(t),
      em,
      emFlip: mirroredTex(em),
      aspectInv: t.image.height / t.image.width
    };
  });

  const prep = (gltf) => {
    if (!gltf) return null;
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return gltf.scene;
  };
  assets.lamp = prep(lamp);
  assets.spire = prep(spire);
  assets.buskerGear = prep(buskerGear);
  assets.stall = prep(stall);
  assets.chickenRoll = prep(chickenRoll);
  assets.spiceBag = prep(spiceBag);
  assets.soldier = soldier;
  assets.michelle = michelle;
  assets.stork = stork;

  const byName = (list) => Object.fromEntries((list || []).map((c) => [c.name, c]));
  const soldierClips = byName(soldier?.animations);
  clips.soldier = soldierClips;
  const inPlace = {
    Walk: soldierClips.Walk && stripRootMotion(soldierClips.Walk),
    Run: soldierClips.Run && stripRootMotion(soldierClips.Run),
    Idle: soldierClips.Idle && stripRootMotion(soldierClips.Idle)
  };
  clips.michelle = { ...inPlace, ...byName(michelle?.animations) };

  buildRoad(diff, nor, rough);
  buildStreetWorld();
  if (soldier && michelle) spawnCrowd();

  if (soldier) {
    playerRig = makeHuman('soldier', { tint: 0xd6ecdc, clip: 'Run' });
    playerRig.base.rotation.y = Math.PI; // face down the street, away from camera
    playerGroup.add(playerRig.root);
  }

  ready = true;
  startBtn.disabled = false;
  startBtn.textContent = 'Hit Henry Street';
  if (params.has('autostart')) resetGame();
}
boot();

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  composer.render();
  drawFXOverlay();
}
requestAnimationFrame(animate);

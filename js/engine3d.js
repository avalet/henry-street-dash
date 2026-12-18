// Henry Street Dash — GTA-Style Cinematic 3D Engine (Three.js + Blender GLB Assets)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Audio = window.HSD.Audio;

// DOM refs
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

// --- THREE.JS CINEMATIC SETUP ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1b1e2e, 0.0095);

const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 260);
camera.position.set(0, 3.2, 6.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
container.appendChild(renderer.domElement);

// Post-processing: Unreal Bloom for GTA-style wet neon & sunset glow
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.48, 0.45, 0.82);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

function resize() {
  const rect = container.getBoundingClientRect();
  const w = Math.max(320, Math.floor(rect.width));
  const h = Math.max(180, Math.floor(rect.height));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  fxCanvas.width = w;
  fxCanvas.height = h;
}
window.addEventListener('resize', resize);
resize();

// --- TEXTURES & GOLDEN-HOUR SKY ENVIRONMENT ---
const texLoader = new THREE.TextureLoader();

texLoader.load('assets/textures/golden_sky.jpg', (skyTex) => {
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.environment = skyTex;
  scene.environmentIntensity = 0.85;
});

const cobbleTex = texLoader.load('assets/textures/wet_cobble.jpg');
cobbleTex.wrapS = THREE.RepeatWrapping;
cobbleTex.wrapT = THREE.RepeatWrapping;
cobbleTex.repeat.set(4, 38);
cobbleTex.colorSpace = THREE.SRGBColorSpace;

// --- CINEMATIC GOLDEN-HOUR LIGHTING ---
const hemiLight = new THREE.HemisphereLight(0xffb870, 0x1e293b, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffb35c, 2.8);
sunLight.position.set(18, 26, -32);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 110;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 35;
sunLight.shadow.camera.bottom = -35;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Subtle cyan-blue fill from Penneys side & warm amber bounce from Arnotts side
const leftWarmFill = new THREE.PointLight(0xffa94d, 18, 28);
leftWarmFill.position.set(-7, 4.5, -4);
scene.add(leftWarmFill);

const rightNeonFill = new THREE.PointLight(0x38bdf8, 16, 28);
rightNeonFill.position.set(7, 4.5, -8);
scene.add(rightNeonFill);

// --- WET GRANITE HENRY STREET ROAD ---
const LANE_X = [-2.55, 0, 2.55];
const roadGeo = new THREE.PlaneGeometry(13.5, 190);
const roadMat = new THREE.MeshStandardMaterial({
  map: cobbleTex,
  bumpMap: cobbleTex,
  bumpScale: 0.08,
  roughnessMap: cobbleTex,
  roughness: 0.24,
  metalness: 0.28
});
const roadMesh = new THREE.Mesh(roadGeo, roadMat);
roadMesh.rotation.x = -Math.PI / 2;
roadMesh.position.set(0, 0, -78);
roadMesh.receiveShadow = true;
scene.add(roadMesh);

// Sidewalk curbs
const curbMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.15 });
for (const side of [-1, 1]) {
  const curb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 190), curbMat);
  curb.position.set(side * 7.6, 0.12, -78);
  curb.receiveShadow = true;
  scene.add(curb);
}

// --- CRISP GLOWING SIGN TEXTURES FOR ARNOTTS / PENNEYS / DUBLIN SHOPS ---
function makeSignMesh(text, bgHex, fgHex, width = 7.4, height = 0.82) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bgHex;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fgHex;
  g.lineWidth = 4;
  g.strokeRect(4, 4, c.width - 8, c.height - 8);
  g.fillStyle = fgHex;
  g.font = '900 38px "Segoe UI", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.25
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}

// --- BLENDER GLB ASSET LOADER ---
const gltfLoader = new GLTFLoader();
const models = {};

function loadGLB(key, path) {
  return new Promise((resolve) => {
    gltfLoader.load(
      path,
      (gltf) => {
        gltf.scene.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        models[key] = gltf.scene;
        resolve(gltf.scene);
      },
      undefined,
      () => resolve(null)
    );
  });
}

// --- SCROLLING HENRY STREET ARCHITECTURE & LAMPS ---
const streetSegments = [];
const SEG_COUNT = 12;
const SEG_LEN = 12.5;
const LEFT_SIGNS = [
  { name: 'ARNOTTS', bg: '#14532d', fg: '#fde68a' },
  { name: 'ILAC CENTRE', bg: '#1e3a8a', fg: '#ffffff' },
  { name: 'DUNNES', bg: '#111827', fg: '#f8fafc' },
  { name: 'BUTLERS CHOC', bg: '#451a03', fg: '#fcd34d' }
];
const RIGHT_SIGNS = [
  { name: 'PENNEYS', bg: '#0284c7', fg: '#ffffff' },
  { name: 'JERVIS', bg: '#1f2937', fg: '#fbbf24' },
  { name: 'CARROLLS', bg: '#052e16', fg: '#fde047' },
  { name: 'DELI & ROLLS', bg: '#991b1b', fg: '#fef08a' }
];

function buildStreetWorld() {
  // The Spire of Dublin towering at the end of Henry Street!
  if (models.spire) {
    const spire = models.spire.clone();
    spire.position.set(0, 0, -142);
    spire.scale.setScalar(1.15);
    scene.add(spire);
  }

  for (let i = 0; i < SEG_COUNT; i++) {
    const segGroup = new THREE.Group();
    segGroup.position.z = 12 - i * SEG_LEN;

    // Left side (Arnotts neoclassical block)
    if (models.arnotts) {
      const bL = models.arnotts.clone();
      bL.position.set(-9.4, 0, 0);
      bL.rotation.y = -Math.PI / 2;
      bL.scale.set(1.22, 1.05, 1.0);
      segGroup.add(bL);

      const sInfo = LEFT_SIGNS[i % LEFT_SIGNS.length];
      const signL = makeSignMesh(sInfo.name, sInfo.bg, sInfo.fg);
      signL.position.set(-5.92, 4.05, 0);
      signL.rotation.y = Math.PI / 2;
      segGroup.add(signL);
    }

    // Right side (Penneys / Georgian brick block)
    if (models.penneys) {
      const bR = models.penneys.clone();
      bR.position.set(9.4, 0, 0);
      bR.rotation.y = Math.PI / 2;
      bR.scale.set(1.22, 1.05, 1.0);
      segGroup.add(bR);

      const sInfo = RIGHT_SIGNS[i % RIGHT_SIGNS.length];
      const signR = makeSignMesh(sInfo.name, sInfo.bg, sInfo.fg);
      signR.position.set(5.92, 3.9, 0);
      signR.rotation.y = -Math.PI / 2;
      segGroup.add(signR);
    }

    // Cast-iron Dublin streetlamps every second segment
    if (models.lamp && i % 2 === 0) {
      const lampL = models.lamp.clone();
      lampL.position.set(-5.7, 0.2, 0);
      segGroup.add(lampL);

      const lampR = models.lamp.clone();
      lampR.position.set(5.7, 0.2, 0);
      segGroup.add(lampR);
    }

    scene.add(segGroup);
    streetSegments.push(segGroup);
  }
}

// --- 3D RAIN STREAKS ---
const RAIN_COUNT = 260;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (Math.random() - 0.5) * 24;
  const ry = Math.random() * 14;
  const rz = 6 - Math.random() * 75;
  rainPositions[i * 6] = rx;
  rainPositions[i * 6 + 1] = ry;
  rainPositions[i * 6 + 2] = rz;
  rainPositions[i * 6 + 3] = rx - 0.08;
  rainPositions[i * 6 + 4] = ry - 0.55;
  rainPositions[i * 6 + 5] = rz;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.32 });
const rainLines = new THREE.LineSegments(rainGeo, rainMat);
scene.add(rainLines);

// --- ARTICULATED 3D HUMANOID BUILDER ---
function buildHumanoid({ jacketColor, pantsColor, hatColor, skinColor = 0xf5cba7, scale = 1.0, hasBackpack = false, hasRoll = false }) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const matJacket = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.45, metalness: 0.05 });
  const matPants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.72 });
  const matSkin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const matShoe = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const matHat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.65 });

  // Legs (pivoted at hip y=0.88)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.88, 0);
  const lLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 6, 12), matPants);
  lLegMesh.position.y = -0.38;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.36), matShoe);
  lShoe.position.set(0, -0.78, -0.05);
  leftLeg.add(lShoe);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.88, 0);
  const rLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 6, 12), matPants);
  rLegMesh.position.y = -0.38;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.36), matShoe);
  rShoe.position.set(0, -0.78, -0.05);
  rightLeg.add(rShoe);
  root.add(rightLeg);

  // Upper body group (for ducking & leaning)
  const upper = new THREE.Group();
  upper.position.y = 0.88;
  root.add(upper);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.42, 8, 16), matJacket);
  torso.position.y = 0.42;
  torso.scale.set(1.12, 1, 0.82);
  torso.castShadow = true;
  upper.add(torso);

  if (hasBackpack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.24), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }));
    pack.position.set(0, 0.44, 0.25);
    pack.castShadow = true;
    upper.add(pack);
  }

  // Head + Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 16), matSkin);
  head.position.y = 0.96;
  head.castShadow = true;
  upper.add(head);

  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.225, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), matHat);
  hat.position.y = 0.99;
  upper.add(hat);

  // Arms (pivoted at shoulder)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 0.68, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.46, 6, 10), matJacket);
  lArmMesh.position.y = -0.26;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);
  if (hasRoll) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
    roll.rotation.z = Math.PI / 2;
    roll.position.set(-0.08, -0.52, -0.16);
    leftArm.add(roll);
  }
  upper.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 0.68, 0);
  const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.46, 6, 10), matJacket);
  rArmMesh.position.y = -0.26;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);
  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), matSkin);
  fist.position.y = -0.55;
  rightArm.add(fist);
  upper.add(rightArm);

  return { root, upper, leftLeg, rightLeg, leftArm, rightArm };
}

// --- PLAYER 3D RIG + PUNCH RING + SPICE BAG AURA ---
const playerRig = buildHumanoid({
  jacketColor: 0x059669,
  pantsColor: 0x1e3a8a,
  hatColor: 0xf59e0b,
  hasBackpack: true,
  hasRoll: true
});
scene.add(playerRig.root);

// Glowing 3D punch shockwave ring
const punchRingMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
const punchRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.92, 24), punchRingMat);
punchRing.position.set(0, 1.25, -0.95);
playerRig.root.add(punchRing);

// Spice Bag Rush fiery point light on player
const rushLight = new THREE.PointLight(0xff6b00, 0, 14);
rushLight.position.set(0, 1.5, 0);
playerRig.root.add(rushLight);

// --- GAMEPLAY STATE (EXACT SAME MECHANICS AS 2.5D) ---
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

let bestScore = Number(localStorage.getItem('hsd_best_v3') || 0);
bestEl.textContent = `${bestScore} m`;

let state = 'menu';
let distance = 0;
let worldSpeed = 24; // meters per second!
let spawnTimer = 0.7;
let shakeTime = 0;
let hitStop = 0;
let flashRed = 0;
let combo = 1;
let comboTimer = 0;
let rushTimer = 0;
let punchesLanded = 0;
let rollsGrabbed = 0;

const player = {
  lane: 0,
  targetLane: 0,
  x: 0,
  y: 0,
  vy: 0,
  duckTimer: 0,
  punchTimer: 0,
  invulnTimer: 0,
  hp: 3,
  runPhase: 0
};

let obstacles = [];
let collectibles = [];
let popups = [];
let particles3D = [];

function spawn3DParticles(pos, count, colorHex) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    scene.add(m);
    particles3D.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 9,
      vy: 2 + Math.random() * 6,
      vz: (Math.random() - 0.5) * 9,
      life: 0.65
    });
  }
}

function worldToScreen(vec3) {
  const v = vec3.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * fxCanvas.width,
    y: (-v.y * 0.5 + 0.5) * fxCanvas.height,
    visible: v.z < 1
  };
}

function addPopup(text, worldPos, color = '#fde047', big = false) {
  const sc = worldToScreen(worldPos);
  popups.push({ text, x: sc.x, y: sc.y, vy: -75, life: 0.95, maxLife: 0.95, color, big });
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
  clearEntities();
  distance = 0;
  worldSpeed = 24;
  spawnTimer = 0.65;
  shakeTime = 0;
  hitStop = 0;
  flashRed = 0;
  combo = 1;
  comboTimer = 0;
  rushTimer = 0;
  punchesLanded = 0;
  rollsGrabbed = 0;

  player.lane = 0;
  player.targetLane = 0;
  player.x = 0;
  player.y = 0;
  player.vy = 0;
  player.duckTimer = 0;
  player.punchTimer = 0;
  player.invulnTimer = 0;
  player.hp = 3;
  player.runPhase = 0;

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
    <div class="go-pill"><strong>${rollsGrabbed}</strong><span>Rolls Grabbed</span></div>
  `;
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
      player.vy = 10.6;
      player.duckTimer = 0;
      Audio.sfxJump();
    }
  } else if (action === 'duck') {
    player.duckTimer = 0.56;
    if (player.y > 0) player.vy = -14;
    Audio.sfxDuck();
  } else if (action === 'punch') {
    if (player.punchTimer <= 0.05) {
      player.punchTimer = 0.3;
      Audio.sfxPunchSwing();
      checkPunchHits(false);
    }
  }
}
window.HSD.triggerAction = triggerAction;

function buildObstacleMesh(typeId) {
  const g = new THREE.Group();

  if (typeId === 'hobo') {
    const hum = buildHumanoid({ jacketColor: 0x78350f, pantsColor: 0x3f2e21, hatColor: 0x475569 });
    hum.root.rotation.y = Math.PI;
    g.add(hum.root);
    // Metallic shopping trolley
    const trolley = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.72, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.3, wireframe: true })
    );
    trolley.position.set(0.72, 0.55, 0.1);
    g.add(trolley);
  } else if (typeId === 'busker') {
    const hum = buildHumanoid({ jacketColor: 0x2563eb, pantsColor: 0x0f172a, hatColor: 0x1e293b });
    hum.root.rotation.y = Math.PI;
    g.add(hum.root);
    if (models.buskerGear) {
      const gear = models.buskerGear.clone();
      gear.position.set(0, 0, 0.45);
      g.add(gear);
    }
  } else if (typeId === 'seller') {
    const hum = buildHumanoid({ jacketColor: 0x7c3aed, pantsColor: 0x1e293b, hatColor: 0x991b1b });
    hum.root.rotation.y = Math.PI;
    hum.root.position.z = -0.55;
    g.add(hum.root);
    if (models.stall) {
      const st = models.stall.clone();
      g.add(st);
    }
  } else if (typeId === 'kids') {
    const k1 = buildHumanoid({ jacketColor: 0xef4444, pantsColor: 0xf97316, hatColor: 0xfacc15, scale: 0.65 });
    k1.root.position.set(-0.48, 0, 0);
    k1.root.rotation.y = Math.PI;
    g.add(k1.root);
    const k2 = buildHumanoid({ jacketColor: 0x22c55e, pantsColor: 0x0284c7, hatColor: 0xec4899, scale: 0.62 });
    k2.root.position.set(0.48, 0, 0.15);
    k2.root.rotation.y = Math.PI;
    g.add(k2.root);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
    ball.position.set(0, 0.22, 0.55);
    ball.castShadow = true;
    g.add(ball);
  } else if (typeId === 'seagull') {
    if (models.seagull) {
      const sg = models.seagull.clone();
      sg.rotation.y = Math.PI;
      sg.scale.setScalar(1.05);
      sg.position.y = 1.65;
      g.add(sg);
    }
  } else if (typeId === 'penneys_bags') {
    const hum = buildHumanoid({ jacketColor: 0x0284c7, pantsColor: 0x1e293b, hatColor: 0x0369a1 });
    hum.root.rotation.y = Math.PI;
    g.add(hum.root);
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
    for (const sx of [-0.72, 0.72]) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.36), bagMat);
      bag.position.set(sx, 0.65, 0.15);
      bag.castShadow = true;
      g.add(bag);
    }
  } else if (typeId === 'puddle') {
    const pud = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.04, metalness: 0.85, transparent: true, opacity: 0.82 })
    );
    pud.rotation.x = -Math.PI / 2;
    pud.position.y = 0.03;
    g.add(pud);
  }
  return g;
}

function spawnEntity() {
  const pool = ['hobo', 'busker', 'seller', 'kids', 'seagull', 'lads_wall', 'penneys_bags', 'puddle'];
  const pickId = pool[Math.floor(Math.random() * pool.length)];
  const type = OBSTACLE_TYPES.find((t) => t.id === pickId);

  if (pickId === 'lads_wall') {
    const wallGroup = new THREE.Group();
    wallGroup.position.set(0, 0, -92);
    const jacketCols = [0x334155, 0x0f172a, 0x475569];
    const lads = [];
    for (let i = 0; i < 3; i++) {
      const laneIdx = i - 1;
      const ladHum = buildHumanoid({ jacketColor: jacketCols[i], pantsColor: 0x111827, hatColor: 0x0f172a });
      ladHum.root.position.set(LANE_X[i], 0, 0);
      ladHum.root.rotation.y = Math.PI;
      wallGroup.add(ladHum.root);
      lads.push({ lane: laneIdx, mesh: ladHum.root, knocked: false, vx: 0, vy: 0, vz: 0 });
    }
    scene.add(wallGroup);
    obstacles.push({ type, group: wallGroup, lads, z: -92, hit: false, cleared: false });
  } else {
    const laneIdx = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const g = buildObstacleMesh(pickId);
    g.position.set(LANE_X[laneIdx + 1], 0, -92);
    scene.add(g);

    const driftDir = type.drifts ? (laneIdx === -1 ? 1 : laneIdx === 1 ? -1 : (Math.random() < 0.5 ? -1 : 1)) : 0;
    obstacles.push({
      type,
      group: g,
      lane: laneIdx,
      driftDir,
      z: -92,
      knocked: false,
      vx: 0,
      vy: 0,
      vz: 0,
      hit: false,
      soundPlayed: false
    });

    // Spawn Chicken Fillet Roll or Spice Bag in another lane
    if (Math.random() < 0.46) {
      const otherLanes = [-1, 0, 1].filter((l) => l !== laneIdx);
      const cLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
      const kind = Math.random() < 0.18 ? 'spicebag' : 'roll';
      const srcModel = kind === 'spicebag' ? models.spiceBag : models.chickenRoll;
      const cMesh = srcModel
        ? srcModel.clone()
        : new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
      cMesh.scale.setScalar(1.35);
      cMesh.position.set(LANE_X[cLane + 1], 1.1, -92);
      scene.add(cMesh);
      collectibles.push({ mesh: cMesh, lane: cLane, z: -92, kind, collected: false });
    }
  }
}

function checkPunchHits(fromRush) {
  for (const ob of obstacles) {
    if (ob.type.id === 'lads_wall') {
      if (ob.z > -4.8 && ob.z < 1.2) {
        for (const lad of ob.lads) {
          if (!lad.knocked && Math.abs(lad.lane - player.lane) < 0.58) {
            lad.knocked = true;
            lad.vx = (lad.lane >= 0 ? 1 : -1) * 9;
            lad.vy = 8.5;
            lad.vz = -12;
            ob.cleared = true;
            punchesLanded++;
            bumpCombo();
            const pts = 20 * combo;
            distance += pts;
            shakeTime = 0.18;
            if (!fromRush) hitStop = 0.04;
            const wp = new THREE.Vector3(player.x, 1.5, -1.2);
            spawn3DParticles(wp, 14, 0xfde047);
            addPopup(`💥 ${PUNCH_QUIPS[Math.floor(Math.random() * PUNCH_QUIPS.length)]} +${pts}m`, wp, '#fb923c', true);
            Audio.sfxPunchHit();
          }
        }
      }
      continue;
    }

    if (ob.knocked) continue;
    if (Math.abs(ob.lane - player.lane) < 0.6 && ob.z > -4.8 && ob.z < 1.2) {
      if (fromRush || ob.type.kind === 'punchable' || ob.type.id === 'seagull') {
        ob.knocked = true;
        ob.vx = (ob.lane >= 0 ? 1 : -1) * 10;
        ob.vy = 9.5;
        ob.vz = -14;
        punchesLanded++;
        bumpCombo();
        const pts = 15 * combo;
        distance += pts;
        shakeTime = 0.16;
        if (!fromRush) hitStop = 0.038;
        const wp = new THREE.Vector3(player.x, 1.5, -1.2);
        spawn3DParticles(wp, 16, ob.type.id === 'seagull' ? 0xffffff : 0xfde047);
        if (ob.type.id === 'seagull') Audio.sfxSeagull();
        Audio.sfxPunchHit();
        addPopup(`💥 ${PUNCH_QUIPS[Math.floor(Math.random() * PUNCH_QUIPS.length)]} +${pts}m`, wp, '#fb923c', true);
      }
    }
  }
}

function damagePlayer() {
  if (player.invulnTimer > 0 || rushTimer > 0) return;
  player.hp -= 1;
  player.invulnTimer = 1.2;
  combo = 1;
  shakeTime = 0.3;
  flashRed = 0.65;
  addPopup(HIT_QUIPS[Math.floor(Math.random() * HIT_QUIPS.length)], new THREE.Vector3(player.x, 2.0, 0), '#f87171', true);
  Audio.sfxHit();
  updateHUD();
  if (player.hp <= 0) triggerGameOver();
}

function update(dt) {
  // Always animate rain
  const rPos = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_COUNT; i++) {
    rPos[i * 6 + 1] -= 22 * dt;
    rPos[i * 6 + 4] -= 22 * dt;
    if (rPos[i * 6 + 1] < 0) {
      const ny = 12 + Math.random() * 4;
      rPos[i * 6 + 1] = ny;
      rPos[i * 6 + 4] = ny - 0.55;
    }
  }
  rainGeo.attributes.position.needsUpdate = true;

  if (state !== 'playing') {
    // Gentle cinematic idle camera pan on title screen
    const t = performance.now() * 0.0005;
    camera.position.set(Math.sin(t) * 1.4, 3.1, 6.4);
    camera.lookAt(0, 2.2, -32);
    return;
  }

  if (hitStop > 0) {
    hitStop -= dt;
    return;
  }

  const rushMult = rushTimer > 0 ? 1.48 : 1.0;
  worldSpeed = Math.min(48, worldSpeed + dt * 0.36);
  const activeSpeed = worldSpeed * rushMult;

  distance += activeSpeed * dt * 0.52;
  player.runPhase += dt * (11 + activeSpeed * 0.25);

  if (Math.floor(distance) > bestScore) {
    bestScore = Math.floor(distance);
    localStorage.setItem('hsd_best_v3', String(bestScore));
  }

  // Scroll wet cobblestone texture & 3D Henry Street blocks seamlessly
  cobbleTex.offset.y += activeSpeed * dt * 0.19;
  for (const seg of streetSegments) {
    seg.position.z += activeSpeed * dt;
    if (seg.position.z > 20) {
      seg.position.z -= SEG_COUNT * SEG_LEN;
    }
  }

  // Smooth lane movement
  player.lane += (player.targetLane - player.lane) * Math.min(1, dt * 14);
  player.x = player.lane * 2.55;

  // Jump physics
  if (player.y > 0 || player.vy !== 0) {
    player.y += player.vy * dt;
    player.vy -= 29 * dt;
    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
    }
  }

  if (player.duckTimer > 0) player.duckTimer = Math.max(0, player.duckTimer - dt);
  if (player.punchTimer > 0) player.punchTimer = Math.max(0, player.punchTimer - dt);
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
  if (flashRed > 0) flashRed = Math.max(0, flashRed - dt * 2.4);
  if (rushTimer > 0) rushTimer = Math.max(0, rushTimer - dt);

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  // Animate 3D player rig
  playerRig.root.position.set(player.x, player.y, 0);
  playerRig.root.rotation.z = (player.lane - player.targetLane) * 0.22;
  playerRig.root.visible = !(player.invulnTimer > 0 && Math.floor(performance.now() / 75) % 2 === 0);

  const swing = player.y > 0.1 ? 0.5 : Math.sin(player.runPhase) * 0.78;
  playerRig.leftLeg.rotation.x = swing;
  playerRig.rightLeg.rotation.x = -swing;
  playerRig.leftArm.rotation.x = -swing * 0.6;
  playerRig.upper.scale.y = player.duckTimer > 0 ? 0.56 : 1.0;
  playerRig.upper.position.y = player.duckTimer > 0 ? 0.52 : 0.88;

  if (player.punchTimer > 0) {
    playerRig.rightArm.rotation.x = -Math.PI * 0.55;
    punchRingMat.opacity = Math.min(1, player.punchTimer * 3.5);
    const s = 1 + (0.3 - player.punchTimer) * 2.5;
    punchRing.scale.setScalar(s);
  } else {
    playerRig.rightArm.rotation.x = swing * 0.6;
    punchRingMat.opacity = 0;
  }

  // Spice Bag Rush fiery light & dynamic GTA FOV
  rushLight.intensity = rushTimer > 0 ? 18 + Math.sin(performance.now() * 0.03) * 6 : 0;
  const targetFov = rushTimer > 0 ? 70 : 58 + (worldSpeed - 24) * 0.25;
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
  camera.updateProjectionMatrix();

  // Cinematic low GTA over-the-shoulder chase camera
  const bob = player.y > 0.1 ? 0 : Math.abs(Math.sin(player.runPhase)) * 0.08;
  const sx = shakeTime > 0 ? (Math.random() - 0.5) * shakeTime * 1.4 : 0;
  const sy = shakeTime > 0 ? (Math.random() - 0.5) * shakeTime * 1.4 : 0;
  camera.position.set(player.x * 0.62 + sx, 3.05 + player.y * 0.35 + bob + sy, 5.8);
  camera.lookAt(player.x * 0.35, 1.75 + player.y * 0.2, -26);

  // Spawn obstacles
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEntity();
    spawnTimer = Math.max(0.56, 1.32 - (worldSpeed - 24) * 0.028) + Math.random() * 0.32;
  }

  if (rushTimer > 0) checkPunchHits(true);

  // Update obstacles
  for (const ob of obstacles) {
    if (ob.type.id === 'lads_wall') {
      ob.z += activeSpeed * dt * 0.86;
      ob.group.position.z = ob.z;
      for (const lad of ob.lads) {
        if (lad.knocked) {
          lad.mesh.position.x += lad.vx * dt;
          lad.mesh.position.y += lad.vy * dt;
          lad.mesh.position.z += lad.vz * dt;
          lad.vy -= 22 * dt;
          lad.mesh.rotation.x += 10 * dt;
          lad.mesh.rotation.z += 8 * dt;
        }
      }
      if (player.punchTimer > 0.08 && ob.z > -4.5 && ob.z < 1.0) checkPunchHits(false);
      if (!ob.hit && ob.z > -1.0 && ob.z < 0.9) {
        const blockingLad = ob.lads.find((l) => !l.knocked && Math.abs(l.lane - player.lane) < 0.45);
        if (blockingLad && player.y < 1.45) {
          ob.hit = true;
          damagePlayer();
        }
      }
      continue;
    }

    if (ob.knocked) {
      ob.group.position.x += ob.vx * dt;
      ob.group.position.y += ob.vy * dt;
      ob.group.position.z += ob.vz * dt;
      ob.vy -= 24 * dt;
      ob.group.rotation.x += 11 * dt;
      ob.group.rotation.z += 9 * dt;
      continue;
    }

    const spdMult = ob.type.id === 'seagull' ? 1.25 : ob.type.id === 'kids' ? 1.12 : 1.0;
    ob.z += activeSpeed * dt * spdMult;
    ob.group.position.z = ob.z;

    if (ob.type.id === 'seagull') {
      ob.group.position.y = Math.sin(performance.now() * 0.015 + ob.z) * 0.22;
      ob.group.rotation.z = Math.sin(performance.now() * 0.012) * 0.25;
    }

    if (ob.type.drifts && ob.z > -55 && ob.z < -12) {
      ob.lane = Math.max(-1, Math.min(1, ob.lane + ob.driftDir * dt * 0.65));
      ob.group.position.x = ob.lane * 2.55;
    }

    if (!ob.soundPlayed && ob.z > -32) {
      ob.soundPlayed = true;
      if (ob.type.id === 'seagull') Audio.sfxSeagull();
      else if (ob.type.id === 'busker') Audio.sfxGuitar();
    }

    if (player.punchTimer > 0.08 && Math.abs(ob.lane - player.lane) < 0.54 && ob.z > -4.6 && ob.z < 1.0) {
      if (ob.type.kind === 'punchable' || ob.type.id === 'seagull') {
        checkPunchHits(false);
        continue;
      }
    }

    if (!ob.hit && ob.z > -1.0 && ob.z < 0.9 && Math.abs(ob.lane - player.lane) < 0.45) {
      const avoidedHigh = ob.type.kind === 'high' && player.duckTimer > 0;
      const avoidedLow = ob.type.kind === 'low' && player.y > 0.88;
      if (!avoidedHigh && !avoidedLow) {
        ob.hit = true;
        damagePlayer();
      }
    }
  }

  // Cleanup passed obstacles
  obstacles = obstacles.filter((o) => {
    if (o.z > 10 || o.group.position.y < -8) {
      scene.remove(o.group);
      return false;
    }
    return true;
  });

  // Update collectibles
  for (const c of collectibles) {
    c.z += activeSpeed * dt;
    c.mesh.position.z = c.z;
    c.mesh.rotation.y += dt * 3.2;
    c.mesh.position.y = 1.15 + Math.sin(performance.now() * 0.007 + c.z) * 0.22;

    if (!c.collected && c.z > -1.1 && c.z < 1.1 && Math.abs(c.lane - player.lane) < 0.5) {
      c.collected = true;
      scene.remove(c.mesh);
      bumpCombo();
      const wp = new THREE.Vector3(player.x, 2.0, 0);
      if (c.kind === 'spicebag') {
        rushTimer = 4.5;
        distance += 40 * combo;
        spawn3DParticles(wp, 18, 0xff6b00);
        addPopup('🔥 SPICE BAG RUSH!!', wp, '#fde047', true);
        Audio.sfxSpiceBag();
      } else {
        rollsGrabbed++;
        const pts = 25 * combo;
        distance += pts;
        spawn3DParticles(wp, 10, 0x4ade80);
        addPopup(`🥖 ROLL! +${pts}m`, wp, '#4ade80', false);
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

  // Update 3D particles
  particles3D = particles3D.filter((p) => {
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.vy -= 18 * dt;
    p.mesh.rotation.x += 8 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      return false;
    }
    return true;
  });

  // Update 2D comic popups
  for (const p of popups) {
    p.y += p.vy * dt;
    p.life -= dt;
  }
  popups = popups.filter((p) => p.life > 0);

  updateHUD();
}

function drawFXOverlay() {
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

  // Draw crisp floating speech bubbles over approaching 3D obstacles
  if (state === 'playing') {
    for (const ob of obstacles) {
      if (ob.knocked || ob.cleared || ob.z < -48 || ob.z > -4) continue;
      const wp = ob.type.id === 'lads_wall'
        ? new THREE.Vector3(0, 2.55, ob.z)
        : new THREE.Vector3(ob.lane * 2.55, ob.type.id === 'seagull' ? 2.5 : 2.35, ob.z);
      const sc = worldToScreen(wp);
      if (!sc.visible) continue;

      const hint = ob.type.id === 'lads_wall' ? '💥 PUNCH / ↑ JUMP'
        : ob.type.kind === 'high' ? '↓ DUCK / 💥 PUNCH'
        : ob.type.kind === 'low' ? '↑ JUMP'
        : '💥 PUNCH';
      const label = `${ob.type.quote} [${hint}]`;
      fxCtx.save();
      fxCtx.font = '900 13px "Segoe UI", system-ui, sans-serif';
      const w = fxCtx.measureText(label).width + 18;
      fxCtx.fillStyle = 'rgba(7, 11, 20, 0.85)';
      fxCtx.strokeStyle = ob.type.badgeColor || '#fde047';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.roundRect(sc.x - w / 2, sc.y - 13, w, 26, 8);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.fillStyle = '#ffffff';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.fillText(label, sc.x, sc.y);
      fxCtx.restore();
    }
  }

  // Comic punch/pickup popups
  for (const p of popups) {
    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.maxLife) * 1.4));
    fxCtx.font = `900 ${p.big ? 30 : 22}px "Segoe UI", system-ui, sans-serif`;
    fxCtx.textAlign = 'center';
    fxCtx.lineWidth = 6;
    fxCtx.strokeStyle = '#070b14';
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.fillStyle = p.color;
    fxCtx.fillText(p.text, p.x, p.y);
    fxCtx.restore();
  }

  // Red damage flash
  if (flashRed > 0) {
    fxCtx.fillStyle = `rgba(239, 68, 68, ${flashRed * 0.42})`;
    fxCtx.fillRect(0, 0, fxCanvas.width, fxCanvas.height);
  }
}

// --- CONTROLS ---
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

// --- BOOT: LOAD ALL BLENDER GLB MODELS & START LOOP ---
Promise.all([
  loadGLB('arnotts', 'assets/models/arnotts_block.glb'),
  loadGLB('penneys', 'assets/models/penneys_block.glb'),
  loadGLB('lamp', 'assets/models/dublin_lamp.glb'),
  loadGLB('spire', 'assets/models/spire.glb'),
  loadGLB('seagull', 'assets/models/seagull.glb'),
  loadGLB('buskerGear', 'assets/models/busker_gear.glb'),
  loadGLB('stall', 'assets/models/market_stall.glb'),
  loadGLB('chickenRoll', 'assets/models/chicken_roll.glb'),
  loadGLB('spiceBag', 'assets/models/spice_bag.glb')
]).then(() => {
  buildStreetWorld();
});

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

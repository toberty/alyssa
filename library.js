import * as THREE from "three";
import { createBook, BOOK } from "./book.js?v=10";
import * as P from "./textures.js?v=10";

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* Terrain noise (shared with the Ascent site) */

function makeSimplex(seed) {
  const grad = [
    [1, 1], [-1, 1], [1, -1], [-1, -1],
    [1, 0], [-1, 0], [0, 1], [0, -1],
  ];
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let state = seed;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const F2 = 0.5 * (Math.sqrt(3) - 1);
  const G2 = (3 - Math.sqrt(3)) / 6;
  return (xin, yin) => {
    const sk = (xin + yin) * F2;
    const i = Math.floor(xin + sk);
    const j = Math.floor(yin + sk);
    const t = (i + j) * G2;
    const x0 = xin - (i - t);
    const y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;
    const ii = i & 255;
    const jj = j & 255;
    let n = 0;
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 > 0) {
      const g = grad[perm[ii + perm[jj]] & 7];
      t0 *= t0;
      n += t0 * t0 * (g[0] * x0 + g[1] * y0);
    }
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 > 0) {
      const g = grad[perm[ii + i1 + perm[jj + j1]] & 7];
      t1 *= t1;
      n += t1 * t1 * (g[0] * x1 + g[1] * y1);
    }
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 > 0) {
      const g = grad[perm[ii + 1 + perm[jj + 1]] & 7];
      t2 *= t2;
      n += t2 * t2 * (g[0] * x2 + g[1] * y2);
    }
    return 70 * n;
  };
}

const noise = makeSimplex(4026);
const fbm = (x, y, octaves = 5) => {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += noise(x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return (sum / norm) * 0.5 + 0.5;
};
const ridged = (x, y, octaves = 6) => {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let prev = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    let n = 1 - Math.abs(noise(x * freq, y * freq));
    n *= n;
    sum += n * amp * prev;
    norm += amp;
    prev = n;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
};
const PEAK = { x: 0, z: -180 };
const meander = (z) => 40 * Math.sin(z * 0.008);
function heightAt(x, z) {
  const d = Math.hypot(x - PEAK.x, z - PEAK.z);
  const massif = Math.exp(-(d * d) / (2 * 135 * 135));
  const r = ridged(x * 0.0055, z * 0.0055);
  const hills = fbm(x * 0.0024 + 10, z * 0.0024 - 4);
  let h = hills * 60 + r * 95 * (0.35 + 0.65 * hills);
  h += massif * 230 + massif * r * 45;
  h += smoothstep(450, 1050, d) * (r * 0.55 + hills * 0.45) * 85;
  const m = x - meander(z);
  const valleyMask = smoothstep(-90, 140, z);
  const valley = 1 - Math.exp(-(m * m) / (2 * 75 * 75));
  h *= 1 - valleyMask * (1 - (0.1 + 0.9 * valley));
  return h;
}

/* Time of day: morning on the first page, sunset by the epilogue */

const SKY = [
  { at: 0, zenith: "#3577c4", horizon: "#b9d0e0", sun: "#fff0d4", dir: [0.62, 0.48, -0.62], fog: 0.00042, lamp: 0.75 },
  { at: 0.55, zenith: "#35659f", horizon: "#ead8bd", sun: "#ffdca6", dir: [0.55, 0.3, -0.78], fog: 0.0004, lamp: 0.9 },
  { at: 1, zenith: "#252c5a", horizon: "#f4a25f", sun: "#ffa25a", dir: [0.38, 0.085, -0.92], fog: 0.00036, lamp: 1.25 },
].map((p) => ({
  ...p,
  zenith: new THREE.Color(p.zenith),
  horizon: new THREE.Color(p.horizon),
  sun: new THREE.Color(p.sun),
  dir: new THREE.Vector3(...p.dir).normalize(),
}));

const PALETTE = ["#5a1f1f", "#7a2e22", "#1f3a2e", "#24394f", "#3b2a1f", "#6b4c2a", "#8a6a3a", "#2e2a3f", "#4a2433", "#1c2c26", "#5c5a3c", "#a37b45", "#d9cfb4", "#33452f", "#6d3b2c"];

export async function createLibrary(canvas, { author, chapters, news = [], photo, reduceMotion = false, compact = false, onProgress = null } = {}) {
  const yieldFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const progress = (p) => {
    try {
      onProgress?.(p);
    } catch {
      /* ignore */
    }
  };
  progress(0.02);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !compact, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  await yieldFrame();
  progress(0.08);

  const tx = (c, { repeat = null, srgb = true } = {}) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 6000);

  const sunDir = new THREE.Vector3().copy(SKY[0].dir);
  const zenith = new THREE.Color();
  const horizon = new THREE.Color();
  const sunColor = new THREE.Color();
  const skyAmbient = new THREE.Color();

  const shadowy = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  /* Room */

  const ROOM = { x: 30, z: 25, h: 44 };
  const floorTex = tx(P.woodGrain("#6b4428", { w: 1024, h: 1024, planks: 8, seed: 12 }), { repeat: [5, 4] });
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.x * 2, 1, ROOM.z * 2),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.02 })
  );
  floor.position.y = -0.5;
  floor.receiveShadow = true;
  scene.add(floor);

  const plasterTex = tx(P.plaster("#a99878"), { repeat: [0.06, 0.06] });
  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.95 });
  const darkWood = new THREE.MeshStandardMaterial({
    map: tx(P.woodGrain("#3e2414", { seed: 7 }), { repeat: [2, 2] }),
    roughness: 0.6,
  });

  const ceiling = shadowy(new THREE.Mesh(new THREE.BoxGeometry(ROOM.x * 2 + 2, 1, ROOM.z * 2 + 2), darkWood));
  ceiling.position.y = ROOM.h + 0.5;
  scene.add(ceiling);
  for (let z = -20; z <= 20; z += 8) {
    const beam = shadowy(new THREE.Mesh(new THREE.BoxGeometry(ROOM.x * 2, 1.6, 1.2), darkWood));
    beam.position.set(0, ROOM.h - 0.8, z);
    scene.add(beam);
  }
  const sideWall = (x) => {
    const m = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1, ROOM.h, ROOM.z * 2), wallMat));
    m.position.set(x, ROOM.h / 2, 0);
    scene.add(m);
  };
  sideWall(-ROOM.x - 0.5);
  sideWall(ROOM.x + 0.5);
  const frontWall = shadowy(new THREE.Mesh(new THREE.BoxGeometry(ROOM.x * 2, ROOM.h, 1), wallMat));
  frontWall.position.set(0, ROOM.h / 2, ROOM.z + 0.5);
  scene.add(frontWall);

  // Back wall with the arched window
  const WIN = { x: 10, sill: 9, spring: 28 };
  const windowPath = (path, inset = 0) => {
    const r = WIN.x - inset;
    path.moveTo(-r, WIN.sill + inset);
    path.lineTo(r, WIN.sill + inset);
    path.lineTo(r, WIN.spring);
    path.absarc(0, WIN.spring, r, 0, Math.PI, false);
    path.lineTo(-r, WIN.sill + inset);
    return path;
  };
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-ROOM.x, 0);
  wallShape.lineTo(ROOM.x, 0);
  wallShape.lineTo(ROOM.x, ROOM.h);
  wallShape.lineTo(-ROOM.x, ROOM.h);
  wallShape.lineTo(-ROOM.x, 0);
  wallShape.holes.push(windowPath(new THREE.Path()));
  const backWall = shadowy(
    new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape, { depth: 1.4, bevelEnabled: false }), [wallMat, darkWood])
  );
  backWall.position.z = -ROOM.z - 1.4;
  scene.add(backWall);

  const frameShape = windowPath(new THREE.Shape());
  frameShape.holes.push(windowPath(new THREE.Path(), 0.55));
  const frame = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.6, bevelEnabled: false }), darkWood));
  frame.position.z = -ROOM.z - 1.0;
  scene.add(frame);
  const bar = (w, h, x, y, rot = 0) => {
    const m = shadowy(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), darkWood));
    m.position.set(x, y, -ROOM.z - 0.7);
    m.rotation.z = rot;
    scene.add(m);
  };
  bar(0.32, WIN.spring + WIN.x - WIN.sill, 0, (WIN.sill + WIN.spring + WIN.x) / 2);
  bar(WIN.x * 2, 0.32, 0, WIN.spring);
  bar(WIN.x * 2, 0.26, 0, (WIN.sill + WIN.spring) / 2);
  bar(0.26, WIN.spring - WIN.sill, -WIN.x / 2, (WIN.sill + WIN.spring) / 2);
  bar(0.26, WIN.spring - WIN.sill, WIN.x / 2, (WIN.sill + WIN.spring) / 2);
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4]) {
    bar(0.26, WIN.x, Math.cos(a) * WIN.x * 0.5, WIN.spring + Math.sin(a) * WIN.x * 0.5, a - Math.PI / 2);
  }
  const roseShape = new THREE.Shape();
  roseShape.absarc(0, 0, 3.6, 0, Math.PI, false);
  roseShape.lineTo(3.6, 0);
  const roseHole = new THREE.Path();
  roseHole.absarc(0, 0, 3.25, 0, Math.PI, false);
  roseHole.lineTo(3.25, 0);
  roseShape.holes.push(roseHole);
  const rose = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(roseShape, { depth: 0.4, bevelEnabled: false }), darkWood));
  rose.position.set(0, WIN.spring, -ROOM.z - 0.9);
  scene.add(rose);

  // Window seat
  const seat = shadowy(new THREE.Mesh(new THREE.BoxGeometry(22, 8.2, 2.4), darkWood));
  seat.position.set(0, 4.1, -ROOM.z + 1.2);
  scene.add(seat);
  const velvet = new THREE.MeshStandardMaterial({ color: "#2e4a3b", roughness: 0.9 });
  const cushion = shadowy(new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.6, 2.3), velvet));
  cushion.position.set(0, 8.5, -ROOM.z + 1.2);
  scene.add(cushion);

  /* Bookcases */

  const caseWood = new THREE.MeshStandardMaterial({
    map: tx(P.woodGrain("#4b2c17", { seed: 4, contrast: 1.2 }), { repeat: [1.5, 1.5] }),
    roughness: 0.55,
  });
  const caseBack = new THREE.MeshStandardMaterial({ color: "#24150c", roughness: 0.9 });
  const SHELF = { base: 1.2, step: 3.6, board: 0.25 };
  const bookInstances = [];
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const tmpP = new THREE.Vector3();
  const tmpE = new THREE.Euler();
  let seed = 101;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const pushBook = (group, x, y, z, sx, sy, sz, rz = 0, ry = 0) => {
    tmpP.set(x, y, z);
    tmpQ.setFromEuler(tmpE.set(0, ry, rz));
    tmpS.set(sx, sy, sz);
    tmpM.compose(tmpP, tmpQ, tmpS).premultiply(group.matrixWorld);
    const c = new THREE.Color(PALETTE[Math.floor(rand() * PALETTE.length)]);
    c.offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.08);
    bookInstances.push({ m: tmpM.clone(), c });
  };

  const fillShelf = (group, x0, x1, yTop, depth, reserved) => {
    let x = x0;
    let guard = 0;
    while (x < x1 - 0.3 && guard++ < 400) {
      const res = reserved.find(([a, b]) => x + 0.6 > a && x < b);
      if (res) {
        x = res[1];
        continue;
      }
      const roll = rand();
      if (roll < 0.08) {
        x += 0.5 + rand() * 1.1;
        continue;
      }
      if (roll < 0.11 && x1 - x > 3.2) {
        const count = 3 + Math.floor(rand() * 2);
        let y = yTop;
        for (let i = 0; i < count; i++) {
          const L = 2.0 + rand() * 0.6;
          const t = 0.24 + rand() * 0.16;
          const d = 1.5 + rand() * 0.4;
          pushBook(group, x + 1.35, y + t / 2, depth - 0.3 - d / 2, L, t, d, 0, (rand() - 0.5) * 0.12);
          y += t;
        }
        x += 2.9;
        continue;
      }
      const t = 0.28 + rand() * 0.4;
      const h = 2.0 + rand() * 1.15;
      const d = 1.5 + rand() * 0.55;
      if (x + t > x1) break;
      const lean = rand() < 0.04 ? 0.12 : (rand() - 0.5) * 0.02;
      pushBook(group, x + t / 2 + Math.abs(lean) * h * 0.5, yTop + h / 2, depth - 0.25 - d / 2 - rand() * 0.12, t, h, d, lean);
      x += t + (Math.abs(lean) > 0.05 ? h * 0.15 : 0.04);
    }
  };

  const buildCase = ({ origin, rotY = 0, length, height, depth = 4, reserved = {} }) => {
    const g = new THREE.Group();
    g.position.copy(origin);
    g.rotation.y = rotY;
    scene.add(g);
    g.updateMatrixWorld(true);
    const box = (w, h, d, x, y, z, mat = caseWood) => {
      const m = shadowy(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    box(length, height, 0.2, length / 2, height / 2, 0.1, caseBack);
    box(0.5, height, depth, 0.25, height / 2, depth / 2);
    box(0.5, height, depth, length - 0.25, height / 2, depth / 2);
    box(length, SHELF.base, depth, length / 2, SHELF.base / 2, depth / 2);
    box(length + 0.8, 0.9, depth + 0.6, length / 2, height + 0.45, depth / 2 + 0.1);
    box(length + 0.3, 0.5, depth + 0.25, length / 2, height - 0.1, depth / 2 + 0.05);
    const bays = Math.max(1, Math.round(length / 8.5));
    const bayW = length / bays;
    for (let i = 1; i < bays; i++) box(0.4, height - SHELF.base, depth - 0.1, i * bayW, SHELF.base + (height - SHELF.base) / 2, depth / 2);
    for (let k = 0; SHELF.base + k * SHELF.step + SHELF.step <= height + 0.01; k++) {
      const y = SHELF.base + k * SHELF.step;
      box(length - 0.5, SHELF.board, depth - 0.15, length / 2, y, depth / 2 + 0.02);
      for (let b = 0; b < bays; b++) {
        const x0 = b * bayW + (b === 0 ? 0.55 : 0.25);
        const x1 = (b + 1) * bayW - (b === bays - 1 ? 0.55 : 0.25);
        fillShelf(g, x0, x1, y + SHELF.board / 2, depth, reserved[k] || []);
      }
      if (SHELF.base + (k + 1) * SHELF.step + SHELF.step > height + 0.01) {
        box(length - 0.5, SHELF.board, depth - 0.15, length / 2, y + SHELF.step, depth / 2 + 0.02);
      }
    }
    return g;
  };

  const CASE_H = 37.4;
  const FEATURE = { shelf: 3, x0: 1.6, gap: 0.52, count: 1 + chapters.length };
  progress(0.12);
  await yieldFrame();
  buildCase({ origin: V(-29.5, 0, -ROOM.z), length: 17, height: CASE_H });
  await yieldFrame();
  const featureCase = buildCase({
    origin: V(12.5, 0, -ROOM.z),
    length: 17,
    height: CASE_H,
    reserved: { [FEATURE.shelf]: [[FEATURE.x0 - 0.1, FEATURE.x0 + FEATURE.count * FEATURE.gap + 0.1]] },
  });
  progress(0.16);
  await yieldFrame();
  // Side walls: shorter runs so shelf packing stays snappy
  buildCase({ origin: V(-ROOM.x, 0, 8), rotY: Math.PI / 2, length: 22, height: CASE_H });
  await yieldFrame();
  buildCase({ origin: V(ROOM.x, 0, -8), rotY: -Math.PI / 2, length: 22, height: CASE_H });
  progress(0.19);
  await yieldFrame();

  const bandTex = tx(P.spineBands());
  const plain = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const spineMat = new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.7, metalness: 0.05 });
  const shelfBooks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), [plain, plain, plain, plain, spineMat, plain], bookInstances.length);
  bookInstances.forEach(({ m, c }, i) => {
    shelfBooks.setMatrixAt(i, m);
    shelfBooks.setColorAt(i, c);
  });
  shadowy(shelfBooks);
  scene.add(shelfBooks);

  const brass = new THREE.MeshStandardMaterial({ color: "#c9a14e", metalness: 0.85, roughness: 0.3 });
  const featureShelfTop = SHELF.base + FEATURE.shelf * SHELF.step + SHELF.board / 2;
  {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(FEATURE.count * FEATURE.gap, 0.2, 0.05), brass);
    plate.position.set(FEATURE.x0 + (FEATURE.count * FEATURE.gap) / 2, featureShelfTop - SHELF.board / 2, 4.0);
    featureCase.add(plate);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, FEATURE.count * FEATURE.gap + 0.6, 16), brass);
    lampArm.rotation.z = Math.PI / 2;
    lampArm.position.set(FEATURE.x0 + (FEATURE.count * FEATURE.gap) / 2, featureShelfTop + SHELF.step - 0.45, 3.85);
    featureCase.add(lampArm);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(FEATURE.count * FEATURE.gap + 0.4, 0.05, 0.1),
      new THREE.MeshBasicMaterial({ color: "#ffe2a8" })
    );
    glow.position.copy(lampArm.position).add(V(0, -0.12, 0));
    featureCase.add(glow);
  }

  // Rolling ladder
  {
    const g = new THREE.Group();
    const rail = (x) => {
      const m = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.3, 32, 0.4), darkWood));
      m.position.set(x, 16, 0);
      g.add(m);
    };
    rail(-1.3);
    rail(1.3);
    for (let y = 1.5; y < 31; y += 2.2) {
      const r = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), brass));
      r.rotation.z = Math.PI / 2;
      r.position.set(0, y, 0);
      g.add(r);
    }
    g.position.set(-19, 0, -16.6);
    g.rotation.x = -0.16;
    scene.add(g);
  }

  /* Desk & props */

  const DESK_Y = 7.5;
  const DESK_Z = -18.9;
  const deskWood = new THREE.MeshStandardMaterial({
    map: tx(P.woodGrain("#5a2617", { seed: 21, contrast: 1.3 }), { repeat: [2, 1] }),
    roughness: 0.38,
    metalness: 0.03,
  });
  {
    const top = shadowy(new THREE.Mesh(new THREE.BoxGeometry(13, 0.45, 5.2), deskWood));
    top.position.set(0, DESK_Y - 0.225, DESK_Z);
    scene.add(top);
    const leather = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.02, 3.8), new THREE.MeshStandardMaterial({ color: "#1f3a2c", roughness: 0.75 }));
    leather.position.set(0, DESK_Y + 0.01, DESK_Z + 0.2);
    leather.receiveShadow = true;
    scene.add(leather);
    for (const [x, z] of [[-6, 2.2], [6, 2.2], [-6, -2.2], [6, -2.2]]) {
      const leg = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.6, DESK_Y - 0.45, 0.6), deskWood));
      leg.position.set(x, (DESK_Y - 0.45) / 2, DESK_Z + z);
      scene.add(leg);
    }
    const apron = shadowy(new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.4, 4.6), deskWood));
    apron.position.set(0, DESK_Y - 1.15, DESK_Z);
    scene.add(apron);
    for (const x of [-3.6, 3.6]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), brass);
      knob.position.set(x, DESK_Y - 1.15, DESK_Z + 2.35);
      scene.add(knob);
    }

    const lamp = new THREE.Group();
    const base = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.3, 32), brass));
    base.position.y = 0.15;
    const stem = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.3, 12), brass));
    stem.position.y = 1.4;
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 2.6, 32, 1, true, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#1d5a3a", emissive: "#0d3a22", emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.2, side: THREE.DoubleSide })
    );
    shade.rotation.z = Math.PI / 2;
    shade.position.y = 2.55;
    shade.castShadow = true;
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.1, 12), new THREE.MeshBasicMaterial({ color: "#fff1c9" }));
    bulb.rotation.z = Math.PI / 2;
    bulb.position.y = 2.4;
    lamp.add(base, stem, shade, bulb);
    lamp.position.set(-5.4, DESK_Y, DESK_Z - 1.5);
    lamp.rotation.y = 0.35;
    lamp.scale.setScalar(0.78);
    scene.add(lamp);

    [
      ["#6e2626", 2.6, 0.38, 1.9, 0.1],
      ["#24394f", 2.4, 0.32, 1.7, -0.08],
      ["#8a6a3a", 2.2, 0.3, 1.6, 0.2],
    ].reduce((y, [col, l, t, d, r]) => {
      const b = shadowy(new THREE.Mesh(new THREE.BoxGeometry(l, t, d), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })));
      b.position.set(4.8, y + t / 2, DESK_Z - 1.0);
      b.rotation.y = r;
      scene.add(b);
      return y + t;
    }, DESK_Y);

    const ink = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.5, 16), new THREE.MeshStandardMaterial({ color: "#14202a", roughness: 0.1, metalness: 0.3 })));
    ink.position.set(3.9, DESK_Y + 0.25, DESK_Z + 1.3);
    scene.add(ink);
    const quill = new THREE.Mesh(new THREE.ConeGeometry(0.12, 2.4, 8), new THREE.MeshStandardMaterial({ color: "#efe6d6", roughness: 0.9 }));
    quill.position.set(4.15, DESK_Y + 1.2, DESK_Z + 1.2);
    quill.rotation.z = -0.45;
    scene.add(quill);
  }

  {
    const globe = new THREE.Group();
    const sphere = shadowy(new THREE.Mesh(new THREE.SphereGeometry(1.5, 48, 32), new THREE.MeshStandardMaterial({ map: tx(P.globeMap()), roughness: 0.5 })));
    sphere.rotation.z = 0.41;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.06, 8, 64), brass);
    ring.rotation.z = 0.41;
    const pole = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 3.4, 12), darkWood));
    pole.position.y = -2.6;
    const foot = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 24), darkWood));
    foot.position.y = -4.3;
    globe.add(sphere, ring, pole, foot);
    globe.position.set(9.6, 4.45, -17);
    scene.add(globe);
    globe.userData.spin = sphere;
    scene.userData.globe = sphere;
  }

  const rug = new THREE.Mesh(new THREE.PlaneGeometry(26, 17), new THREE.MeshStandardMaterial({ map: tx(P.rug()), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.03, -12);
  rug.receiveShadow = true;
  scene.add(rug);

  // Chandelier
  const chandelier = new THREE.Group();
  {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 10, 6), brass);
    chain.position.y = 5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 8, 48), brass);
    ring.rotation.x = Math.PI / 2;
    chandelier.add(chain, ring);
    const flameMat = new THREE.MeshBasicMaterial({ color: "#ffe0a0" });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 8), new THREE.MeshStandardMaterial({ color: "#f2ead8" }));
      candle.position.set(Math.cos(a) * 2.6, 0.45, Math.sin(a) * 2.6);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), flameMat);
      flame.scale.y = 1.7;
      flame.position.set(Math.cos(a) * 2.6, 0.95, Math.sin(a) * 2.6);
      chandelier.add(candle, flame);
    }
    chandelier.position.set(0, 33, 4);
    scene.add(chandelier);
  }

  /* Outside: mountains, forest, clouds, sky */

  const outside = new THREE.Group();
  outside.position.set(0, -72, -900);
  scene.add(outside);

  progress(0.2);
  await yieldFrame();
  const SIZE = 2600;
  const SEG = compact ? 100 : 140;
  const terrainGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  terrainGeo.rotateX(-Math.PI / 2);
  const tpos = terrainGeo.attributes.position;
  const half = SIZE / 2;
  const densify = (v) => Math.sign(v) * Math.pow(Math.abs(v) / half, 1.7) * half;
  let SY = 0;
  for (let i = 0; i < tpos.count; i++) {
    const x = densify(tpos.getX(i));
    const z = densify(tpos.getZ(i));
    const y = heightAt(x, z);
    tpos.setXYZ(i, x, y, z);
    if (y > SY && Math.hypot(x - PEAK.x, z - PEAK.z) < 160) SY = y;
  }
  terrainGeo.computeVertexNormals();

  const terrainUniforms = {
    uSunDir: { value: sunDir },
    uSunColor: { value: sunColor },
    uSkyColor: { value: skyAmbient },
    uFogColor: { value: horizon },
    uFogDensity: { value: 0.0006 },
    uSummitH: { value: SY },
  };
  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.ShaderMaterial({
      uniforms: terrainUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying float vDepth;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          vLocal = position;
          vNormal = normalize(mat3(modelMatrix) * normal);
          vec4 mv = viewMatrix * w;
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uSummitH;
        varying vec3 vWorld;
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying float vDepth;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
        void main() {
          vec3 n = normalize(vNormal);
          float hn = vLocal.y / uSummitH;
          float slope = 1.0 - n.y;
          float grain = hash(floor(vLocal.xz * 0.7)) * 0.05;
          vec3 forest = lin(vec3(0.12, 0.24, 0.16));
          vec3 meadow = lin(vec3(0.34, 0.40, 0.24));
          vec3 rock = lin(vec3(0.42, 0.40, 0.38));
          vec3 rockDark = lin(vec3(0.22, 0.21, 0.21));
          vec3 snow = lin(vec3(0.96, 0.97, 1.0));
          vec3 col = mix(forest, meadow, smoothstep(0.1, 0.3, hn));
          col = mix(col, rock, smoothstep(0.28, 0.5, hn + slope * 0.55));
          col = mix(col, rockDark, smoothstep(0.5, 0.85, slope));
          float snowLine = 0.5 + sin(vLocal.x * 0.031) * 0.035 + cos(vLocal.z * 0.027) * 0.035;
          float snowAmt = smoothstep(snowLine, snowLine + 0.07, hn) * (1.0 - smoothstep(0.32, 0.62, slope));
          col = mix(col, snow, snowAmt);
          col *= 1.0 + grain - 0.025;
          float diff = max(dot(n, uSunDir), 0.0);
          float wrap = max(dot(n, uSunDir) * 0.5 + 0.5, 0.0);
          vec3 light = uSunColor * (diff * 2.0 + wrap * 0.3) + uSkyColor * (0.55 + 0.35 * n.y);
          vec3 c = col * light;
          float f = 1.0 - exp(-pow(uFogDensity * vDepth, 2.0));
          c = mix(c, uFogColor, clamp(f, 0.0, 1.0));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  outside.add(terrain);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE, SIZE),
    new THREE.MeshPhongMaterial({ color: 0x1c3b3b, specular: 0x9fc7c0, shininess: 90, transparent: true, opacity: 0.92 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 4.5;
  outside.add(water);

  await yieldFrame();
  const treeCount = compact ? 900 : 2200;
  const treeGeo = new THREE.ConeGeometry(1.6, 7, 5);
  treeGeo.translate(0, 3.5, 0);
  const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), treeCount);
  {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const c = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    let placed = 0;
    let ts = 11;
    const r = () => ((ts = (ts * 16807) % 2147483647) / 2147483647);
    for (let tries = 0; tries < treeCount * 12 && placed < treeCount; tries++) {
      const x = (r() - 0.5) * 1700;
      const z = (r() - 0.5) * 1500 + 300;
      const y = heightAt(x, z);
      if (y < 7 || y / SY > 0.36) continue;
      const slope = Math.abs(heightAt(x + 3, z) - y) + Math.abs(heightAt(x, z + 3) - y);
      if (slope > 4.2 || fbm(x * 0.01, z * 0.01, 3) < 0.42) continue;
      const k = 1.2 + r() * 1.4;
      s.set(k, k * (0.85 + r() * 0.5), k);
      q.setFromAxisAngle(up, r() * Math.PI);
      p.set(x, y - 0.6, z);
      m.compose(p, q, s);
      trees.setMatrixAt(placed, m);
      c.setRGB(0.07 + r() * 0.05, 0.17 + r() * 0.08, 0.12 + r() * 0.04, THREE.SRGBColorSpace);
      trees.setColorAt(placed, c);
      placed++;
    }
    trees.count = placed;
  }
  outside.add(trees);

  const skyUniforms = { uZenith: { value: zenith }, uHorizon: { value: horizon }, uSunDir: { value: sunDir }, uSunColor: { value: sunColor } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(4000, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 col = mix(uHorizon, uZenith, pow(smoothstep(-0.04, 0.6, d.y), 0.6));
          float s = max(dot(d, uSunDir), 0.0);
          col += uSunColor * (pow(s, 900.0) * 6.0 + pow(s, 60.0) * 0.5 + pow(s, 6.0) * 0.22);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  sky.renderOrder = -1;
  scene.add(sky);

  // Clouds
  const cloudAtlas = (() => {
    const size = 512;
    const cell = size / 2;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    let cs = 7;
    const r = () => ((cs = (cs * 16807) % 2147483647) / 2147483647);
    for (let v = 0; v < 4; v++) {
      const ox = (v % 2) * cell;
      const oy = Math.floor(v / 2) * cell;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, cell, cell);
      ctx.clip();
      for (let i = 0; i < 16 + v * 3; i++) {
        const a = r() * Math.PI * 2;
        const dist = Math.pow(r(), 0.8) * cell * 0.24;
        const px = ox + cell / 2 + Math.cos(a) * dist * 1.35;
        const py = oy + cell / 2 + Math.sin(a) * dist * 0.75;
        const pr = cell * (0.08 + r() * 0.14);
        const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
        g.addColorStop(0, "rgba(255,255,255,0.85)");
        g.addColorStop(0.6, "rgba(255,255,255,0.5)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    return new THREE.CanvasTexture(c);
  })();
  await yieldFrame();
  const cloudCount = compact ? 50 : 90;
  const quad = new THREE.PlaneGeometry(1, 1);
  const cloudGeo = new THREE.InstancedBufferGeometry();
  cloudGeo.index = quad.index;
  cloudGeo.setAttribute("position", quad.attributes.position);
  cloudGeo.setAttribute("uv", quad.attributes.uv);
  {
    const offsets = new Float32Array(cloudCount * 3);
    const scales = new Float32Array(cloudCount);
    const rots = new Float32Array(cloudCount);
    const variants = new Float32Array(cloudCount);
    const speeds = new Float32Array(cloudCount);
    let cs = 23;
    const r = () => ((cs = (cs * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < cloudCount; i++) {
      const x = (r() - 0.5) * 2600;
      const z = -900 + r() * 1300;
      offsets.set([x, SY * (0.62 + r() * 0.45), z], i * 3);
      scales[i] = 90 + r() * 170;
      rots[i] = r() * Math.PI * 2;
      variants[i] = Math.floor(r() * 4);
      speeds[i] = 1.5 + r() * 3;
    }
    cloudGeo.instanceCount = cloudCount;
    cloudGeo.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offsets, 3));
    cloudGeo.setAttribute("aScale", new THREE.InstancedBufferAttribute(scales, 1));
    cloudGeo.setAttribute("aRot", new THREE.InstancedBufferAttribute(rots, 1));
    cloudGeo.setAttribute("aVariant", new THREE.InstancedBufferAttribute(variants, 1));
    cloudGeo.setAttribute("aSpeed", new THREE.InstancedBufferAttribute(speeds, 1));
  }
  const cloudUniforms = {
    uMap: { value: cloudAtlas },
    uTime: { value: 0 },
    uLit: { value: new THREE.Color() },
    uShade: { value: new THREE.Color() },
    uFogColor: { value: horizon },
    uFogDensity: { value: 0.0006 },
    uSpan: { value: 2600 },
  };
  const clouds = new THREE.Mesh(
    cloudGeo,
    new THREE.ShaderMaterial({
      uniforms: cloudUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec3 aOffset;
        attribute float aScale;
        attribute float aRot;
        attribute float aVariant;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uSpan;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying float vFog;
        varying float vShadeY;
        void main() {
          vec3 c = aOffset;
          c.x = mod(c.x + uTime * aSpeed + uSpan * 0.5, uSpan) - uSpan * 0.5;
          vec4 mv = modelViewMatrix * vec4(c, 1.0);
          float cs = cos(aRot);
          float sn = sin(aRot);
          mv.xy += mat2(cs, -sn, sn, cs) * position.xy * aScale * vec2(1.6, 1.0);
          gl_Position = projectionMatrix * mv;
          vFog = 1.0 - exp(-pow(uFogDensity * -mv.z * 0.8, 2.0));
          vShadeY = position.y + 0.5;
          vUv = vec2(mod(aVariant, 2.0), floor(aVariant / 2.0)) * 0.5 + uv * 0.5;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uLit;
        uniform vec3 uShade;
        uniform vec3 uFogColor;
        varying vec2 vUv;
        varying float vFog;
        varying float vShadeY;
        void main() {
          float a = texture2D(uMap, vUv).a;
          vec3 col = mix(uShade, uLit, smoothstep(0.15, 0.85, vShadeY));
          col = mix(col, uFogColor, vFog * 0.85);
          gl_FragColor = vec4(col, a * 0.75);
          if (gl_FragColor.a < 0.004) discard;
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  clouds.frustumCulled = false;
  clouds.renderOrder = 2;
  outside.add(clouds);

  /* Lights */

  const hemi = new THREE.HemisphereLight(0xcfd8e0, 0x3a2414, 0.55);
  const ambient = new THREE.AmbientLight(0xffe2c0, 0.22);
  const sun = new THREE.DirectionalLight(0xffeccc, 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 180 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.target.position.set(0, 4, -4);
  scene.add(hemi, ambient, sun, sun.target);

  const fill = new THREE.DirectionalLight(0xffd7a8, 0.45);
  fill.position.set(6, 22, 30);
  scene.add(fill);

  const lampLight = new THREE.PointLight(0xffc982, 26, 40, 1.6);
  lampLight.position.set(-5.0, DESK_Y + 2.2, DESK_Z - 0.8);
  scene.add(lampLight);

  const chandLight = new THREE.PointLight(0xffc98a, 30, 90, 1.1);
  chandLight.position.set(0, 32.5, 4);
  scene.add(chandLight);

  const featureWorld = (x, y, z) => featureCase.localToWorld(V(x, y, z));
  const shelfLight = new THREE.SpotLight(0xffdca0, 18, 14, 0.75, 0.8, 1.4);
  {
    const mid = FEATURE.x0 + (FEATURE.count * FEATURE.gap) / 2;
    shelfLight.position.copy(featureWorld(mid, featureShelfTop + SHELF.step - 0.7, 4.6));
    shelfLight.target.position.copy(featureWorld(mid, featureShelfTop, 2.2));
  }
  scene.add(shelfLight, shelfLight.target);

  // Sunbeam through the window
  const beamDir = new THREE.Vector3();
  const beamUniforms = { uDir: { value: beamDir }, uLen: { value: 70 }, uColor: { value: new THREE.Color("#ffe3b0") }, uStrength: { value: 0.05 } };
  const beamMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(windowPath(new THREE.Shape(), 0.3), { depth: 1, bevelEnabled: false }), [
    new THREE.MeshBasicMaterial({ visible: false }),
    new THREE.ShaderMaterial({
      uniforms: beamUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform vec3 uDir;
        uniform float uLen;
        varying float vT;
        varying vec3 vW;
        void main() {
          vec3 p = vec3(position.xy, 0.0) + uDir * position.z * uLen;
          vT = position.z;
          vec4 w = modelMatrix * vec4(p, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uStrength;
        varying float vT;
        varying vec3 vW;
        void main() {
          float a = uStrength * pow(1.0 - vT, 1.5) * smoothstep(0.0, 0.05, vT);
          a *= smoothstep(0.0, 3.0, vW.y);
          a *= 0.75 + 0.25 * sin(vW.x * 1.7 + vW.y * 0.6);
          gl_FragColor = vec4(uColor * a, a);
        }
      `,
    }),
  ]);
  beamMesh.position.z = -ROOM.z - 0.4;
  beamMesh.frustumCulled = false;
  scene.add(beamMesh);

  const dot = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.4, "rgba(255,255,255,0.5)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  const dustCount = compact ? 300 : 700;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos.set([(Math.random() - 0.5) * 26, 1 + Math.random() * 30, -24 + Math.random() * 26], i * 3);
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ size: 0.07, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: "#ffe6bb", opacity: 0.55 })
  );
  dust.frustumCulled = false;
  scene.add(dust);

  /* Books — built in batches so the loader can keep painting */

  const HERO_CLOTH = "#1e3a2f";
  const edgeTex = tx(P.pageEdges());
  const blankRight = tx(P.blankPage("right", 5));
  await yieldFrame();
  const halfTitle = tx(P.halfTitlePage(author));
  const epigraph = tx(P.epigraphPage());
  await yieldFrame();

  const hero = createBook({
    cloth: HERO_CLOTH,
    front: tx(P.heroFrontCover(author, HERO_CLOTH)),
    back: tx(P.heroBackCover(author, HERO_CLOTH, photo)),
    spine: tx(P.spine(author.name, "Vol. I", HERO_CLOTH, { seed: 4 })),
    sheets: [
      { front: tx(P.exLibrisPage(author)), back: tx(P.titlePage(author)) },
      { front: tx(P.contentsPage(chapters)), back: blankRight },
    ],
    edge: edgeTex,
  });
  scene.add(hero.root);
  progress(0.45);
  await yieldFrame();

  const blankLeft = tx(P.blankPage("left", 6));
  const LEAD_SHEETS = 2;
  const projects = [];
  const layouts = [];
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const layout = P.layoutChapterPages(ch);
    layouts.push(layout);
    const textSheets = Array.from({ length: Math.ceil(layout.pages.length / 2) }, () => ({ front: blankLeft, back: blankRight }));
    const b = createBook({
      cloth: ch.cloth,
      front: tx(P.projectCover(ch, author)),
      back: tx(P.plainCover(ch.cloth, 30 + i)),
      spine: tx(P.spine(ch.title, "A.M.", ch.cloth, { numeral: ch.numeral, seed: 10 + i })),
      sheets: [{ front: halfTitle, back: epigraph }, { front: tx(P.chapterOpener(ch)), back: tx(P.platePage(ch, i)) }, ...textSheets],
      edge: edgeTex,
    });
    scene.add(b.root);
    projects.push(b);
    progress(0.45 + ((i + 1) / chapters.length) * 0.35);
    await yieldFrame();
  }

  const shelfQuat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(1, 0, 0), V(0, -1, 0)));
  const slots = Array.from({ length: FEATURE.count }, (_, i) =>
    featureWorld(FEATURE.x0 + FEATURE.gap * (i + 0.5), featureShelfTop + BOOK.H / 2 + 0.01, 4 - 0.3 - BOOK.W / 2)
  );
  const slotsOut = slots.map((s) => s.clone().add(V(0, 0, 2.1)));

  /* Encyclopedia (The Trail) — thick reference volume on a lectern */
  const encLayout = P.layoutEncyclopedia(author);
  const encPage = (k) => (k < encLayout.pages.length ? tx(P.encyclopediaTextPage(author, encLayout, k)) : blankRight);
  const encyclo = createBook({
    cloth: "#1a2a22",
    front: tx(P.encyclopediaCover(author)),
    back: tx(P.plainCover("#1a2a22", 61)),
    spine: tx(P.encyclopediaSpine()),
    sheets: [
      { front: blankLeft, back: tx(P.encyclopediaTitlePage(author, encLayout)) },
      ...Array.from({ length: Math.ceil(encLayout.pages.length / 2) }, (_, s) => ({ front: encPage(s * 2), back: encPage(s * 2 + 1) })),
    ],
    edge: edgeTex,
  });
  const ENCY_HOME = V(-10.5, DESK_Y + 0.02, DESK_Z - 0.2);
  const enyHomeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, 0.55, 0));
  encyclo.root.position.copy(ENCY_HOME);
  encyclo.root.quaternion.copy(enyHomeQuat);
  encyclo.root.scale.setScalar(0.92);
  scene.add(encyclo.root);
  {
    const lectern = shadowy(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 2.4), darkWood));
    lectern.position.set(ENCY_HOME.x, DESK_Y - 0.1, ENCY_HOME.z);
    lectern.rotation.y = 0.55;
    scene.add(lectern);
  }
  await yieldFrame();

  progress(0.92);
  await yieldFrame();

  /* Projection of the name above the book */

  const HERO_DESK = V(0.1, DESK_Y, DESK_Z + 0.3);
  const heroDeskQuat = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -0.04);
  const projUniforms = { uTime: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color("#ffd391") } };
  const projection = new THREE.Group();
  {
    const geo = new THREE.CylinderGeometry(2.3, 0.8, 2.7, 72, 1, true);
    geo.translate(0, 1.35, 0);
    const cone = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: projUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying float vRim;
          void main() {
            vUv = uv;
            vec3 n = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vRim = 1.0 - abs(dot(n, normalize(-mv.xyz)));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uOpacity;
          uniform vec3 uColor;
          varying vec2 vUv;
          varying float vRim;
          void main() {
            float h = vUv.y;
            float a = pow(1.0 - h, 1.4) * smoothstep(0.0, 0.06, h);
            float scan = 0.7 + 0.3 * sin(h * 80.0 - uTime * 5.0);
            float rays = 0.65 + 0.35 * sin(vUv.x * 60.0 + uTime * 0.6) * sin(vUv.x * 23.0 - uTime * 0.4);
            a *= (0.25 + vRim * 0.9) * scan * rays * 0.42 * uOpacity;
            gl_FragColor = vec4(uColor * a, a);
          }
        `,
      })
    );
    projection.add(cone);

    const glowTex = dot;
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshBasicMaterial({ map: glowTex, color: "#ffcf86", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.2;
    projection.add(pool);
    projection.userData.pool = pool;

    const moteCount = 140;
    const motePos = new Float32Array(moteCount * 3);
    const moteSeed = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      moteSeed[i] = Math.random();
      motePos.set([0, 0, 0], i * 3);
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ size: 0.05, map: dot, color: "#ffe2a8", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })
    );
    motes.frustumCulled = false;
    projection.add(motes);
    projection.userData.motes = { motes, moteSeed, moteCount };
  }
  projection.position.copy(HERO_DESK).add(V(0, BOOK.HALF / 2 + 0.05, 0));
  scene.add(projection);
  const nameAnchor = HERO_DESK.clone().add(V(0, 2.5, 0));

  /* World-space pick proxies (reliable raycasts regardless of nested book transforms) */

  const pickables = [];
  const makeProxy = (id, size = [1, 1, 1]) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(...size),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    mesh.userData.pickId = id;
    scene.add(mesh);
    pickables.push(mesh);
    return mesh;
  };
  const chapterProxies = projects.map((_, i) => makeProxy(`chapter:${i}`, [BOOK.W + 0.12, BOOK.T, BOOK.H + 0.12]));
  const chapterCenter = V(0, 0, 0);
  const encycloProxy = makeProxy("encyclopedia", [2.4, 3.4, 1.2]);
  projects.forEach((b, i) => {
    b.root.userData.pickId = `chapter:${i}`;
    b.meshes.forEach((m) => {
      m.userData.pickId = `chapter:${i}`;
    });
  });
  encyclo.root.userData.pickId = "encyclopedia";
  encyclo.meshes.forEach((m) => {
    m.userData.pickId = "encyclopedia";
  });
  const syncProxies = () => {
    const wp = V();
    const wq = new THREE.Quaternion();
    projects.forEach((b, i) => {
      b.root.getWorldPosition(wp);
      b.root.getWorldQuaternion(wq);
      chapterProxies[i].position.copy(chapterCenter).applyQuaternion(wq).add(wp);
      chapterProxies[i].quaternion.copy(wq);
    });
    encyclo.root.getWorldPosition(wp);
    encyclo.root.getWorldQuaternion(wq);
    encycloProxy.position.copy(wp);
    encycloProxy.quaternion.copy(wq);
  };

  /* Camera rail: prologue → author → shelf → encyclopedia → summit */

  const BASE_KEYS = [
    { pos: [0, 11.0, -11.5], look: [0, 9.65, -18.8] },
    { pos: [0, 10.4, -12.4], look: [0, 9.9, -19] },
    { pos: [16.2, 13.9, -12.6], look: [15, 13.5, -22] },
    { pos: [-6.5, 11.2, -12.5], look: [-10.2, 9.4, -18.6] },
    { pos: [0, 14.5, 21], look: [0, 18.0, -25] },
  ];
  {
    const mid = featureWorld(FEATURE.x0 + (FEATURE.count * FEATURE.gap) / 2, featureShelfTop + BOOK.H * 0.35, 2.5);
    BASE_KEYS[2].look = [mid.x, mid.y, mid.z];
    BASE_KEYS[2].pos = [mid.x + 0.2, mid.y + 0.4, mid.z + 8.8];
  }
  const INTRO_FROM = { pos: V(0, 16, 19), look: V(0, 15, -25) };
  const keys = BASE_KEYS.map(() => ({ pos: V(0, 0, 0), look: V(0, 0, 0) }));
  let posCurve;
  let lookCurve;
  const segments = BASE_KEYS.length - 1;

  const aboutPose = { pos: V(), quat: new THREE.Quaternion() };
  const readPose = { pos: V(), quat: new THREE.Quaternion() };
  const encycloPose = { pos: V(), quat: new THREE.Quaternion() };

  const facePose = (key, dist, rightAmt, upAmt, out) => {
    const dir = key.look.clone().sub(key.pos).normalize();
    const r = new THREE.Vector3().crossVectors(dir, V(0, 1, 0)).normalize();
    const u = new THREE.Vector3().crossVectors(r, dir).normalize();
    out.pos.copy(key.pos).addScaledVector(dir, dist).addScaledVector(r, rightAmt).addScaledVector(u, upAmt);
    const n = key.pos.clone().sub(out.pos).normalize();
    const upP = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const z = upP.clone().negate();
    const x = new THREE.Vector3().crossVectors(n, z);
    out.quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, z));
    return out;
  };

  const layout = () => {
    const aspect = camera.aspect;
    const portrait = aspect < 1;
    camera.fov = portrait ? 58 : 47;
    camera.updateProjectionMatrix();
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    BASE_KEYS.forEach((k, i) => {
      const look = V(...k.look);
      const pos = V(...k.pos);
      const pull = portrait && i < segments ? 1 + (1 - aspect) * (i === 0 ? 1.0 : 0.7) : 1;
      keys[i].look.copy(look);
      keys[i].pos.copy(look).add(pos.sub(look).multiplyScalar(pull));
    });
    posCurve = new THREE.CatmullRomCurve3(
      keys.map((k) => k.pos),
      false,
      "centripetal"
    );
    lookCurve = new THREE.CatmullRomCurve3(
      keys.map((k) => k.look),
      false,
      "centripetal"
    );
    const fit = (wWorld, hWorld, wFrac, hFrac) =>
      Math.max(wWorld / (wFrac * 2 * tanH * aspect), hWorld / (hFrac * 2 * tanH));
    const aboutDist = fit(BOOK.W, BOOK.H, portrait ? 0.62 : 0.3, portrait ? 0.46 : 0.64);
    const aboutVH = 2 * aboutDist * tanH;
    facePose(keys[1], aboutDist, portrait ? 0 : aboutVH * aspect * 0.16, portrait ? aboutVH * 0.17 : 0, aboutPose);

    const d = fit(BOOK.W * 2 + 0.1, BOOK.H, portrait ? 0.94 : 0.42, portrait ? 0.4 : 0.58);
    const vh = 2 * d * tanH;
    facePose(keys[2], d, portrait ? 0 : vh * aspect * 0.17, portrait ? vh * 0.18 : vh * 0.02, readPose);

    const ed = fit(BOOK.W * 2.1, BOOK.H, portrait ? 0.9 : 0.4, portrait ? 0.42 : 0.58);
    const evh = 2 * ed * tanH;
    facePose(keys[3], ed, portrait ? 0 : evh * aspect * 0.17, portrait ? evh * 0.12 : 0, encycloPose);
  };

  /* Choreography */

  const intro = { cam: 0, open: 0, flip: 0, beam: 0 };
  // kind: null | 'chapter' | 'encyclopedia'
  const openState = { kind: null, index: -1, progress: 0, target: 0 };
  // Spread currently shown in the open chapter book (0 = plate | first text page)
  const reading = { target: 0, f: 0 };
  let filledBook = -1;
  const isBlank = (map) => map === blankLeft || map === blankRight;
  const fillTextPages = (i) => {
    if (filledBook === i) return;
    if (filledBook >= 0) {
      for (const sheet of projects[filledBook].pages.slice(LEAD_SHEETS)) {
        for (const [mesh, blank] of [[sheet.front, blankLeft], [sheet.back, blankRight]]) {
          if (!isBlank(mesh.material.map)) mesh.material.map.dispose();
          mesh.material.map = blank;
        }
      }
    }
    const layout = layouts[i];
    layout.pages.forEach((_, k) => {
      const sheet = projects[i].pages[LEAD_SHEETS + (k >> 1)];
      const mesh = k % 2 === 0 ? sheet.front : sheet.back;
      mesh.material.map = tx(P.chapterTextPage(chapters[i], i, layout, k));
      mesh.material.needsUpdate = true;
    });
    filledBook = i;
  };
  const encReading = { target: 0, f: 0 };
  const spreadFor = (layout, para, t) => {
    const last = layout.pages.length - 1;
    let page = 0;
    if (para >= layout.paraPages.length) page = last;
    else if (para >= 0) {
      const lines = layout.paraPages[para] || [0];
      page = Math.min(last, lines[Math.min(lines.length - 1, Math.floor(Math.max(0, t) * lines.length))]);
    }
    return Math.ceil(page / 2);
  };
  const qz = new THREE.Quaternion();
  const zAxis = V(0, 0, 1);
  const bez = (a, c, b, t, out) => {
    const it = 1 - t;
    return out.set(0, 0, 0).addScaledVector(a, it * it).addScaledVector(c, 2 * it * t).addScaledVector(b, t * t);
  };
  const tmpA = V();
  const tmpC = V();
  const tmpQ1 = new THREE.Quaternion();

  const placeHero = (u) => {
    const book = hero.root;
    let cover = 0;
    const sheets = [Math.PI * intro.flip, 0];
    if (u < 1) {
      const f = u;
      const openK = intro.open * (1 - smoothstep(0, 0.32, f));
      cover = Math.PI * openK;
      const fly = ease(smoothstep(0.22, 1, f));
      const flip = smoothstep(0.32, 0.95, f);
      const openFrac = openK * openK * (3 - 2 * openK);
      tmpA.copy(HERO_DESK).setY(DESK_Y + BOOK.HALF * (1 - 0.5 * openFrac));
      book.position.copy(tmpA).lerp(aboutPose.pos, fly);
      book.position.y += Math.sin(Math.PI * fly) * 0.7;
      book.quaternion.copy(heroDeskQuat).slerp(aboutPose.quat, fly);
      book.quaternion.multiply(qz.setFromAxisAngle(zAxis, Math.PI * flip));
    } else if (u < 2) {
      const f = u - 1;
      const unflip = smoothstep(0, 0.3, f);
      const fly = ease(smoothstep(0.3, 0.88, f));
      const insert = smoothstep(0.84, 1, f);
      tmpC.copy(aboutPose.pos).lerp(slotsOut[0], 0.5).add(V(0, 2.2, 1.5));
      bez(aboutPose.pos, tmpC, slotsOut[0], fly, book.position);
      book.position.lerp(slots[0], insert);
      tmpQ1.copy(aboutPose.quat).multiply(qz.setFromAxisAngle(zAxis, Math.PI * (1 - unflip)));
      book.quaternion.copy(tmpQ1).slerp(shelfQuat, smoothstep(0.32, 0.8, f));
    } else {
      book.position.copy(slots[0]);
      book.quaternion.copy(shelfQuat);
    }
    hero.set(cover, sheets);
  };

  // f: 0 on shelf → 1 fully open at read pose
  const placeProject = (j, f) => {
    const b = projects[j];
    const slot = slots[j + 1];
    const out = slotsOut[j + 1];
    const book = b.root;
    let cover = 0;
    let sheets = [0, 0, 0];
    book.position.copy(slot);
    book.quaternion.copy(shelfQuat);
    if (f <= 0.001) {
      b.set(0, sheets);
      return;
    }
    tmpC.copy(out).lerp(readPose.pos, 0.5).add(V(0, 0.9, 0.4));
    const pull = smoothstep(0, 0.18, f);
    const fly = ease(smoothstep(0.12, 0.48, f));
    book.position.lerp(out, pull);
    if (fly > 0) bez(out, tmpC, readPose.pos, fly, book.position);
    book.quaternion.slerp(readPose.quat, smoothstep(0.12, 0.45, f));
    cover = Math.PI * smoothstep(0.42, 0.58, f);
    sheets = [Math.PI * smoothstep(0.52, 0.68, f), Math.PI * smoothstep(0.62, 0.82, f)];
    const settle = smoothstep(0.82, 1, f);
    for (let s = LEAD_SHEETS; s < b.pages.length; s++) {
      sheets.push(Math.PI * Math.min(1, Math.max(0, reading.f - (s - LEAD_SHEETS))) * settle);
    }
    b.set(cover, sheets);
  };

  const placeEncyclopedia = (f) => {
    const book = encyclo.root;
    book.position.copy(ENCY_HOME);
    book.quaternion.copy(enyHomeQuat);
    book.scale.setScalar(0.92);
    if (f <= 0.001) {
      encyclo.set(0, [0]);
      return;
    }
    tmpC.copy(ENCY_HOME).lerp(encycloPose.pos, 0.5).add(V(0, 1.2, 0.8));
    const fly = ease(smoothstep(0.05, 0.5, f));
    bez(ENCY_HOME, tmpC, encycloPose.pos, fly, book.position);
    book.quaternion.copy(enyHomeQuat).slerp(encycloPose.quat, smoothstep(0.1, 0.5, f));
    book.scale.setScalar(0.92 + 0.2 * ease(f));
    const cover = Math.PI * smoothstep(0.4, 0.6, f);
    const settle = smoothstep(0.8, 1, f);
    const sheets = [Math.PI * smoothstep(0.55, 0.8, f)];
    for (let s = 1; s < encyclo.pages.length; s++) {
      sheets.push(Math.PI * Math.min(1, Math.max(0, encReading.f - (s - 1))) * settle);
    }
    encyclo.set(cover, sheets);
  };

  /* Palette */

  const applySky = (t) => {
    let a = SKY[0];
    let b = SKY[SKY.length - 1];
    for (let i = 0; i < SKY.length - 1; i++) {
      if (t >= SKY[i].at && t <= SKY[i + 1].at) {
        a = SKY[i];
        b = SKY[i + 1];
        break;
      }
    }
    const k = smoothstep(a.at, b.at, t);
    zenith.copy(a.zenith).lerp(b.zenith, k);
    horizon.copy(a.horizon).lerp(b.horizon, k);
    sunColor.copy(a.sun).lerp(b.sun, k);
    sunDir.copy(a.dir).lerp(b.dir, k).normalize();
    skyAmbient.copy(zenith).lerp(horizon, 0.6).multiplyScalar(0.9);
    const fog = a.fog + (b.fog - a.fog) * k;
    terrainUniforms.uFogDensity.value = fog;
    cloudUniforms.uFogDensity.value = fog;
    cloudUniforms.uLit.value.setRGB(1, 1, 1).lerp(sunColor, 0.45);
    cloudUniforms.uShade.value.copy(horizon).lerp(zenith, 0.4).multiplyScalar(0.85);
    sun.color.copy(sunColor);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 90);
    hemi.color.copy(skyAmbient);
    beamDir.copy(sunDir).negate();
    beamDir.multiplyScalar(1 / Math.max(0.2, beamDir.z));
    beamUniforms.uLen.value = 55;
    beamUniforms.uColor.value.copy(sunColor);
    const lamp = a.lamp + (b.lamp - a.lamp) * k;
    lampLight.intensity = 26 * lamp;
    chandLight.intensity = 30 * lamp;
  };

  /* Frame loop */

  const state = { target: 0, current: 0, pointer: new THREE.Vector2(), pointerSmooth: new THREE.Vector2(), time: 0 };
  const listeners = new Set();
  const info = {
    u: 0,
    openIndex: -1,
    openProgress: 0,
    canPick: false,
    hoverIndex: -1,
    name: { x: 0, y: 0, opacity: 0, scale: 1 },
  };
  const camPos = V();
  const camLook = V();
  const right = V();
  const camUp = V();
  const projected = V();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const update = (dt) => {
    const u = state.current;
    const t = Math.min(Math.max(u / segments, 0), 1);
    posCurve.getPoint(t, camPos);
    lookCurve.getPoint(t, camLook);
    const ic = ease(Math.min(1, intro.cam));
    if (ic < 1) {
      camPos.lerpVectors(INTRO_FROM.pos, camPos, ic);
      camLook.lerpVectors(INTRO_FROM.look, camLook, ic);
    }

    const openEase = reduceMotion ? 1 : 1 - Math.exp(-dt * 3.2);
    openState.progress += (openState.target - openState.progress) * openEase;
    reading.f += (reading.target - reading.f) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 4.5));
    if (Math.abs(reading.target - reading.f) < 0.001) reading.f = reading.target;
    encReading.f += (encReading.target - encReading.f) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 4.5));
    if (Math.abs(encReading.target - encReading.f) < 0.001) encReading.f = encReading.target;
    if (openState.target === 0 && openState.progress < 0.01) {
      openState.progress = 0;
      openState.kind = null;
      openState.index = -1;
    }
    const op = openState.progress;
    if (op > 0.02 && openState.kind === "chapter") {
      camLook.lerp(readPose.pos, ease(op) * 0.9);
    } else if (op > 0.02 && openState.kind === "encyclopedia") {
      camLook.lerp(encycloPose.pos, ease(op) * 0.9);
    }

    camera.position.copy(camPos);
    camera.lookAt(camLook);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    camUp.setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(right, state.pointerSmooth.x * 0.35).addScaledVector(camUp, state.pointerSmooth.y * 0.2);
    camera.lookAt(camLook);

    applySky(t);
    placeHero(u);
    projects.forEach((_, j) => {
      const f = openState.kind === "chapter" && openState.index === j ? openState.progress : 0;
      placeProject(j, f);
    });
    placeEncyclopedia(openState.kind === "encyclopedia" ? openState.progress : 0);
    syncProxies();

    const beam = intro.beam * (1 - smoothstep(0.02, 0.2, u));
    projUniforms.uOpacity.value = beam;
    projUniforms.uTime.value = state.time;
    projection.visible = beam > 0.001;
    projection.userData.pool.material.opacity = beam * 0.22;
    const { motes, moteSeed, moteCount } = projection.userData.motes;
    motes.material.opacity = beam * 0.9;
    if (projection.visible) {
      const arr = motes.geometry.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        const s = moteSeed[i];
        const h = (s * 7.3 + state.time * (0.12 + s * 0.18)) % 1;
        const r = (0.4 + h * 1.6) * Math.sqrt((s * 13.7) % 1);
        const a = s * 40 + state.time * 0.3;
        arr[i * 3] = Math.cos(a) * r;
        arr[i * 3 + 1] = h * 2.6;
        arr[i * 3 + 2] = Math.sin(a) * r;
      }
      motes.geometry.attributes.position.needsUpdate = true;
    }

    projected.copy(nameAnchor).project(camera);
    info.u = u;
    info.openKind = openState.kind;
    info.openIndex = openState.index;
    info.openProgress = openState.progress;
    info.canPick = openState.progress < 0.2 && u >= 1.6 && u <= 3.6;
    info.name.x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    info.name.y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    info.name.opacity = beam;
    info.name.scale = 1;

    if (!reduceMotion) {
      const arr = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        arr[i * 3 + 1] += Math.sin(state.time * 0.3 + i) * dt * 0.08 + dt * 0.03;
        arr[i * 3] += Math.cos(state.time * 0.2 + i * 1.3) * dt * 0.06;
        if (arr[i * 3 + 1] > 31) arr[i * 3 + 1] = 1;
      }
      dustGeo.attributes.position.needsUpdate = true;
      scene.userData.globe.rotation.y += dt * 0.05;
    }
  };

  const pickObject = (clientX, clientY) => {
    ndc.x = (clientX / window.innerWidth) * 2 - 1;
    ndc.y = -((clientY / window.innerHeight) * 2) + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (!hits.length) return null;
    hits.sort((a, b) => a.distance - b.distance);
    const id = hits[0].object.userData.pickId;
    if (!id) return null;
    if (id.startsWith("chapter:")) return { kind: "chapter", index: Number(id.split(":")[1]) };
    if (id === "encyclopedia") return { kind: "encyclopedia", index: -1 };
    return null;
  };

  // Back-compat helper used by older UI code
  const pickBook = (clientX, clientY) => {
    if (!info.canPick && openState.progress < 0.2) return -1;
    const hit = pickObject(clientX, clientY);
    return hit?.kind === "chapter" ? hit.index : -1;
  };

  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    layout();
  };
  resize();
  window.addEventListener("resize", resize);

  const clock = new THREE.Clock();
  let raf = 0;
  let running = false;

  const renderFrame = (draw = true) => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!reduceMotion) state.time += dt;
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 4);
    state.current += (state.target - state.current) * k;
    state.pointerSmooth.lerp(state.pointer, reduceMotion ? 1 : 1 - Math.exp(-dt * 2.5));
    cloudUniforms.uTime.value = state.time;
    update(dt);
    if (draw) renderer.render(scene, camera);
    listeners.forEach((fn) => fn(info));
  };

  const loop = () => {
    raf = requestAnimationFrame(loop);
    // Keep advancing open/scroll state even in a background tab.
    renderFrame(!document.hidden);
  };

  update(0);
  renderer.render(scene, camera);

  return {
    segments,
    intro,
    start() {
      if (running) return;
      running = true;
      clock.getDelta();
      loop();
    },
    setProgress(u) {
      state.target = u;
    },
    jump(u) {
      state.target = state.current = u;
    },
    setPointer(x, y) {
      if (!reduceMotion) state.pointer.set(x, y);
    },
    pickBook,
    pickObject,
    openBook(i) {
      if (i < 0 || i >= projects.length) return;
      fillTextPages(i);
      reading.target = reading.f = 0;
      openState.kind = "chapter";
      openState.index = i;
      openState.target = 1;
      if (reduceMotion) openState.progress = 1;
    },
    // para: index of the paragraph being read (-1 before the text, >= count after it); t: 0..1 within it
    setReading(para, t = 0) {
      if (openState.kind !== "chapter" || openState.index < 0) return;
      reading.target = spreadFor(layouts[openState.index], para, t);
    },
    setEncyclopediaReading(para, t = 0) {
      if (openState.kind !== "encyclopedia") return;
      encReading.target = spreadFor(encLayout, para, t);
    },
    openEncyclopedia() {
      encReading.target = encReading.f = 0;
      openState.kind = "encyclopedia";
      openState.index = -1;
      openState.target = 1;
      if (reduceMotion) openState.progress = 1;
    },
    closeBook() {
      openState.target = 0;
      if (reduceMotion) {
        openState.progress = 0;
        openState.kind = null;
        openState.index = -1;
      }
    },
    getOpenIndex() {
      return openState.index;
    },
    getOpenKind() {
      return openState.kind;
    },
    onFrame(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    renderOnce() {
      renderFrame();
    },
  };
}

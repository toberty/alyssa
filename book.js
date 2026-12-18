import * as THREE from "three";

// Book local frame (closed, lying flat): spine along z at x = 0, fore-edge at
// x = W, back cover at y = 0. The top of every printed surface faces -z.
const W = 2.16;
const H = 3.24;
const C = 0.045;
const B = 0.2;
const HALF = C + B;
const T = HALF * 2;
const SP = 0.045;
const PW = 2.04;
const PH = 3.08;
const PX0 = 0.05;
const SEG = 22;
const EPS = 0.004;

export const BOOK = { W, H, T, HALF };

const smooth = (t) => t * t * (3 - 2 * t);

function artPlane(w, h, map, { flip = false } = {}) {
  const g = new THREE.PlaneGeometry(w, h);
  g.rotateX(-Math.PI / 2);
  if (flip) g.rotateZ(Math.PI);
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.05 });
  return new THREE.Mesh(g, m);
}

class Sheet {
  constructor(front, back, paper) {
    this.pivot = new THREE.Group();
    const geo = new THREE.PlaneGeometry(PW, PH, SEG, 1);
    geo.rotateX(-Math.PI / 2);
    geo.translate(PW / 2 + PX0, 0, 0);
    const pos = geo.attributes.position;
    this.baseZ = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) this.baseZ[i] = pos.getZ(i);
    this.geo = geo;

    const backGeo = new THREE.BufferGeometry();
    backGeo.setIndex(geo.index);
    backGeo.setAttribute("position", geo.attributes.position);
    backGeo.setAttribute("normal", geo.attributes.normal);
    const uv = geo.attributes.uv.clone();
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    backGeo.setAttribute("uv", uv);
    this.backGeo = backGeo;

    const mat = (map, side) =>
      new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : paper, roughness: 0.92, side });
    this.front = new THREE.Mesh(geo, mat(front, THREE.FrontSide));
    this.back = new THREE.Mesh(backGeo, mat(back, THREE.BackSide));
    for (const m of [this.front, this.back]) {
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      this.pivot.add(m);
    }
    this.angle = -1;
    this.cols = new Float32Array((SEG + 1) * 2);
  }

  set(theta, curlK = 1) {
    if (Math.abs(theta - this.angle) < 1e-4 && curlK === this.curlK) return;
    this.angle = theta;
    this.curlK = curlK;
    const curl = 0.85 * Math.sin(theta) * curlK;
    const ds = PW / SEG;
    let x = Math.cos(theta) * PX0;
    let y = Math.sin(theta) * PX0;
    for (let i = 0; i <= SEG; i++) {
      this.cols[i * 2] = x;
      this.cols[i * 2 + 1] = y;
      const u = i / SEG;
      const phi = theta - curl * u * u;
      x += Math.cos(phi) * ds;
      y += Math.sin(phi) * ds;
    }
    const pos = this.geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const col = v % (SEG + 1);
      pos.setXYZ(v, this.cols[col * 2], this.cols[col * 2 + 1], this.baseZ[v]);
    }
    pos.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

export function createBook({ cloth, front, back, spine, sheets = [], edge, paper = 0xf1e6cf }) {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);

  const clothMat = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.85 });
  const edgeMat = new THREE.MeshStandardMaterial({ map: edge, roughness: 0.95 });
  const flatMat = new THREE.MeshStandardMaterial({ color: paper, roughness: 0.95 });
  const blockMats = [edgeMat, flatMat, flatMat, flatMat, edgeMat, edgeMat];

  const meshes = [];
  const add = (parent, mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const backBoard = add(inner, new THREE.Mesh(new THREE.BoxGeometry(W, C, H), clothMat));
  backBoard.position.set(W / 2, C / 2, 0);
  const rBlock = add(inner, new THREE.Mesh(new THREE.BoxGeometry(PW + 0.02, B, PH + 0.02), blockMats));
  rBlock.position.set(PX0 + PW / 2, C + B / 2, 0);
  const backArt = add(inner, artPlane(W * 0.996, H * 0.996, back, { flip: true }));
  backArt.position.set(W / 2, -0.0015, 0);

  const cover = new THREE.Group();
  cover.position.set(0, HALF, 0);
  inner.add(cover);
  const lBlock = add(cover, new THREE.Mesh(new THREE.BoxGeometry(PW + 0.02, B, PH + 0.02), blockMats));
  lBlock.position.set(PX0 + PW / 2, B / 2, 0);
  const frontBoard = add(cover, new THREE.Mesh(new THREE.BoxGeometry(W, C, H), clothMat));
  frontBoard.position.set(W / 2, B + C / 2, 0);
  const frontArt = add(cover, artPlane(W * 0.996, H * 0.996, front));
  frontArt.position.set(W / 2, B + C + 0.0015, 0);

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, HALF, 0);
  inner.add(spineGroup);
  const spineBox = add(spineGroup, new THREE.Mesh(new THREE.BoxGeometry(SP, T, H), clothMat));
  spineBox.position.set(-SP / 2, 0, 0);
  const spineGeo = new THREE.PlaneGeometry(H, T);
  spineGeo.applyMatrix4(
    new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0))
  );
  const spineArt = add(
    spineGroup,
    new THREE.Mesh(spineGeo, new THREE.MeshStandardMaterial({ map: spine, roughness: 0.8, metalness: 0.05 }))
  );
  spineArt.position.set(-SP - 0.0015, 0, 0);

  const pages = sheets.map((s) => {
    const sheet = new Sheet(s.front, s.back, paper);
    sheet.pivot.position.set(0, HALF, 0);
    inner.add(sheet.pivot);
    return sheet;
  });

  const n = pages.length;
  const state = { cover: -1, sheets: [] };

  const set = (coverAngle, sheetAngles = []) => {
    const ca = Math.min(Math.PI, Math.max(0, coverAngle));
    cover.rotation.z = ca;
    spineGroup.rotation.z = ca / 2;
    const open = smooth(ca / Math.PI);
    spineGroup.position.y = HALF - (HALF - SP * 0.5) * open;
    inner.position.set(-W / 2 * (1 - open), -(HALF - (HALF / 2) * open), 0);
    pages.forEach((p, i) => {
      const own = Math.min(Math.PI, Math.max(0, sheetAngles[i] || 0));
      const eff = Math.min(own, ca);
      const k = eff / Math.PI;
      const lift = EPS * (n - i) * (1 - k) + EPS * (i + 1) * k;
      p.pivot.position.y = HALF + lift;
      p.set(eff, own > ca + 1e-3 ? 0 : 1);
    });
    state.cover = ca;
  };

  set(0);

  return { root, inner, set, meshes, state, pages };
}

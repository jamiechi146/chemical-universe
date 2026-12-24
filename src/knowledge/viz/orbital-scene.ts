// 3D stage shared by the molecular-orbital views (mo-molecule.ts, mo-main.ts): atoms, sticks and the two phases of
// one orbital given as a sum of Slater functions. The surface is computed in a Web Worker (marching cubes).
import * as THREE from 'three';
import { Orbit, ELEMENTS } from '../../engine/viewer3d.ts';
import { BOHR, type Ao, type V3 } from '../eht.ts';
import { computeOrbital, type OrbitalRequest, type OrbitalResult } from './orbital-mesh.ts';
import OrbitalWorker from './orbital.worker.ts?worker&inline';

const EXTRA: Record<string, number> = { Be: 0xc2ff00, Ne: 0xb3e3f5 }; // elements the engine table lacks
export const elementColor = (el: string): number => ELEMENTS[el]?.c ?? EXTRA[el] ?? 0x888888;

export interface SceneAtom { el: string; at: V3; r: number }
export interface OrbitalScene {
  cv: HTMLCanvasElement;
  /** atoms (Å) and sticks (index pairs) */
  frame(atoms: SceneAtom[], sticks: [number, number][]): void;
  /** isosurfaces of Σ c·χ; `half` = half edge of the sampled cube (bohr). Triangle count, or null if a newer call came in */
  orbital(bas: Ao[], atoms: { at: V3 }[], c: number[], iso: number, half: number): Promise<number | null>;
  view(dist: number, dir?: V3): void;
  /** radius (Å) of the current surface around the origin */
  radius(): number;
  /** default view from which a sphere of this radius (Å) is completely visible */
  fit(radius: number, dir?: V3): void;
  /** the user has not turned or zoomed the picture */
  atHome(): boolean;
  render(): void;
  destroy(): void;
}

export function orbitalScene(host: HTMLElement, o: { dist: number }): OrbitalScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf7f9fb, 1);
  host.appendChild(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(6, 8, 10);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(-8, -4, -6);
  scene.add(key, fill);
  const world = new THREE.Group();
  world.rotation.x = -Math.PI / 2; // z up
  scene.add(world);
  let needs = true;
  const orbit = new Orbit(camera, cv, () => (needs = true));
  const view = (dist: number, dir: V3 = [0.55, 0.42, 1]) => orbit.setHome({ target: [0, 0, 0], dir, dist });
  view(o.dist);
  const resize = () => {
    const w = host.clientWidth || 300;
    const h = host.clientHeight || 300;
    renderer.setSize(w, h, false);
    cv.style.width = '100%';
    cv.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    needs = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!needs) return;
    needs = false;
    renderer.render(scene, camera);
  };
  loop();

  const surf = (c: number) => new THREE.MeshPhongMaterial({ color: c, shininess: 60, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false });
  const matA = surf(0x2f6fde);
  const matB = surf(0xe0812a);
  const atomMats = new Map<string, THREE.MeshPhongMaterial>();
  const atomMat = (el: string) => {
    let m = atomMats.get(el);
    if (!m) atomMats.set(el, (m = new THREE.MeshPhongMaterial({ color: elementColor(el), shininess: 60 })));
    return m;
  };
  const bondMat = new THREE.MeshPhongMaterial({ color: 0x9ea7b1 });
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 12);
  const shapes = new THREE.Group();
  const frame = new THREE.Group();
  world.add(shapes, frame);

  let worker: Worker | null = null;
  try {
    worker = new OrbitalWorker();
  } catch {
    worker = null;
  }
  const res = (navigator.hardwareConcurrency ?? 4) <= 2 ? 44 : 70;
  let reqId = 0;
  // one job at a time; while it runs only the newest request waits, older ones are dropped (null)
  type Job = { req: OrbitalRequest; done: (r: OrbitalResult | null) => void };
  let running: Job | null = null;
  let waiting: Job | null = null;
  const start = (j: Job | null) => {
    running = j;
    if (j) worker?.postMessage(j.req);
  };
  if (worker)
    worker.onmessage = (e: MessageEvent<OrbitalResult>) => {
      const j = running;
      const next = waiting;
      waiting = null;
      start(next);
      j?.done(e.data);
    };
  const compute = (req: OrbitalRequest): Promise<OrbitalResult | null> =>
    new Promise((done) => {
      if (!worker) return done(computeOrbital({ ...req, res: Math.min(req.res, 36) }));
      if (!running) return start({ req, done });
      waiting?.done(null);
      waiting = { req, done };
    });
  const clear = () => {
    for (const m of [...shapes.children] as THREE.Mesh[]) {
      shapes.remove(m);
      m.geometry.dispose();
    }
  };

  let rad = 0;

  return {
    cv,
    view,
    radius: () => rad,
    fit: (r, dir) => view((r * 1.18) / Math.sin((camera.fov * Math.PI) / 360) / Math.min(1, camera.aspect * 1.05), dir),
    atHome: () => orbit.atHome,
    frame(atoms, sticks) {
      frame.clear();
      for (const a of atoms) {
        const m = new THREE.Mesh(sphere, atomMat(a.el));
        m.scale.setScalar(a.r);
        m.position.set(...a.at);
        frame.add(m);
      }
      for (const [i, j] of sticks) {
        const p = new THREE.Vector3(...atoms[i].at);
        const q = new THREE.Vector3(...atoms[j].at);
        const d = q.clone().sub(p);
        const b = new THREE.Mesh(cyl, bondMat);
        b.scale.set(0.045, d.length(), 0.045);
        b.position.copy(p).add(q).multiplyScalar(0.5);
        b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        frame.add(b);
      }
      needs = true;
    },
    async orbital(bas, atoms, c, iso, half) {
      const sto = bas.map((a, i) => ({ n: a.n, l: a.l, m: a.m, z: a.z, c: c[i], at: atoms[a.atom].at.map((x) => x / BOHR) as V3 })).filter((x) => Math.abs(x.c) > 1e-6);
      const id = ++reqId;
      const r = await compute({ id, n: 1, l: 0, m: 0, Z: 1, isoFrac: iso, res, L: half, sto });
      if (!r || id !== reqId) return null;
      clear();
      rad = 0;
      let tris = 0;
      for (const [q, m] of [[r.plus, matA], [r.minus, matB]] as const) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(q.positions, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(q.normals, 3));
        const mesh = new THREE.Mesh(g, m);
        mesh.scale.setScalar(BOHR);
        mesh.renderOrder = 2;
        shapes.add(mesh);
        const P = q.positions;
        for (let i = 0; i < P.length; i += 3) rad = Math.max(rad, BOHR * Math.hypot(P[i], P[i + 1], P[i + 2]));
        tris += q.positions.length / 9;
      }
      needs = true;
      return tris;
    },
    render: () => renderer.render(scene, camera),
    destroy() {
      cancelAnimationFrame(raf);
      reqId++;
      ro.disconnect();
      worker?.terminate();
      worker = null;
      running = waiting = null;
      clear();
      for (const g of [sphere, cyl]) g.dispose();
      for (const m of [matA, matB, bondMat, ...atomMats.values()]) m.dispose();
      renderer.dispose();
      cv.remove();
    },
  };
}

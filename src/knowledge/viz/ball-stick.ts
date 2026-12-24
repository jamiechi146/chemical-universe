// Shared three.js stage for ball-and-stick pictures of small molecules (types "symmetry-3d" and the VSEPR and
// dipole modes of "molecule-3d"): renderer, camera with the usual rotate / zoom / reset controls, atoms, bonds,
// arrows, translucent planes, text labels, clean-up. The z axis of the data points up on the screen.
import * as THREE from 'three';
import { ELEMENTS, Orbit } from '../../engine/viewer3d.ts';
import type { Vec } from '../symmetry.ts';

const UP = new THREE.Vector3(0, 1, 0);
const FONT = '"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
export const V = (v: Vec) => new THREE.Vector3(v[0], v[1], v[2]);

export interface LabelOptions {
  color?: string;
  /** height in scene units */
  size?: number;
  background?: boolean;
}

/**
 * Home direction (screen axes, y up) from which no two points hide each other: the largest smallest separation in
 * projection, looking slightly down on the vertical axis. Planes with the given normals are not seen edge-on.
 */
export function clearView(pts: Vec[], normals: Vec[] = []): Vec {
  let best = -1;
  let out: Vec = [0.8, 0.35, 0.45];
  for (const el of [12, 20, 28])
    for (let az = 4; az < 360; az += 8) {
      const [e, a] = [(el * Math.PI) / 180, (az * Math.PI) / 180];
      const d: Vec = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
      let min = Infinity;
      let sum = 0;
      for (let i = 0; i < pts.length; i++)
        for (let j = 0; j < i; j++) {
          const w = [pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]];
          const h = w[0] * d[0] + w[1] * d[1] + w[2] * d[2];
          const s = Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - h * h));
          min = Math.min(min, s);
          sum += s;
        }
      const score = Math.min(min, 0.9) + (0.15 * sum) / Math.max(1, (pts.length * (pts.length - 1)) / 2);
      const open = normals.length ? Math.min(0.2, ...normals.map((n) => Math.abs(n[0] * d[0] + n[1] * d[1] + n[2] * d[2]))) : 0;
      if (score + 3 * open > best + 1e-6) {
        best = score + 3 * open;
        out = [d[0], d[2], -d[1]];
      }
    }
  return out;
}
/** direction in data axes of a home direction in screen axes */
export const toData = (d: Vec): Vec => [d[0], -d[2], d[1]];

export interface Stick {
  m: THREE.Mesh;
  a: Vec;
  b: Vec;
  r: number;
}

export class Stage {
  readonly cv: HTMLCanvasElement;
  readonly scene = new THREE.Scene();
  /** content is added here, in data coordinates */
  readonly world = new THREE.Group();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  readonly orbit: Orbit;
  private renderer: THREE.WebGLRenderer;
  private ro: ResizeObserver;
  private raf = 0;
  private needs = true;
  private extent = 0;
  private dir: Vec = [0.45, 0.3, 0.84];
  private sphere = new THREE.SphereGeometry(1, 28, 20);
  private cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
  private cone = new THREE.ConeGeometry(1, 1, 16);
  private mats = new Map<string, THREE.Material>();
  /** called before each frame while it returns true (animations) */
  tick: ((now: number) => boolean) | null = null;

  private host: HTMLElement;
  constructor(host: HTMLElement) {
    this.host = host;
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer = r;
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.setClearColor(0xf7f9fb, 1);
    this.cv = r.domElement;
    this.cv.tabIndex = 0;
    this.cv.setAttribute('role', 'img');
    this.cv.style.cssText = 'width:100%;height:100%';
    host.appendChild(this.cv);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    for (const [x, y, z, i] of [[5, 8, 10, 1.5], [-8, -4, -6, 0.45]]) {
      const l = new THREE.DirectionalLight(0xffffff, i);
      l.position.set(x, y, z);
      this.scene.add(l);
    }
    this.world.rotation.x = -Math.PI / 2;
    this.scene.add(this.world);
    this.orbit = new Orbit(this.camera, this.cv, () => this.invalidate());
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      if (this.tick) {
        if (!this.tick(now)) this.tick = null;
        this.needs = true;
      }
      if (this.needs) this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }

  private resize() {
    const w = this.host.clientWidth || 300;
    const h = this.host.clientHeight || 300;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.extent && this.orbit.atHome) this.view(this.extent, this.dir);
    this.invalidate();
  }
  invalidate() {
    this.needs = true;
  }
  render() {
    this.needs = false;
    this.renderer.render(this.scene, this.camera);
  }
  /** home view: everything within `extent` of the origin is visible, seen from `dir` (screen axes, y up) */
  view(extent: number, dir: Vec = this.dir) {
    this.extent = extent;
    this.dir = dir;
    const f = Math.sin((19 * Math.PI) / 180) * Math.min(1, this.camera.aspect * 0.95);
    // the picture sits a little below the middle: the page title lies over the top edge
    this.orbit.setHome({ target: [0, 0.09 * extent, 0], dir, dist: Math.max(4.5, (1.08 * extent) / f) });
  }

  /** shared material; opacity < 1 gives a translucent one */
  material(color: number, opacity = 1, flat = false): THREE.Material {
    const k = `${color}|${opacity}|${flat}`;
    let m = this.mats.get(k);
    if (!m) {
      const o = { color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: flat ? THREE.DoubleSide : THREE.FrontSide };
      m = flat ? new THREE.MeshBasicMaterial(o) : new THREE.MeshPhongMaterial({ ...o, shininess: 45 });
      this.mats.set(k, m);
    }
    return m;
  }

  atom(el: string, p: Vec, opacity = 1, scale = 0.9, parent: THREE.Object3D = this.world): THREE.Mesh {
    const m = new THREE.Mesh(this.sphere, this.material(ELEMENTS[el]?.c ?? 0x9aa4ae, opacity));
    m.scale.setScalar((ELEMENTS[el]?.r ?? 0.42) * scale);
    m.position.copy(V(p));
    parent.add(m);
    return m;
  }
  ball(p: Vec, r: number, color: number, opacity = 1): THREE.Mesh {
    const m = new THREE.Mesh(this.sphere, this.material(color, opacity));
    m.scale.setScalar(r);
    m.position.copy(V(p));
    this.world.add(m);
    return m;
  }
  /** stretch a cylinder between two points */
  place(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) {
    const d = b.clone().sub(a);
    const l = Math.max(1e-6, d.length());
    m.scale.set(r, l, r);
    m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / l));
    m.position.copy(a).add(b).multiplyScalar(0.5);
  }
  stick(a: Vec, b: Vec, r: number, color: number, opacity = 1, parent: THREE.Object3D = this.world): THREE.Mesh {
    const m = new THREE.Mesh(this.cyl, this.material(color, opacity));
    this.place(m, V(a), V(b), r);
    parent.add(m);
    return m;
  }
  /**
   * one bond: 1, 2 or 3 sticks; 1.5 = one full and one pale stick; 0.5 = thin line. `plane` = normal of the plane
   * of a double bond. Returns the sticks with their end points, so that a caller can move them.
   */
  bond(a: Vec, b: Vec, order: number, opacity = 1, plane?: Vec): Stick[] {
    const grey = 0x9aa4ae;
    if (order <= 1) {
      const r = order < 1 ? 0.028 : 0.09;
      return [{ m: this.stick(a, b, r, grey, opacity), a, b, r }];
    }
    const d = V(b).sub(V(a)).normalize();
    let side = d.clone().cross(plane ? V(plane) : new THREE.Vector3(0, 0, 1));
    if (side.length() < 0.1) side = d.clone().cross(new THREE.Vector3(0, 1, 0));
    side.normalize().multiplyScalar(order === 3 ? 0.15 : 0.1);
    const at = (p: Vec, g: number): Vec => [p[0] + g * side.x, p[1] + g * side.y, p[2] + g * side.z];
    const lines = order === 3 ? [[-1, 1], [0, 1], [1, 1]] : order === 2 ? [[-1, 1], [1, 1]] : [[-1, 1], [1, 0.4]];
    return lines.map(([g, o]) => ({ m: this.stick(at(a, g), at(b, g), 0.055, grey, opacity * o), a: at(a, g), b: at(b, g), r: 0.055 }));
  }
  arrow(from: Vec, v: Vec, color: number, r = 0.055, opacity = 1) {
    const l = Math.hypot(v[0], v[1], v[2]);
    if (l < 1e-3) return;
    const h = Math.min(0.32, l * 0.45);
    const u = V(v).normalize();
    const a = V(from);
    const neck = a.clone().add(u.clone().multiplyScalar(l - h));
    const thin = Math.min(1, l / 0.45);
    const s = new THREE.Mesh(this.cyl, this.material(color, opacity));
    this.place(s, a, neck, r * thin);
    const c = new THREE.Mesh(this.cone, this.material(color, opacity));
    const wide = r * 2.6 * thin;
    c.scale.set(wide, h, wide);
    c.quaternion.setFromUnitVectors(UP, u);
    c.position.copy(neck.add(u.multiplyScalar(h / 2)));
    this.world.add(s, c);
  }
  dashed(a: Vec, b: Vec, r: number, color: number) {
    const [p, q] = [V(a), V(b)];
    const n = Math.max(3, Math.round(p.distanceTo(q) / 0.34));
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.cyl, this.material(color));
      this.place(m, p.clone().lerp(q, (i + 0.15) / n), p.clone().lerp(q, (i + 0.75) / n), r);
      this.world.add(m);
    }
  }
  /** translucent flat polygon through the points (in order, convex) */
  polygon(pts: Vec[], color: number, opacity = 0.16) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.slice(2).flatMap((p, i) => [...pts[0], ...pts[i + 1], ...p]), 3));
    const m = new THREE.Mesh(g, this.material(color, opacity, true));
    m.userData.own = true;
    this.world.add(m);
  }
  /** translucent disc with a rim, normal n */
  disc(n: Vec, r: number, color: number, opacity = 0.16, c: Vec = [0, 0, 0]) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(n).normalize());
    const d = new THREE.Mesh(new THREE.CircleGeometry(r, 56), this.material(color, opacity, true));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 6, 72), this.material(color));
    for (const m of [d, rim]) {
      m.quaternion.copy(q);
      m.position.copy(V(c));
      m.userData.own = true;
      this.world.add(m);
    }
  }
  /** arc of radius r between the directions a and b at the origin */
  arc(a: Vec, b: Vec, r: number, color: number): Vec {
    const [u, w] = [V(a).normalize(), V(b).normalize()];
    const th = u.angleTo(w);
    let e = w.clone().sub(u.clone().multiplyScalar(u.dot(w)));
    if (e.length() < 1e-3) e = u.clone().cross(Math.abs(u.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0));
    e.normalize();
    const at = (f: number) => u.clone().multiplyScalar(r * Math.cos(f * th)).add(e.clone().multiplyScalar(r * Math.sin(f * th)));
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => at(i / 24)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.022, 6, false), this.material(color));
    m.userData.own = true;
    this.world.add(m);
    const mid = at(0.5).multiplyScalar(1.28);
    return [mid.x, mid.y, mid.z];
  }
  /** pear-shaped lone-pair domain from the origin along u, with two dots */
  lobe(u: Vec, len: number, color: number) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      pts.push(new THREE.Vector2(0.4 * len * Math.sin(Math.PI * f) * (0.35 + 0.65 * f), f * len));
    }
    const q = new THREE.Quaternion().setFromUnitVectors(UP, V(u).normalize());
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), this.material(color, 0.38, true));
    m.quaternion.copy(q);
    m.userData.own = true;
    this.world.add(m);
    for (const s of [1, -1]) {
      const p = new THREE.Vector3(0.11 * s, 0.68 * len, 0).applyQuaternion(q);
      this.ball([p.x, p.y, p.z], 0.06, 0x4a3fa0);
    }
  }
  label(text: string, p: Vec, o: LabelOptions = {}, parent: THREE.Object3D = this.world): THREE.Sprite {
    const { color = '#17202a', size = 0.36, background = true } = o;
    const c = document.createElement('canvas');
    const g = c.getContext('2d')!;
    const font = `600 48px ${FONT}`;
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width) + 28;
    c.height = 68;
    g.font = font;
    if (background) {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath();
      g.roundRect(1, 1, c.width - 2, c.height - 2, 16);
      g.fill();
    }
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + 3);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
    s.scale.set((size * c.width) / c.height, size, 1);
    s.position.copy(V(p));
    s.renderOrder = 10;
    parent.add(s);
    return s;
  }

  clear() {
    this.world.traverse((x) => {
      if (x instanceof THREE.Sprite) {
        x.material.map?.dispose();
        x.material.dispose();
      } else if (x instanceof THREE.Mesh && x.userData.own) x.geometry.dispose();
    });
    this.world.clear();
    this.invalidate();
  }
  destroy() {
    cancelAnimationFrame(this.raf);
    this.tick = null;
    this.ro.disconnect();
    this.clear();
    for (const g of [this.sphere, this.cyl, this.cone]) g.dispose();
    for (const m of this.mats.values()) m.dispose();
    this.mats.clear();
    this.renderer.dispose();
    this.cv.remove();
  }
}

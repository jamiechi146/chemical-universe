// Visualization type "molecule-3d": a rotatable ball-and-stick molecule with its stereocentre(s).
//   CIP priorities (1–4) and R/S are computed from the 3D coordinates (src/knowledge/cip.ts), never typed in.
//   Operations: mirror image (x → −x), exchange the substituents of priority 3 and 4, and look along the
//   bond from the centre to priority 4 from the opposite side; the curved arrow runs 1 → 2 → 3.
// Coordinates come from src/knowledge/molecules/molecules.generated.ts (OpenChemLib + MMFF94s).
import * as THREE from 'three';
import { ELEMENTS, Orbit } from '../../engine/viewer3d.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { branchLabel, checkMolecule3dData, mirror, stereocentres, swapBranches, type Centre, type Mol, type Molecule3dData } from '../cip.ts';
import { MOLECULES } from '../molecules/molecules.generated.ts';
import { MOLECULE_LIST } from '../molecules/list.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const ARROW = 0xc8372d;
const HOME = { target: [0, 0, 0] as [number, number, number], dir: [0.35, 0.45, 0.82] as [number, number, number], dist: 11 };

/** text sprite (canvas texture) */
function label(text: string, color: string, size = 0.55): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(255,255,255,0.88)';
  g.beginPath();
  g.arc(64, 64, 46, 0, 2 * Math.PI);
  g.fill();
  g.fillStyle = color;
  g.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  s.scale.setScalar(size);
  s.renderOrder = 10;
  return s;
}

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as Molecule3dData;
  const problems = checkMolecule3dData(data, Object.keys(MOLECULES));
  if (problems.length) throw new Error(problems.join('; '));
  const specs = data.molecules.map((id) => MOLECULE_LIST.find((m) => m.id === id)!);

  /* ---------- scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf7f9fb, 1);
  host.appendChild(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(5, 8, 10);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.45);
  fill.position.set(-8, -4, -6);
  scene.add(fill);
  const world = new THREE.Group();
  scene.add(world);
  let needs = true;
  const orbit = new Orbit(camera, cv, () => (needs = true));
  orbit.setHome(HOME);
  orbit.reset();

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

  const sphere = new THREE.SphereGeometry(1, 28, 20);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
  const mats = new Map<string, THREE.Material>();
  const mat = (el: string) => {
    if (!mats.has(el)) mats.set(el, new THREE.MeshPhongMaterial({ color: ELEMENTS[el]?.c ?? 0xff66cc, shininess: 50 }));
    return mats.get(el)!;
  };
  const bondMat = new THREE.MeshPhongMaterial({ color: 0x9aa4ae, shininess: 30 });
  const arrowMat = new THREE.MeshBasicMaterial({ color: ARROW });

  const clear = () => {
    for (const o of [...world.children]) {
      world.remove(o);
      o.traverse((x) => {
        if (x instanceof THREE.Sprite) {
          x.material.map?.dispose();
          x.material.dispose();
        } else if (x instanceof THREE.Mesh && x.geometry !== sphere && x.geometry !== cyl) x.geometry.dispose();
      });
    }
  };

  /* ---------- state ---------- */
  let v = { mol: specs[0].id, labels: true, look: false, mirror: false, swap: false };
  let mol: Mol = MOLECULES[v.mol];
  let centres: Centre[] = [];
  let swapOk = true;

  const constrain = (p: ParamValues): ParamValues => ({
    mol: specs.some((s) => s.id === p.mol) ? (p.mol as string) : specs[0].id,
    labels: p.labels !== false,
    look: p.look === true,
    mirror: p.mirror === true,
    swap: p.swap === true,
  });

  /** can substituents 3 and 4 be exchanged (not when they belong to the same ring)? */
  const canSwap = (id: string) => {
    const m = MOLECULES[id];
    const c = stereocentres(m)[0];
    if (!c) return false;
    const [b1, b2, b3, b4] = c.branches.map((b) => b.atom);
    return !!swapBranches(m, c.atom, b3, b4, [b1, b2]);
  };

  const params = (p: ParamValues): ParamSpec[] => [
    { id: 'mol', label: t('m3Mol'), type: 'select', options: specs.map((s) => ({ value: s.id, label: s.name })) },
    { id: 'labels', label: t('m3Labels'), type: 'toggle' },
    { id: 'look', label: t('m3Look'), type: 'toggle' },
    { id: 'mirror', label: t('m3Mirror'), type: 'action' },
    { id: 'swap', label: t('m3Swap'), type: 'action', disabled: !canSwap(constrain(p).mol as string) },
  ];

  const action = (id: string, p: ParamValues): ParamValues => {
    const c = constrain(p);
    if (id === 'mirror') return { ...c, mirror: !c.mirror };
    if (id === 'swap' && canSwap(c.mol as string)) return { ...c, swap: !c.swap };
    return c;
  };

  /** coordinates for the current state: base → (swap 3 ↔ 4) → (mirror) */
  const build = (): Mol => {
    let m = MOLECULES[v.mol];
    const c0 = stereocentres(m)[0];
    swapOk = false;
    if (c0) {
      const [b1, b2, b3, b4] = c0.branches.map((b) => b.atom);
      const sw = swapBranches(m, c0.atom, b3, b4, [b1, b2]);
      swapOk = !!sw;
      if (v.swap && sw) m = sw;
    }
    return v.mirror ? mirror(m) : m;
  };

  const vec = (i: number) => new THREE.Vector3(mol.atoms[i].x, mol.atoms[i].y, mol.atoms[i].z);

  const draw = () => {
    clear();
    // atoms
    mol.atoms.forEach((a, i) => {
      const s = new THREE.Mesh(sphere, mat(a.el));
      s.scale.setScalar((ELEMENTS[a.el]?.r ?? 0.4) * 0.9);
      s.position.copy(vec(i));
      world.add(s);
    });
    // bonds (double bonds as two parallel sticks)
    const up = new THREE.Vector3(0, 1, 0);
    for (const [a, b, o] of mol.bonds) {
      const pa = vec(a);
      const pb = vec(b);
      const d = pb.clone().sub(pa);
      const len = d.length();
      const q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize());
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q).multiplyScalar(0.11);
      const offsets = o === 2 ? [side, side.clone().negate()] : o === 3 ? [side.clone().multiplyScalar(1.4), new THREE.Vector3(), side.clone().multiplyScalar(-1.4)] : [new THREE.Vector3()];
      for (const off of offsets) {
        const c = new THREE.Mesh(cyl, bondMat);
        c.scale.set(o > 1 ? 0.06 : 0.09, len, o > 1 ? 0.06 : 0.09);
        c.quaternion.copy(q);
        c.position.copy(pa.clone().add(pb).multiplyScalar(0.5).add(off));
        world.add(c);
      }
    }
    if (!v.labels) return;
    for (const c of centres) {
      const P = vec(c.atom);
      // priorities next to the first atom of each branch
      for (const b of c.branches) {
        const pos = vec(b.atom);
        const out = pos.clone().sub(P).normalize().multiplyScalar(0.62);
        const s = label(String(b.rank), '#155e7a');
        s.position.copy(pos.clone().add(out));
        world.add(s);
      }
      const d = label(c.descriptor, '#c8372d', 0.62);
      // put the descriptor on the side opposite priority 4
      const u = P.clone().sub(vec(c.branches[3].atom)).normalize();
      d.position.copy(P.clone().add(u.clone().multiplyScalar(1.45)));
      world.add(d);
      // curved arrow 1 → 2 → 3 around the axis u, seen from the side opposite priority 4
      const ref = vec(c.branches[0].atom).sub(P);
      const e1 = ref.clone().sub(u.clone().multiplyScalar(ref.dot(u))).normalize();
      const e2 = u.clone().cross(e1);
      const angOf = (i: number) => {
        const w = vec(c.branches[i].atom).sub(P);
        return Math.atan2(w.dot(e2), w.dot(e1));
      };
      const norm = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const a2 = norm(angOf(1));
      const a3 = norm(angOf(2));
      // go from 1 (angle 0) through 2 to 3: positive sense if 2 comes before 3 that way
      const sense = a2 < a3 ? 1 : -1;
      const end = sense > 0 ? a3 : a3 - 2 * Math.PI;
      const R = 0.72;
      const centre = P.clone().add(u.clone().multiplyScalar(0.75));
      const pts: THREE.Vector3[] = [];
      const N = 40;
      for (let i = 0; i <= N; i++) {
        const a = (end * i) / N * 0.92 + end * 0.04;
        pts.push(centre.clone().add(e1.clone().multiplyScalar(R * Math.cos(a))).add(e2.clone().multiplyScalar(R * Math.sin(a))));
      }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.028, 8, false), arrowMat);
      world.add(tube);
      const tip = pts[pts.length - 1];
      const dir = tip.clone().sub(pts[pts.length - 3]).normalize();
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 14), arrowMat);
      head.quaternion.setFromUnitVectors(up, dir);
      head.position.copy(tip.clone().add(dir.multiplyScalar(0.08)));
      world.add(head);
    }
  };

  const view = () => {
    const c = centres[0];
    if (c) {
      // look along the bond centre → priority 4 from the far side; by default tilt that view by 40° so
      // that all four substituents and the curved arrow are visible
      const P = vec(c.atom);
      const u = P.clone().sub(vec(c.branches[3].atom)).normalize();
      let perp = u.clone().cross(new THREE.Vector3(0, 1, 0));
      if (perp.length() < 0.2) perp = u.clone().cross(new THREE.Vector3(1, 0, 0));
      perp.normalize();
      const tilt = v.look ? 0 : (40 * Math.PI) / 180;
      const d = u.clone().multiplyScalar(Math.cos(tilt)).add(perp.multiplyScalar(Math.sin(tilt)));
      // camera distance from the size of the molecule around the centre
      const ext = Math.max(...mol.atoms.map((a) => Math.hypot(a.x - P.x, a.y - P.y, a.z - P.z)));
      orbit.setHome({ target: [P.x, P.y, P.z], dir: [d.x, d.y, d.z], dist: Math.max(8, 3.6 * ext) });
    } else orbit.setHome(HOME);
    orbit.reset();
  };

  const sideTable = () => {
    const c = centres[0];
    if (!c) {
      side.innerHTML = `<p>${esc(t('m3NoCentre'))}</p>`;
      return;
    }
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('m3ColRank'))}</th><th>${esc(t('m3ColBranch'))}</th></tr></thead><tbody>${c.branches
      .map((b) => `<tr><td>${b.rank}</td><td>${esc(branchLabel(mol, b))}</td></tr>`)
      .join('')}</tbody></table><p class="kfig">${esc(t('m3Sphere', { list: c.decidedAt.map((s, i) => `${i + 1} > ${i + 2}: ${s}`).join(t('listSep')) }))}</p>`;
  };

  let lastKey = '';
  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    mol = build();
    centres = stereocentres(mol);
    draw();
    sideTable();
    const key = `${v.mol}|${v.look}|${v.mirror}|${v.swap}`;
    if (key !== lastKey) view();
    lastKey = key;
    cv.setAttribute('aria-label', t('m3Aria', { name: specs.find((s) => s.id === v.mol)!.name, d: centres.map((c) => c.descriptor).join(', ') || '—' }));
    needs = true;
  };

  const conclusion = () => {
    const spec = specs.find((s) => s.id === v.mol)!;
    const c = centres[0];
    if (!c) return t('m3NoCentre');
    const parts = [
      t('m3Summary', { name: spec.name, d: c.descriptor, order: c.branches.map((b) => branchLabel(mol, b)).join(' > ') }),
      t('m3Rule'),
      t(c.descriptor === 'R' ? 'm3IsR' : 'm3IsS'),
    ];
    if (v.mirror || v.swap) parts.push(t(v.mirror && v.swap ? 'm3Both' : v.mirror ? 'm3AfterMirror' : 'm3AfterSwap'));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    action,
    conclusion,
    legend: () => `<div>${t('m3LegendRank')}</div><div><span class="sw" style="background:#c8372d"></span>${t('m3LegendArrow')}</div><div>${t('m3LegendCpk')}</div>`,
    canvas: () => {
      renderer.render(scene, camera);
      return cv;
    },
    debug: () => ({
      mol: v.mol,
      atoms: mol.atoms.length,
      centres: centres.map((c) => ({ atom: c.atom, descriptor: c.descriptor, ranks: c.branches.map((b) => mol.atoms[b.atom].el) })),
      mirror: v.mirror,
      swap: v.swap,
      swapOk,
      sprites: world.children.filter((o) => o instanceof THREE.Sprite).length,
    }),
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      clear();
      sphere.dispose();
      cyl.dispose();
      for (const m of mats.values()) m.dispose();
      bondMat.dispose();
      arrowMat.dispose();
      renderer.dispose();
      cv.remove();
      side.innerHTML = '';
    },
  };
}

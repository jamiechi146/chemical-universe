// Visualization type "molecule-3d": a rotatable ball-and-stick molecule with its stereocentre(s).
//   CIP priorities (1–4) and R/S are computed from the 3D coordinates (src/knowledge/cip.ts), never typed in.
//   Operations: mirror image (x → −x), exchange the substituents of priority 3 and 4, and look along the
//   bond from the centre to priority 4 from the opposite side; the curved arrow runs 1 → 2 → 3.
// The modes 'vsepr' and 'dipoles' (inorganic items) are in central-atom.ts.
// Coordinates come from src/knowledge/molecules/molecules.generated.ts (OpenChemLib + MMFF94s).
import * as THREE from 'three';
import { ELEMENTS, Orbit } from '../../engine/viewer3d.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { addToFace, branchAtoms, branchLabel, checkMolecule3dData, groupLabel as groupLabelFn, prochiralCentres, trigonalCentres, fischer, invertCentre, invertSmiles, mirror, newman, rotateBack, stereocentres, swapBranches, type Centre, type Mol, type Molecule3dData } from '../cip.ts';
import { loadOCL } from '../../chem/structure.ts';
import { MOLECULES } from '../molecules/molecules.generated.ts';
import { MOLECULE_LIST } from '../molecules/list.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { mountDipoles, mountVsepr } from './central-atom.ts';
import { mountComplex } from './complex-3d.ts';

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
  g.font = `bold ${text.length > 2 ? 34 : 64}px "Segoe UI", system-ui, sans-serif`;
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
  // modes round a central atom (VSEPR, bond dipoles) have their own data and controls
  const own = (item.data as { mode?: string } | undefined)?.mode;
  if (own === 'vsepr') return mountVsepr(host, side, item);
  if (own === 'dipoles') return mountDipoles(host, side, item);
  if (own?.startsWith('coord-')) return mountComplex(host, side, item);
  const data = item.data as Molecule3dData;
  const problems = checkMolecule3dData(data, Object.keys(MOLECULES));
  if (problems.length) throw new Error(problems.join('; '));
  const specs = data.molecules.map((id) => MOLECULE_LIST.find((m) => m.id === id)!);
  const mode = data.mode ?? 'cip';
  const specOf = (id: string) => specs.find((s) => s.id === id) ?? specs[0];
  /** stereocentres of the stored molecule, in atom order */
  const baseCentres = (id: string) => stereocentres(MOLECULES[id]).map((c) => c.atom);
  const viewsOf = (id: string) => ['3d', 'wedge', ...(specOf(id).newman ? ['newman'] : []), ...(specOf(id).fischer ? ['fischer'] : [])];

  /* ---------- scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf7f9fb, 1);
  host.appendChild(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  // 2D drawings (wedge-and-dash, Newman, Fischer) on a canvas laid over the 3D view
  const cv2 = document.createElement('canvas');
  cv2.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:default';
  cv2.setAttribute('role', 'img');
  cv2.tabIndex = 0;
  cv2.hidden = true;
  host.appendChild(cv2);
  const g2 = cv2.getContext('2d')!;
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
  const planeMat = new THREE.MeshBasicMaterial({ color: 0x155e7a, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });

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
  let v = { mol: specs[0].id, labels: true, look: false, mirror: false, swap: false, inv: 0, view: '3d', rot: 0, add: '' };
  /** results from OpenChemLib (isomers mode): relation to the starting isomer, meso, number of stereoisomers */
  let iso: { relation: string; meso: boolean; count: number } | null = null;
  let wedgeImg: HTMLImageElement | null = null;
  let wedgeKey = '';
  let mol: Mol = MOLECULES[v.mol];
  let centres: Centre[] = [];
  let swapOk = true;

  const constrain = (p: ParamValues): ParamValues => {
    const mol = specs.some((s) => s.id === p.mol) ? (p.mol as string) : specs[0].id;
    const n = baseCentres(mol).length;
    const inv = typeof p.inv === 'number' && Number.isFinite(p.inv) ? Math.max(0, Math.min((1 << n) - 1, Math.round(p.inv))) : 0;
    const views = viewsOf(mol);
    const rot = typeof p.rot === 'number' && Number.isFinite(p.rot) ? Math.max(0, Math.min(360, p.rot)) : 0;
    return {
      mol,
      labels: p.labels !== false,
      look: p.look === true,
      mirror: p.mirror === true,
      swap: p.swap === true,
      inv,
      view: views.includes(p.view as string) ? (p.view as string) : '3d',
      rot,
      add: p.add === 'Re' || p.add === 'Si' ? (p.add as string) : '',
    };
  };

  /** can substituents 3 and 4 be exchanged (not when they belong to the same ring)? */
  const canSwap = (id: string) => {
    const m = MOLECULES[id];
    const c = stereocentres(m)[0];
    if (!c) return false;
    const [b1, b2, b3, b4] = c.branches.map((b) => b.atom);
    return !!swapBranches(m, c.atom, b3, b4, [b1, b2]);
  };

  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const molSel: ParamSpec = { id: 'mol', label: t('m3Mol'), type: 'select', options: specs.map((s) => ({ value: s.id, label: s.name })) };
    if (mode === 'isomers')
      return [
        molSel,
        { id: 'labels', label: t('m3Labels'), type: 'toggle' },
        ...baseCentres(c.mol as string).map((_, i) => ({ id: `inv${i}`, label: t('m3Invert', { i: i + 1 }), type: 'action' as const })),
        { id: 'mirror', label: t('m3Mirror'), type: 'action' },
      ];
    if (mode === 'prochiral') {
      const hasTrig = trigonalCentres(MOLECULES[c.mol as string]).length > 0;
      return [
        molSel,
        { id: 'labels', label: t('m3FaceLabels'), type: 'toggle' },
        { id: 'addRe', label: t('m3AddRe'), type: 'action', disabled: !hasTrig },
        { id: 'addSi', label: t('m3AddSi'), type: 'action', disabled: !hasTrig },
      ];
    }
    if (mode === 'projections')
      return [
        molSel,
        { id: 'view', label: t('m3View'), type: 'select', options: viewsOf(c.mol as string).map((x) => ({ value: x, label: t(`m3View_${x}` as 'm3View_3d') })) },
        ...(specOf(c.mol as string).newman ? [{ id: 'rot', label: t('m3Rot'), type: 'range' as const, min: 0, max: 360, step: 5 }] : []),
        { id: 'labels', label: t('m3Labels'), type: 'toggle' },
        { id: 'mirror', label: t('m3Mirror'), type: 'action' },
      ];
    return [
      molSel,
      { id: 'labels', label: t('m3Labels'), type: 'toggle' },
      { id: 'look', label: t('m3Look'), type: 'toggle' },
      { id: 'mirror', label: t('m3Mirror'), type: 'action' },
      { id: 'swap', label: t('m3Swap'), type: 'action', disabled: !canSwap(c.mol as string) },
    ];
  };

  const action = (id: string, p: ParamValues): ParamValues => {
    const c = constrain(p);
    if (id === 'mirror') return { ...c, mirror: !c.mirror };
    if (id === 'swap' && canSwap(c.mol as string)) return { ...c, swap: !c.swap };
    if (id === 'addRe' || id === 'addSi') {
      const f = id === 'addRe' ? 'Re' : 'Si';
      return { ...c, add: c.add === f ? '' : f };
    }
    const m = id.match(/^inv(\d+)$/);
    if (m) return { ...c, inv: (c.inv as number) ^ (1 << Number(m[1])) };
    return c;
  };

  /** centres (atom indices of the stored molecule) whose configuration differs from the stored molecule */
  const flipped = () => {
    const all = baseCentres(v.mol);
    return all.filter((_, i) => Boolean(v.inv & (1 << i)) !== v.mirror);
  };

  /** coordinates for the current state: base → (swap 3 ↔ 4 | inverted centres | rotation about the Newman bond) → (mirror) */
  const build = (): Mol => {
    let m = MOLECULES[v.mol];
    if (mode === 'prochiral') {
      const tc = trigonalCentres(m)[0];
      return v.add && tc ? addToFace(m, tc, v.add as 'Re' | 'Si') : m;
    }
    if (mode !== 'cip') {
      const all = baseCentres(v.mol);
      all.forEach((a, i) => {
        if (!(v.inv & (1 << i))) return;
        const r = invertCentre(m, a, all.filter((x) => x !== a));
        if (r) m = r;
      });
      const nm = specOf(v.mol).newman;
      if (nm && v.rot) m = rotateBack(m, nm[0], nm[1], (v.rot * Math.PI) / 180);
      return v.mirror ? mirror(m) : m;
    }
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
    if (mode === 'prochiral') {
      for (const tc of trigonalCentres(mol)) {
        const P = vec(tc.atom);
        const n = new THREE.Vector3(...tc.re);
        for (const [f, sgn, col] of [['Re', 1, '#155e7a'], ['Si', -1, '#8a5a00']] as const) {
          const s2 = label(f, col, 0.7);
          s2.position.copy(P.clone().add(n.clone().multiplyScalar(1.5 * sgn)));
          world.add(s2);
        }
        // the trigonal plane as a translucent disc
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), planeMat);
        disc.position.copy(P);
        disc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        world.add(disc);
        tc.ranked.forEach((a, i) => {
          const pos = vec(a);
          const s2 = label(String(i + 1), '#155e7a', 0.45);
          s2.position.copy(pos.clone().add(pos.clone().sub(P).normalize().multiplyScalar(0.55)));
          world.add(s2);
        });
      }
      for (const pc of prochiralCentres(mol)) {
        const P = vec(pc.atom);
        for (const [h, txt] of [[pc.proR, 'pro-R'], [pc.proS, 'pro-S']] as const) {
          const pos = vec(h);
          const s2 = label(txt, '#c8372d', 0.62);
          s2.position.copy(pos.clone().add(pos.clone().sub(P).normalize().multiplyScalar(0.55)));
          world.add(s2);
        }
      }
    }
    for (const c of centres) {
      const P = vec(c.atom);
      // priorities next to the first atom of each branch (the isomers page shows only R/S, to stay legible)
      for (const b of mode === 'isomers' || mode === 'prochiral' ? [] : c.branches) {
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
      if (mode === 'isomers' || mode === 'prochiral') continue;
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

  /* ---------- 2D drawings ---------- */
  const prep2d = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(320, host.clientWidth || 640);
    const H = Math.max(320, host.clientHeight || 480);
    if (cv2.width !== Math.round(W * dpr) || cv2.height !== Math.round(H * dpr)) {
      cv2.width = Math.round(W * dpr);
      cv2.height = Math.round(H * dpr);
    }
    g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    g2.fillStyle = '#f7f9fb';
    g2.fillRect(0, 0, W, H);
    g2.textBaseline = 'middle';
    g2.textAlign = 'center';
    g2.font = '15px "Segoe UI", system-ui, sans-serif';
    return { W, H };
  };
  const text = (s2: string, x: number, y: number, color = '#17202a') => {
    g2.fillStyle = color;
    g2.fillText(s2, x, y);
  };
  /** conformation of the Newman bond: dihedral between the largest substituents on the two atoms */
  const conformation = () => {
    const nm = specOf(v.mol).newman;
    if (!nm) return null;
    const n = newman(mol, nm[0], nm[1]);
    const size = (from: number, a: number) => (mol.atoms[a].el === 'H' ? 0 : branchAtoms(mol, from, a)?.length ?? 0);
    const f = [...n.front].sort((p, q) => size(nm[0], q.atom) - size(nm[0], p.atom))[0];
    const b = [...n.back].sort((p, q) => size(nm[1], q.atom) - size(nm[1], p.atom))[0];
    let d = Math.abs(((f.angle - b.angle) * 180) / Math.PI) % 360;
    if (d > 180) d = 360 - d;
    const name = d < 15 ? 'synEclipsed' : Math.abs(d - 60) < 15 ? 'gauche' : Math.abs(d - 120) < 15 ? 'eclipsed' : d > 165 ? 'anti' : 'between';
    return { n, d, name, f: f.label, b: b.label };
  };
  const drawNewman = () => {
    const { W, H } = prep2d();
    const c = conformation();
    if (!c) return;
    const cx = W / 2;
    const cy = H / 2 + 10;
    const R = Math.min(W, H) * 0.16;
    const L = R * 1.9;
    // back atom: circle, bonds from its edge
    g2.strokeStyle = '#5a6673';
    g2.lineWidth = 2;
    for (const s2 of c.n.back) {
      const [sx, sy] = [Math.sin(s2.angle), -Math.cos(s2.angle)];
      g2.beginPath();
      g2.moveTo(cx + sx * R, cy + sy * R);
      g2.lineTo(cx + sx * L, cy + sy * L);
      g2.stroke();
      text(s2.label, cx + sx * (L + 22), cy + sy * (L + 18), '#5a6673');
    }
    g2.fillStyle = '#f7f9fb';
    g2.beginPath();
    g2.arc(cx, cy, R, 0, 2 * Math.PI);
    g2.fill();
    g2.stroke();
    // front atom: bonds meet at the centre
    g2.strokeStyle = '#17202a';
    g2.lineWidth = 2.6;
    for (const s2 of c.n.front) {
      const [sx, sy] = [Math.sin(s2.angle), -Math.cos(s2.angle)];
      g2.beginPath();
      g2.moveTo(cx, cy);
      g2.lineTo(cx + sx * L * 0.92, cy + sy * L * 0.92);
      g2.stroke();
      text(s2.label, cx + sx * (L * 0.92 + 22), cy + sy * (L * 0.92 + 18));
    }
    g2.font = '13px "Segoe UI", system-ui, sans-serif';
    text(t('m3NewmanCaption', { d: c.d.toFixed(0), name: t(`m3Conf_${c.name}` as 'm3Conf_anti') }), cx, H - 70, '#5a6673');
  };
  const drawFischer = () => {
    const { W, H } = prep2d();
    const chain = specOf(v.mol).fischer;
    if (!chain) return;
    const rows = fischer(mol, chain);
    const step = Math.min(110, (H - 220) / Math.max(1, rows.length));
    const cx = W / 2;
    const y0 = H / 2 - (step * (rows.length - 1)) / 2;
    const arm = Math.min(110, W * 0.14);
    g2.strokeStyle = '#17202a';
    g2.lineWidth = 2.4;
    g2.beginPath();
    g2.moveTo(cx, y0 - step * 0.75);
    g2.lineTo(cx, y0 + step * (rows.length - 1) + step * 0.75);
    g2.stroke();
    text(groupLabelOf(chain[1], chain[0]), cx, y0 - step * 0.75 - 18);
    text(groupLabelOf(chain[chain.length - 2], chain[chain.length - 1]), cx, y0 + step * (rows.length - 1) + step * 0.75 + 18);
    const desc = new Map(centres.map((c2) => [c2.atom, c2.descriptor]));
    rows.forEach((r, i) => {
      const y = y0 + i * step;
      g2.beginPath();
      g2.moveTo(cx - arm, y);
      g2.lineTo(cx + arm, y);
      g2.stroke();
      g2.textAlign = 'right';
      text(r.left, cx - arm - 8, y);
      g2.textAlign = 'left';
      text(r.right, cx + arm + 8, y);
      g2.textAlign = 'center';
      const d = desc.get(r.atom);
      if (v.labels && d) {
        g2.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
        text(d, cx + 14, y - 14, '#c8372d');
        g2.font = '15px "Segoe UI", system-ui, sans-serif';
      }
    });
    g2.font = '13px "Segoe UI", system-ui, sans-serif';
    text(t('m3FischerCaption'), cx, H - 70, '#5a6673');
  };
  const groupLabelOf = (from: number, a: number) => groupLabelFn(mol, from, a);
  const drawWedge = () => {
    const { W, H } = prep2d();
    if (wedgeImg) {
      const s2 = Math.min((W - 80) / wedgeImg.width, (H - 220) / wedgeImg.height, 2.2);
      const w = wedgeImg.width * s2;
      const h = wedgeImg.height * s2;
      g2.drawImage(wedgeImg, (W - w) / 2, (H - h) / 2, w, h);
    }
    g2.font = '13px "Segoe UI", system-ui, sans-serif';
    text(t('m3WedgeCaption'), W / 2, H - 70, '#5a6673');
  };
  const currentSmiles = () => invertSmiles(specOf(v.mol).smiles, flipped());
  const loadWedge = async () => {
    const smi = currentSmiles();
    if (smi === wedgeKey && wedgeImg) return;
    wedgeKey = smi;
    const OCL = await loadOCL();
    const m = OCL.Molecule.fromSmiles(smi);
    m.inventCoordinates();
    const svg = m.toSVG(360, 260, undefined, { autoCrop: true, autoCropMargin: 14, suppressChiralText: true });
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await im.decode().catch(() => undefined);
    if (wedgeKey === smi) wedgeImg = im;
  };
  /** isomers mode: compare ID codes (OpenChemLib, stereo included) */
  const analyse = async () => {
    const OCL = await loadOCL();
    const sp = specOf(v.mol);
    const all = baseCentres(v.mol);
    const id = (smi: string) => OCL.Molecule.fromSmiles(smi).getIDCode();
    const cur = id(currentSmiles());
    const start = id(sp.smiles);
    const enant = id(invertSmiles(sp.smiles, all));
    const mirrorCur = id(invertSmiles(currentSmiles(), all));
    const distinct = new Set<string>();
    for (let k = 0; k < 1 << all.length; k++) distinct.add(id(invertSmiles(sp.smiles, all.filter((_, i) => k & (1 << i)))));
    iso = {
      relation: cur === start ? 'identical' : cur === enant ? 'enantiomer' : 'diastereomer',
      meso: all.length > 0 && cur === mirrorCur,
      count: distinct.size,
    };
  };

  const view = () => {
    const tc0 = mode === 'prochiral' && !v.add ? trigonalCentres(mol)[0] : undefined;
    if (tc0) {
      const P = vec(tc0.atom);
      const n = new THREE.Vector3(...tc0.re);
      let perp = n.clone().cross(new THREE.Vector3(0, 1, 0));
      if (perp.length() < 0.2) perp = n.clone().cross(new THREE.Vector3(1, 0, 0));
      const d = n.clone().multiplyScalar(Math.cos(0.6)).add(perp.normalize().multiplyScalar(Math.sin(0.6)));
      orbit.setHome({ target: [P.x, P.y, P.z], dir: [d.x, d.y, d.z], dist: 11 });
      orbit.reset();
      return;
    }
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
    if (mode === 'prochiral') {
      const tc = trigonalCentres(mol);
      const pc = prochiralCentres(mol);
      const rows = [
        ...tc.map((x) => `<tr><td>${esc(mol.atoms[x.atom].el)}</td><td>${esc(x.ranked.map((a) => groupLabelFn(mol, x.atom, a)).join(' > '))}</td><td>Re / Si</td></tr>`),
        ...pc.map((x) => `<tr><td>${esc(mol.atoms[x.atom].el)}H₂</td><td>—</td><td>pro-R / pro-S</td></tr>`),
        ...centres.map((x) => `<tr><td>${esc(mol.atoms[x.atom].el)}*</td><td>${esc(x.branches.map((b) => groupLabelFn(mol, x.atom, b.atom)).join(' > '))}</td><td>${x.descriptor}</td></tr>`),
      ].join('');
      side.innerHTML = rows ? `<table class="ktab"><tbody>${rows}</tbody></table>` : `<p>${esc(t('m3NoProchiral'))}</p>`;
      return;
    }
    if (mode !== 'cip') {
      const rows = centres.map((c2, i) => `<tr><td>${i + 1}</td><td>${c2.descriptor}</td><td>${esc(c2.branches.map((b) => groupLabelFn(mol, c2.atom, b.atom)).join(' > '))}</td></tr>`).join('');
      side.innerHTML = centres.length
        ? `<table class="ktab"><thead><tr><th>#</th><th>R/S</th><th>${esc(t('m3ColRank'))}</th></tr></thead><tbody>${rows}</tbody></table>${
            mode === 'isomers' && iso ? `<p class="kfig">${esc(t('m3IsoCount', { n: iso.count, c: centres.length }))}</p>` : ''
          }`
        : `<p>${esc(t('m3NoCentre'))}</p>`;
      return;
    }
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
    if (mode === 'isomers') await analyse();
    draw();
    sideTable();
    const key = `${v.mol}|${v.look}|${v.mirror}|${v.swap}|${v.inv}|${v.add}`;
    if (key !== lastKey) view();
    lastKey = key;
    const twoD = mode === 'projections' && v.view !== '3d';
    cv2.hidden = !twoD;
    cv.style.visibility = twoD ? 'hidden' : '';
    if (twoD) {
      if (v.view === 'wedge') {
        await loadWedge();
        drawWedge();
      } else if (v.view === 'newman') drawNewman();
      else drawFischer();
    }
    cv.setAttribute('aria-label', t('m3Aria', { name: specs.find((s) => s.id === v.mol)!.name, d: centres.map((c) => c.descriptor).join(', ') || '—' }));
    needs = true;
  };

  const descList = () => centres.map((c2, i) => `${i + 1}: ${c2.descriptor}`).join(t('listSep'));
  const conclusion = () => {
    const spec = specs.find((s) => s.id === v.mol)!;
    if (mode === 'prochiral') {
      const parts: string[] = [];
      if (v.add) {
        const c2 = centres[0];
        parts.push(c2 ? t('m3AddResult', { face: v.add, name: spec.name, d: c2.descriptor }) : t('m3AddNone', { face: v.add, name: spec.name }));
        if (c2) parts.push(t('m3AddWhy'));
      } else {
        const base = MOLECULES[v.mol];
        for (const tc of trigonalCentres(base)) parts.push(t('m3TrigLine', { name: spec.name, order: tc.ranked.map((a) => groupLabelFn(base, tc.atom, a)).join(' → ') }));
        if (prochiralCentres(base).length) parts.push(t('m3ProLine', { name: spec.name }));
        if (!parts.length) parts.push(t('m3NoProchiral'));
      }
      return parts.join(' ');
    }
    if (mode === 'isomers') {
      if (!centres.length || !iso) return t('m3NoCentre');
      const parts = [t('m3IsoSummary', { name: spec.name, list: descList() })];
      parts.push(t(`m3Rel_${iso.relation}` as 'm3Rel_identical'));
      if (iso.meso) parts.push(t('m3Meso'));
      parts.push(t('m3IsoCount', { n: iso.count, c: centres.length }));
      return parts.join(' ');
    }
    if (mode === 'projections') {
      const parts = [centres.length ? t('m3ProjSummary', { name: spec.name, list: descList() }) : t('m3ProjNone', { name: spec.name })];
      if (v.view === 'newman' || v.view === '3d') {
        const c2 = conformation();
        if (c2) parts.push(t('m3ConfLine', { f: c2.f, b: c2.b, d: c2.d.toFixed(0), name: t(`m3Conf_${c2.name}` as 'm3Conf_anti') }));
      }
      if (v.view === 'fischer') parts.push(t('m3FischerRule'));
      if (v.view === 'wedge') parts.push(t('m3WedgeRule'));
      if (v.view === 'newman') parts.push(t('m3NewmanRule'));
      if (v.rot) parts.push(t('m3RotSame'));
      return parts.join(' ');
    }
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
    legend: () =>
      mode === 'cip'
        ? `<div>${t('m3LegendRank')}</div><div><span class="sw" style="background:#c8372d"></span>${t('m3LegendArrow')}</div><div>${t('m3LegendCpk')}</div>`
        : `<div>${t('m3LegendCpk')}</div>`,
    canvas: () => {
      if (!cv2.hidden) return cv2;
      renderer.render(scene, camera);
      return cv;
    },
    debug: () => ({
      mol: v.mol,
      mode,
      inv: v.inv,
      view: v.view,
      rot: v.rot,
      relation: iso?.relation ?? '',
      meso: iso?.meso ?? false,
      isomers: iso?.count ?? 0,
      fischer: mode === 'projections' && specOf(v.mol).fischer ? fischer(mol, specOf(v.mol).fischer!).map((r) => [r.left, r.right]) : [],
      dihedral: conformation()?.d ?? -1,
      wedge: !!wedgeImg,
      add: v.add,
      trigonal: trigonalCentres(mol).map((x) => x.atom),
      proR: prochiralCentres(mol).map((x) => x.proR),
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
      planeMat.dispose();
      renderer.dispose();
      cv.remove();
      cv2.remove();
      side.innerHTML = '';
    },
  };
}

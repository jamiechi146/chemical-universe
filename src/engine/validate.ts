// Structural validation of reaction data (run by `npm run validate`).
// It checks bookkeeping only; mechanism, stereochemistry and orbital phases still need human review.
import type { LinkDef, Reaction } from './types.ts';
import { compile, formalOf, specialWeight, variantKeys } from './compile.ts';
import { vdot, vnorm, vsub } from './geom.ts';
import { spinPossible } from './dlevels.ts';

/** valence electrons for formal-charge bookkeeping; metals are deliberately absent (skipped) */
export const VALENCE: Record<string, number> = { H: 1, D: 1, B: 3, C: 4, N: 5, O: 6, F: 7, Si: 4, P: 5, S: 6, Cl: 7, Br: 7, I: 7, Al: 3, Sb: 5, Xe: 8, e: 0 };
/** group number of the transition metals = valence electrons of the free atom (d count = group − oxidation state) */
export const D_GROUP: Record<string, number> = { Ti: 4, V: 5, Cr: 6, Mn: 7, Fe: 8, Co: 9, Ni: 10, Cu: 11, Zn: 12, Zr: 4, Mo: 6, Ru: 8, Rh: 9, Pd: 10, Ag: 11, Lu: 3, Ta: 5, W: 6, Os: 8, Ir: 9, Pt: 10, Hg: 12 };
const SECOND_ROW = new Set(['B', 'C', 'N', 'O', 'F']);

/** jumps to another subject are written "<subject>/<reaction id>" */
export interface CatalogRef {
  id: string;
  module: string;
}

export function validateReaction(rx: Reaction, opts: { module: string; file: string; catalog: CatalogRef[]; jumpTargets?: Set<string> }): string[] {
  const out: string[] = [];
  const err = (m: string) => out.push(`${opts.module}/${opts.file}: ${m}`);
  const catIds = new Map(opts.catalog.map((c) => [c.id, c.module]));

  // required fields
  const req: (keyof Reaction)[] = ['id', 'module', 'equation', 'netCharge', 'view', 'atoms', 'bonds', 'lps', 'orbitals', 'arrows', 'keyframes', 'profile', 'factors', 'caveats'];
  req.forEach((k) => {
    if (rx[k] === undefined || rx[k] === null) err(`缺少必填字段 ${String(k)}`);
  });
  if (rx.id !== opts.file) err(`id "${rx.id}" 与文件名不一致`);
  if (rx.module !== opts.module) err(`module "${rx.module}" 与目录不一致`);
  if (catIds.get(rx.id) !== opts.module) err(`目录中找不到 ${opts.module}/${rx.id}`);
  if (!rx.factors || rx.factors.length < 2 || rx.factors.length > 4) err(`影响因素应为 2–4 个，实际 ${rx.factors?.length}`);

  // factors: jumps and variants resolve
  const keys = variantKeys(rx);
  rx.factors?.forEach((F) => {
    // the default condition is the profile itself; a shift there would draw it against its own dashed copy
    if (Object.values(F.options[F.def ?? 0]?.dE ?? {}).some((v) => v)) err(`影响因素「${F.label}」的默认选项不应改变能量（dE），请直接写进能量图`);
    if (!F.options.length) err(`因素 ${F.id} 没有选项`);
    F.options.forEach((o) => {
      if (o.jump && !catIds.has(o.jump) && !opts.jumpTargets?.has(o.jump)) err(`因素 ${F.id} 的跳转目标 ${o.jump} 不在目录中`);
      if (o.variant && !rx.variants?.[o.variant]) err(`因素 ${F.id} 引用了不存在的变体 ${o.variant}`);
    });
  });

  for (const v of keys) {
    const tag = v ? `[${v}] ` : '';
    let C;
    try {
      C = compile(rx, v);
    } catch (e) {
      err(tag + (e as Error).message);
      continue;
    }
    const R = C.rx;
    const K = C.K;
    const atomEl = new Map(R.atoms.map((a) => [a.id, a.el]));
    const centerAtoms = new Set(Object.values(R.centers ?? {}).flat());
    // a bond drawn toward a named centre ("@name") needs that centre (otherwise the renderer throws)
    R.bonds.forEach((b) => {
      if (b.ref?.startsWith('@') && b.ref !== '@center' && !(R.centers ?? {})[b.ref.slice(1)]) err(tag + `键 ${b.a}-${b.b} 的 ref ${b.ref} 没有对应的 centers.${b.ref.slice(1)}`);
    });

    if (K.length < 2) err(tag + '关键帧少于 2 个');
    if (K[0]?.ep !== 0 || K[K.length - 1]?.ep !== 1) err(tag + '第一帧 ep 应为 0，最后一帧 ep 应为 1');
    K.forEach((k, i) => {
      if (i && k.ep < K[i - 1].ep) err(tag + `关键帧 ${i + 1} 的 ep 小于上一帧`);
      if (!k.src.title || !k.src.text) err(tag + `关键帧 ${i + 1} 缺少标题或说明`);
    });
    if (!R.keyframes.some((k) => k.orbs?.length && k.orb)) err(tag + '没有任何关键帧同时给出轨道和轨道说明');
    const usedArrows = new Set(R.keyframes.flatMap((k) => k.arrows ?? []));
    if (!usedArrows.size) err(tag + '没有任何弯箭头');

    // curved arrows: from lone pair or bond, to atom or bond
    R.arrows.forEach((a) => {
      const fromKinds = [a.from.lp !== undefined, a.from.bond !== undefined].filter(Boolean).length;
      const toKinds = [a.to.atom !== undefined, a.to.bond !== undefined].filter(Boolean).length;
      if (fromKinds !== 1) err(tag + `箭头 ${a.id} 的起点必须是孤对电子或键`);
      if (toKinds !== 1) err(tag + `箭头 ${a.id} 的终点必须是原子或键`);
      if (a.from.lp !== undefined && !(a.from.lp in C.lpIdx)) err(tag + `箭头 ${a.id} 的起点孤对 ${a.from.lp} 不存在`);
      [a.from.bond, a.to.bond].forEach((b) => {
        if (b && !(b[0] in C.idx && b[1] in C.idx)) err(tag + `箭头 ${a.id} 引用了不存在的原子`);
      });
      if (a.to.atom !== undefined && !(a.to.atom in C.idx)) err(tag + `箭头 ${a.id} 的终点原子不存在`);
      // a two-electron (full) arrow cannot start from a single electron; a fish-hook may start from a
      // single electron or move one electron of a lone pair (e.g. homolysis / SET-type steps)
      if (!a.half && a.from.lp !== undefined) {
        const lp = R.lps[C.lpIdx[a.from.lp]];
        if (lp && lp.e === 1) err(tag + `双电子箭头 ${a.id} 不能从单电子出发（应改用鱼钩箭头）`);
      }
    });
    R.orbitals.forEach((o) =>
      o.lobes.forEach((l) => {
        [l.at, l.toward, l.away, ...(l.between ?? []), ...(l.par ?? []), ...(l.perp ?? [])].forEach((id) => {
          if (id && id[0] !== '@' && !(id in C.idx)) err(tag + `轨道 ${o.id} 引用了不存在的原子 ${id}`);
        });
      }),
    );

    for (const id of [...(R.spectators ?? []), ...(R.ionic ?? []), ...Object.keys(R.truncated ?? {}), ...(R.fields ?? []).flatMap((F) => [F.metal, F.z, F.x ?? F.z, ...F.ligands.map((l) => l.a)])]) if (!(id in C.idx)) err(tag + `spectators / truncated / fields 引用了不存在的原子 ${id}`);
    // three-centre bonds: two defined bonds that meet at the central atom, present in at least one stable frame
    (R.special ?? []).forEach((s) => {
      const [x, c, y] = s.atoms;
      const j1 = C.bidx[`${x}-${c}`];
      const j2 = C.bidx[`${c}-${y}`];
      const nm = `${s.kind} ${s.atoms.join('–')}`;
      if (j1 === undefined || j2 === undefined) {
        err(tag + `${nm} 缺少对应的键`);
        return;
      }
      const on = K.filter((k) => !k.src.ts && specialWeight(s, k.bo[j1], k.bo[j2]) > 0.999);
      if (!on.length) err(tag + `${nm} 在任何稳定结构帧中都不存在`);
      if (s.kind === '3c4e') {
        if (SECOND_ROW.has(atomEl.get(c)!)) err(tag + `${nm} 的中心原子不能是第二周期元素`);
        on.forEach((k) => {
          const [p, q, r] = [x, c, y].map((id) => k.pos[C.idx[id]]);
          const cos = vdot(vnorm(vsub(p, q)), vnorm(vsub(r, q)));
          if (cos > -0.94) err(tag + `${nm} 应接近直线，实际 ${Math.round((Math.acos(cos) * 180) / Math.PI)}°`);
        });
      }
    });
    // links: η-bound π systems, metal–metal bonds, σ complexes
    const links = R.links ?? [];
    const lnm = (l: LinkDef) => `links ${l.id}（${l.kind}）`;
    const isMetal = (id: string) => D_GROUP[atomEl.get(id)!] !== undefined;
    const isH = (id: string) => ['H', 'D'].includes(atomEl.get(id)!);
    const mainGroup = (id: string) => VALENCE[atomEl.get(id)!] !== undefined && !isH(id) && atomEl.get(id) !== 'e';
    links.forEach((l, i) => {
      const nm = lnm(l);
      const n = l.atoms.length;
      if (!isMetal(l.metal)) err(tag + `${nm} 的 metal ${l.metal} 不是登记的过渡金属`);
      if (new Set([l.metal, ...l.atoms]).size !== n + 1) err(tag + `${nm} 的原子重复`);
      if (l.kind === 'eta') {
        const lo = Math.floor(n / 2); // C=C 1 (alkyne up to 2), allyl 1–2, diene 2, Cp⁻ 3, arene 3
        if (n < 2) err(tag + `${nm} 至少要有 2 个配位原子`);
        else if (!Number.isInteger(l.pairs) || l.pairs < lo || l.pairs > lo + 1) err(tag + `${nm} 有 ${n} 个配位原子，应给出 ${lo}–${lo + 1} 对电子，标注 ${l.pairs}`);
        if (!l.atoms.every(mainGroup)) err(tag + `${nm} 的配位原子应为 H 以外的主族原子`);
      } else if (l.kind === 'mm') {
        if (n !== 1 || !isMetal(l.atoms[0])) err(tag + `${nm} 的 atoms 应为另一个金属`);
        if (!Number.isInteger(l.pairs) || l.pairs < 1 || l.pairs > 4) err(tag + `${nm} 的键级应为 1–4，标注 ${l.pairs}`);
        if (C.bidx[`${l.metal}-${l.atoms[0]}`] !== undefined) err(tag + `${nm} 与 bonds 中的同一根键重复`);
      } else {
        if (n !== 2 || !isH(l.atoms[0]) || !(isH(l.atoms[1]) || mainGroup(l.atoms[1]))) err(tag + `${nm} 的 atoms 应为 [H, X]`);
        else if (C.bidx[`${l.atoms[0]}-${l.atoms[1]}`] === undefined) err(tag + `${nm} 的 H–X 键没有定义`);
        if (l.pairs !== 1) err(tag + `${nm} 只给一对电子，标注 ${l.pairs}`);
      }
      if (!K.some((k) => k.ln[i] > 0)) err(tag + `${nm} 在任何关键帧中都不存在`);
    });
    // a metal–metal bond pairs one electron of each of its two metals, so the total below keeps its parity; both metals must be stated then
    // the number of unpaired electrons (metals and radicals) keeps its parity as long as the metals of a frame are all given
    const nu = K.filter((k) => !k.src.ts && k.src.metals).map((k) => Object.values(k.src.metals!).reduce((s, m) => s + m.unpaired, 0) + (k.src.radicals ?? []).filter((r) => !(r in k.src.metals!)).length);
    if (nu.some((n) => (n - nu[0]) % 2)) err(tag + `各帧未成对电子总数（金属与自由基）的奇偶不一致：${nu.join('、')}`);

    // stable frames: charge conservation, formal charges, octets, radicals
    K.forEach((k, ki) => {
      if (k.src.ts) return;
      const fn = `关键帧 ${ki + 1}`;
      let tot = 0;
      for (const key in k.q) tot += formalOf(k.q[key]);
      if (tot !== R.netCharge) err(tag + `${fn}：形式电荷合计 ${tot}，应为 ${R.netCharge}`);
      const exc = k.src.exceptions ?? {};
      // bonds that are halves of a three-centre two-electron bond in this frame
      const half = new Set((R.special ?? []).filter((s) => s.kind === '3c2e').flatMap((s) => {
        const j = [C.bidx[`${s.atoms[0]}-${s.atoms[1]}`], C.bidx[`${s.atoms[1]}-${s.atoms[2]}`]];
        return j.every((i) => i !== undefined && k.bo[i] === 0.5) ? j : [];
      }));
      const radDeclared = new Set(k.src.radicals ?? []);
      const radFound = new Set<string>();
      R.atoms.forEach((a) => {
        const v = VALENCE[a.el];
        let bs = 0;
        let dative = 0;
        let frac = false;
        let tc = 0; // halves of three-centre bonds at this atom
        R.bonds.forEach((b, j) => {
          if (b.a !== a.id && b.b !== a.id) return;
          const o = k.bo[j];
          if (half.has(j)) tc++;
          else if (Math.abs(o - Math.round(o)) > 1e-6) frac = true;
          if (b.dative) {
            if (b.dative === a.id && o > 0.5) dative++;
            else if (b.dative !== a.id && !R.ionic?.includes(a.id)) bs += o;
          } else bs += o;
        });
        let lp2 = 0;
        let rad = 0;
        R.lps.forEach((l, j) => {
          if (l.atom !== a.id) return;
          const o = k.lp[j];
          if (o >= 0.99) {
            if (l.e === 1) rad++;
            else lp2++;
          } else if (o > 0.01) frac = true;
        });
        if (rad) radFound.add(a.id);
        if (v === undefined) return;
        if (frac) {
          if (!centerAtoms.has(a.id)) err(tag + `${fn}：${a.id} 处于分数键/分数孤对状态，但不属于任何离域中心（centers）`);
          return;
        }
        const fc = v - 2 * (lp2 + dative) - rad - bs;
        const dec = formalOf(k.q[a.id]);
        if (fc !== dec) err(tag + `${fn}：${a.id} 计算形式电荷 ${fc}，标注 ${dec}`);
        // each 3c2e bond gives an end atom 2 electrons (order 0.5 counts 1, so add 1); its centre sees one pair, not two halves
        const centre = (R.special ?? []).some((s) => s.kind === '3c2e' && s.atoms[1] === a.id);
        const ne = 2 * bs + 2 * (lp2 + dative) + rad + (centre ? 0 : tc);
        if (a.el === 'H' || a.el === 'D') {
          if (ne !== 2 && !(ne === 1 && exc[a.id] === 'radical')) err(tag + `${fn}：${a.id} 价电子数 ${ne}（应为 2）`);
        } else if (SECOND_ROW.has(a.el)) {
          const e = exc[a.id];
          const ok = ne === 8 || (ne === 6 && (e === 'carbocation' || e === 'carbene' || e === 'electron-deficient')) || (ne === 7 && e === 'radical');
          if (!ok) err(tag + `${fn}：${a.id} 价电子数 ${ne}，不满足八隅体且未标注例外`);
        }
      });
      const a1 = [...radFound].sort().join(',');
      const a2 = [...radDeclared].sort().join(',');
      if (a1 !== a2) err(tag + `${fn}：未成对电子所在原子 [${a1}] 与标注的自由基 [${a2}] 不一致`);
      // links in this frame: whole or absent, not counted twice, H–X bond of a σ complex intact
      const order = (a: string, b: string) => {
        const j = C.bidx[`${a}-${b}`];
        return j === undefined ? 0 : k.bo[j];
      };
      links.forEach((l, i) => {
        const nm = `${fn}：${lnm(l)}`;
        if (k.ln[i] !== 0 && k.ln[i] !== 1) err(tag + `${nm} 在稳定结构帧中应为 0 或 1，实际 ${k.ln[i]}`);
        if (k.ln[i] !== 1) return;
        for (const id of l.kind === 'mm' ? [l.metal, ...l.atoms] : [l.metal]) if (!k.src.metals?.[id]) err(tag + `${nm} 存在时要给出 ${id} 的金属状态（metals）`);
        if (l.kind === 'eta') {
          const seen = new Set([l.atoms[0]]);
          for (const a of seen) for (const b of l.atoms) if (order(a, b) >= 1) seen.add(b);
          if (seen.size !== l.atoms.length) err(tag + `${nm} 的配位原子没有连成一片`);
          const dbl = l.atoms.filter((a) => order(l.metal, a) > 0 || links.some((o, j) => j > i && o.kind === 'eta' && o.metal === l.metal && k.ln[j] === 1 && o.atoms.includes(a)));
          if (dbl.length) err(tag + `${nm} 的原子 ${dbl.join('、')} 与 ${l.metal} 的键重复计数`);
        } else if (l.kind === 'sigma') {
          if (order(l.atoms[0], l.atoms[1]) !== 1) err(tag + `${nm} 存在时 H–X 键的键级应为 1`);
          if (order(l.metal, l.atoms[0]) > 0) err(tag + `${nm} 与 ${l.metal}–${l.atoms[0]} 键重复计数`);
        }
      });
      // metal centres: recompute oxidation state, d count and valence electrons (ionic counting)
      if (R.fields?.length) for (const F of R.fields) if (!k.src.metals?.[F.metal]) err(tag + `${fn}：缺少 ${F.metal} 的金属状态`);
      for (const [id, m] of Object.entries(k.src.metals ?? {})) {
        const el = atomEl.get(id);
        if (!el || D_GROUP[el] === undefined) {
          err(tag + `${fn}：${id} 不是登记的过渡金属`);
          continue;
        }
        let shared = 0; // electron pairs shared with ligands, counted as given to the ligand
        let donated = 0;
        let mm = 0;
        R.bonds.forEach((b, j) => {
          if (b.a !== id && b.b !== id) return;
          const o = k.bo[j];
          const other = atomEl.get(b.a === id ? b.b : b.a)!;
          if (D_GROUP[other] !== undefined && !b.dative) mm += o;
          else if (b.dative && b.dative !== id) donated += o > 0.5 ? 1 : 0;
          else if (!b.dative) shared += o;
        });
        links.forEach((l, i) => {
          if (k.ln[i] !== 1) return;
          if (l.kind !== 'mm') donated += l.metal === id ? l.pairs : 0;
          else if (l.metal === id || l.atoms[0] === id) mm += l.pairs;
        });
        const ox = formalOf(k.q[id]) + shared;
        const d = D_GROUP[el] - ox;
        const ve = d + 2 * (shared + donated) + mm;
        if (ox !== m.ox) err(tag + `${fn}：${id} 的氧化态由键和电荷算出 ${ox}，标注 ${m.ox}`);
        if (d !== m.d) err(tag + `${fn}：${id} 的 d 电子数算出 ${d}，标注 ${m.d}`);
        if (ve !== m.ve) err(tag + `${fn}：${id} 的价电子数算出 ${ve}，标注 ${m.ve}`);
        // an excited state need not follow the ligand field: only the parity is fixed
        const exc1 = k.src.excited && (k.src.excited.atoms?.includes(id) ?? true);
        if (exc1 && (m.unpaired < 0 || m.unpaired > m.d || (m.d - mm - m.unpaired) % 2)) err(tag + `${fn}：${id} 的 d${m.d} 不可能有 ${m.unpaired} 个未成对电子`);
        if (m.occ) {
          if (!exc1) err(tag + `${fn}：${id} 的 occ 只用于激发态（excited）的帧`);
          if (m.occ.length !== 5 || m.occ.some((n) => ![0, 1, 2].includes(n)) || m.occ.reduce((s, n) => s + n, 0) !== m.d || m.occ.filter((n) => n === 1).length !== m.unpaired) err(tag + `${fn}：${id} 的 occ 应是 5 个 0–2 的数，合计等于 d 电子数，单占轨道数等于 unpaired`);
        }
        if (!exc1 && !spinPossible(m.d, m.unpaired, mm)) err(tag + `${fn}：${id} 的 d${m.d}${mm ? `（其中 ${mm} 个用于金属–金属键）` : ''} 不可能有 ${m.unpaired} 个未成对电子`);
        if (mm && R.fields?.some((F) => F.metal === id)) err(tag + `${fn}：${id} 有金属–金属键，d 轨道小图（fields）不能表示`);
        if (m.ve !== 18 && !m.why) err(tag + `${fn}：${id} 为 ${m.ve} 电子，需要写明原因（why）`);
      }
      for (const id in exc) {
        if (exc[id] === 'radical' && !radFound.has(id)) err(tag + `${fn}：${id} 标注为自由基但没有单电子`);
      }
    });

    // energy profile: alternating minima/maxima, TS count = elementary steps, intermediates = steps - 1
    const pts = R.profile.points;
    if (pts[0]?.type !== 'R' || pts[pts.length - 1]?.type !== 'P') err(tag + '能量图应以反应物开始、产物结束');
    pts.forEach((p, i) => {
      const a = pts[i - 1];
      if (i && p.x <= a.x) err(tag + `能量图点 ${p.id} 的 x 不递增`);
      if (p.via) {
        // light or a radiationless change: no transition state between the two points
        if (!a || a.type === 'TS' || p.type === 'TS') err(tag + `能量图点 ${p.id} 有 via，它和前一点都应是稳定点（不是过渡态）`);
        else if (p.via === 'hv') {
          if (p.type !== 'X') err(tag + `能量图点 ${p.id} 由光到达（via: 'hv'），类型应为 'X'`);
          if (p.E <= a.E) err(tag + `能量图点 ${p.id} 吸收光子后能量应升高`);
          if (p.x - a.x > 0.12) err(tag + `能量图点 ${p.id} 应紧靠前一点（x 相差不超过 0.12），使光子箭头竖直`);
        } else if (p.E > a.E) err(tag + `能量图点 ${p.id} 经${p.via === 'isc' ? '系间窜越' : '内转换'}到达，能量不应高于前一点`);
      } else if ((p.type === 'TS') !== (i > 0 && a.type !== 'TS')) err(tag + `能量图点 ${p.id} 应与相邻点交替出现极小/极大`);
      if (p.type === 'TS') {
        if (p.E <= pts[i - 1].E || p.E <= pts[i + 1]?.E) err(tag + `过渡态 ${p.id} 不高于相邻点`);
      }
    });
    const nTS = pts.filter((p) => p.type === 'TS').length;
    const nX = pts.filter((p) => p.type === 'X').length;
    const nVia = pts.filter((p) => p.via).length;
    const nI = pts.filter((p) => p.type === 'I').length + nX - nVia; // stable points between R and P that a TS separates
    const nTSframes = R.keyframes.filter((k) => k.ts).length;
    if (nI !== nTS - 1) err(tag + (nX || nVia ? `能量图稳定点之间共 ${nI + 1 + nVia} 步，其中 ${nVia} 步有 via，过渡态应为 ${nI + 1} 个，实际 ${nTS} 个` : `能量图中间体 ${nI} 个，应为过渡态数 ${nTS} − 1`));
    if (nTS !== nTSframes) err(tag + `能量图过渡态 ${nTS} 个，但过渡态关键帧（基元步骤）有 ${nTSframes} 个`);
    // excited states: every 'X' point has its keyframes and the other way round; spin and geometry rules of the steps with `via`
    const at = (p: { x: number }) => K.filter((k) => !k.src.ts && Math.abs(k.ep - p.x) < 0.005);
    K.forEach((k, ki) => {
      const x = k.src.excited;
      if (!x) return;
      const fn = `关键帧 ${ki + 1}`;
      if (k.src.ts) err(tag + `${fn}：过渡态帧不能标 excited`);
      if (!pts.some((p) => p.type === 'X' && Math.abs(p.x - k.ep) < 0.005)) err(tag + `${fn}：激发态帧的 ep ${k.ep} 应等于某个 'X' 点的 x`);
      const lost = (x.atoms ?? []).filter((id) => !(id in C.idx));
      if (lost.length) err(tag + `${fn}：excited.atoms 引用了不存在的原子 ${lost.join('、')}`);
      if (x.atoms && !x.atoms.length) err(tag + `${fn}：excited.atoms 不能为空`);
      if (k.src.metals || k.src.radicals) {
        const own = (id: string) => x.atoms?.includes(id) ?? true;
        const n = Object.entries(k.src.metals ?? {}).reduce((s, [id, m]) => s + (own(id) ? m.unpaired : 0), 0) + (k.src.radicals ?? []).filter((r) => own(r) && !k.src.metals?.[r]).length;
        const metalAtoms = R.atoms.some((a) => D_GROUP[a.el] !== undefined);
        if ((k.src.metals || !metalAtoms) && (x.mult - 1 > n || (n - x.mult + 1) % 2)) err(tag + `${fn}：${n} 个单占轨道不能得到自旋多重度 ${x.mult}`);
      }
    });
    /** multiplicity where the frame fixes it: stated, or all unpaired electrons on one centre */
    const multOf = (k?: (typeof K)[number]): number | undefined => {
      if (!k) return undefined;
      if (k.src.excited) return k.src.excited.mult;
      if (!k.src.metals && R.atoms.some((a) => D_GROUP[a.el] !== undefined)) return undefined;
      const u = [...Object.values(k.src.metals ?? {}).map((m) => m.unpaired), ...(k.src.radicals ?? []).filter((r) => !k.src.metals?.[r]).map(() => 1)].filter((n) => n);
      return u.length > 1 ? undefined : (u[0] ?? 0) + 1;
    };
    pts.forEach((p, i) => {
      const fr = at(p);
      if (p.type === 'X') {
        const ex = fr.filter((k) => k.src.excited);
        if (!ex.length) err(tag + `能量图点 ${p.id} 是激发态，但没有 ep = ${p.x} 且标有 excited 的关键帧`);
        for (const k of ex) if (p.term && p.term !== k.src.excited!.term) err(tag + `能量图点 ${p.id} 的 term ${p.term} 与关键帧的 ${k.src.excited!.term} 不一致`);
      }
      if (!p.via || !fr.length) return;
      const kb = fr[0];
      const ib = K.indexOf(kb);
      const ka = K.slice(0, ib).filter((k) => !k.src.ts).pop();
      const [ma, mb] = [multOf(ka), multOf(kb)];
      if (ma && mb && (ma === mb) !== (p.via !== 'isc')) err(tag + `能量图点 ${p.id}：${p.via === 'isc' ? '系间窜越应改变自旋多重度' : `${p.via === 'hv' ? '吸收光子' : '内转换'}应保持自旋多重度`}，实际 ${ma} → ${mb}`);
      if (p.via === 'hv' && ka) {
        const far = R.atoms.filter((_, j) => { const d = vsub(ka.pos[j], kb.pos[j]); return vdot(d, d) > 0.0025; });
        if (far.length) err(tag + `能量图点 ${p.id}：吸收光子时原子核不动（Franck–Condon），但 ${far.slice(0, 4).map((a) => a.id).join('、')} 移动了`);
        if (!K.slice(0, ib + 1).some((k) => k.src.photo)) err(tag + `能量图点 ${p.id} 由光到达，但它或之前的关键帧没有 photo`);
      }
      if (i && K.slice(0, ib).some((k) => k.src.ts && k.ep > pts[i - 1].x && k.ep < p.x)) err(tag + `能量图点 ${p.id} 有 via，它与前一点之间不应有过渡态关键帧`);
    });
    const pids = new Set(pts.map((p) => p.id));
    rx.factors.forEach((F) =>
      F.options.forEach((o) => {
        for (const id in o.dE ?? {}) if (!pids.has(id)) err(tag + `因素 ${F.id} 的 dE 引用了不存在的能量点 ${id}`);
      }),
    );
    if (R.cycle) {
      if (R.cycle.steps.length !== R.cycle.nodes.length) err(tag + '催化循环的步骤数应等于节点数');
      R.cycle.nodes.forEach((n) => {
        if (n.ep < 0 || n.ep > 1) err(tag + `循环节点 ${n.id} 的 ep 超出范围`);
      });
    }
  }
  return out;
}

// Mode "symmetry" of the type "crystal-cell" (src/knowledge/crystal-symmetry.ts), four views:
//   fold  why a lattice has no fivefold axis · lat  the 14 lattices with their primitive cells ·
//   elem  a space-group symbol read piece by piece, each operation carried out on a real structure ·
//   pg    the 32 crystallographic point groups: a general direction and its images
import { dict } from '../../i18n/local.ts';
import { esc } from '../../dom.ts';
import { groupHtml, groupText } from '../symmetry.ts';
import * as X from '../crystal.ts';
import * as S from '../crystal-symmetry.ts';
import type { ParamSpec, ParamValues } from '../types.ts';

const INK = 0x33424f;
const BLUE = 0x2f6fde;
const ORANGE = 0xe0812a;
const COLOR = { C: 0x155e7a, S: 0x7a4fb5, s: 0xa86400, i: 0xc8372d };

const T = dict({
  zh: {
    view: '视图', fold: '旋转限制', lat: '点阵', elem: '空间群符号', pg: '点群', n: '轴的次数 n', which: '点阵类型', prim: '显示原胞', ex: '晶体', part: '符号的第几部分', t: '操作进度', group: '点群',
    f1: '绕 P 和 Q 各转 {a}°，得到的两点 P′、Q′ 相距 {l} a。', fOk: '这是 a 的整数倍，点阵中可以有 {n} 重轴。', fNo: '这不是 a 的整数倍，所以晶体中没有 {n} 重轴。', fShort: '两点比最短的点阵距离 a 还近，与 a 是最短距离矛盾。',
    l1: '{name}：每个格子有 {p} 个点阵点，体积是原胞的 {p} 倍。', l2: '程序逐个试出让点阵重合的点操作，共 {o} 个，点群是 {g}（{hm}）。',
    e0: '{x} 的空间群是 {s}。', e1: '第 {i} 部分“{y}”：{note}', eL: '第 1 部分“{y}”是点阵字母：{m}。图中把晶体平移一个这样的矢量。', end: '操作做完后，晶胞里的 {n} 个原子全部落在同种原子上，它是这个晶体的对称操作。', mid: '现在停在 {p}%：{n} 个原子中有 {m} 个没有落在同种原子上，最大偏差 {d} Å。', half: '旋转或反映已经做完，还没有平移。', start: '这是操作前的位置。', pt: '去掉全部平移，得到点群 {g}（{hm}）。',
    LP: 'P 表示只有顶点上有点阵点', LC: 'C 表示 ab 面的中心也是点阵点', LF: 'F 表示三对面的中心都是点阵点',
    p1: '{g}（{hm}）属于{y}晶系，共有 {o} 个操作，一般位置的一个点变成 {o} 个等价的点。', pInv: '它有反演中心。', pNo: '它没有反演中心，但有镜面或反轴。', pChi: '它只有旋转，没有反映和反演，这类晶体可以是手性的。',
    triclinic: '三斜', monoclinic: '单斜', orthorhombic: '正交', tetragonal: '四方', trigonal: '三方', hexagonal: '六方', cubic: '立方',
    hN: 'n', hA: '转角', hC: '2cos(2π/n)', hL: 'l / a', hOk: '允许', yes: '是', no: '否', hPart: '部分', hDir: '方向', hMove: '平移（格子的分数）', hSys: '晶系', hPg: '点群', hLat: '点阵', corner: '顶点上的点阵点', centre: '加心的点阵点', pcell: '原胞', start2: '原来的原子', axis: '旋转轴或螺旋轴', plane: '镜面或滑移面', axisP: '旋转轴', planeP: '镜面', inv: '反轴与反演点', shift: '平移部分', proper: '由旋转得到的点', improper: '由反映、反演或反轴得到的点', ok: '落在点阵上的点', bad: '不在点阵上的点', perp: '垂直于 {d}', along: '沿 {d}', none: '—',
  },
  en: {
    view: 'View', fold: 'Rotation limit', lat: 'Lattices', elem: 'Space-group symbol', pg: 'Point groups', n: 'Order n of the axis', which: 'Lattice type', prim: 'Show the primitive cell', ex: 'Crystal', part: 'Part of the symbol', t: 'Progress', group: 'Point group',
    f1: 'Turning by {a}° about P and about Q gives two points P′ and Q′ at a distance of {l} a.', fOk: 'That is a whole multiple of a: a lattice can have an axis of order {n}.', fNo: 'That is not a whole multiple of a, so no crystal has an axis of order {n}.', fShort: 'The two points are closer than a, which contradicts that a is the shortest lattice distance.',
    l1: '{name}: {p} lattice point(s) per cell, whose volume is {p} times that of the primitive cell.', l2: 'Trying all point operations that carry the lattice into itself, the program finds {o}: point group {g} ({hm}).',
    e0: 'The space group of {x} is {s}.', e1: 'Part {i}, “{y}”: {note}', eL: 'Part 1, “{y}”, is the lattice letter: {m}. The picture shifts the crystal by one such vector.', end: 'At the end all {n} atoms of the cell lie on atoms of the same element: it is a symmetry operation of this crystal.', mid: 'Stopped at {p}%: {m} of {n} atoms do not lie on an atom of the same element; the largest gap is {d} Å.', half: 'The rotation or reflection is complete, the translation is still missing.', start: 'This is the position before the operation.', pt: 'Without the translations the point group is {g} ({hm}).',
    LP: 'P means lattice points at the corners only', LC: 'C means a lattice point also at the centre of the ab face', LF: 'F means lattice points at the centres of all faces',
    p1: '{g} ({hm}) belongs to the {y} system and has {o} operations; a general point has {o} equivalent positions.', pInv: 'It has an inversion centre.', pNo: 'It has no inversion centre, but mirror planes or rotoinversion axes.', pChi: 'It contains rotations only, so such crystals can be chiral.',
    triclinic: 'triclinic', monoclinic: 'monoclinic', orthorhombic: 'orthorhombic', tetragonal: 'tetragonal', trigonal: 'trigonal', hexagonal: 'hexagonal', cubic: 'cubic',
    hN: 'n', hA: 'Angle', hC: '2cos(2π/n)', hL: 'l / a', hOk: 'Allowed', yes: 'yes', no: 'no', hPart: 'Part', hDir: 'Direction', hMove: 'Translation (cell fractions)', hSys: 'System', hPg: 'Point groups', hLat: 'Lattices', corner: 'lattice point at a corner', centre: 'centring point', pcell: 'primitive cell', start2: 'atoms at the start', axis: 'rotation or screw axis', plane: 'mirror or glide plane', axisP: 'rotation axis', planeP: 'mirror plane', inv: 'rotoinversion axis and point', shift: 'translation part', proper: 'points from rotations', improper: 'points from reflection or inversion', ok: 'points on the lattice', bad: 'points off the lattice', perp: 'perpendicular to {d}', along: 'along {d}', none: '—',
  },
  ja: {
    view: '表示', fold: '回転の制限', lat: '格子', elem: '空間群記号', pg: '点群', n: '軸の次数 n', which: '格子の種類', prim: '基本単位格子を表示', ex: '結晶', part: '記号の部分', t: '進み具合', group: '点群',
    f1: 'P と Q のまわりに {a}° ずつ回すと、得られる 2 点 P′、Q′ の距離は {l} a です。', fOk: 'a の整数倍なので、格子は {n} 回軸をもつことができます。', fNo: 'a の整数倍ではないので、結晶に {n} 回軸はありません。', fShort: '2 点は最短の格子距離 a より近く、a が最短であることと矛盾します。',
    l1: '{name}：格子 1 個に格子点が {p} 個あり、体積は基本単位格子の {p} 倍です。', l2: '格子を重ね合わせる点操作をプログラムがすべて試すと {o} 個で、点群は {g}（{hm}）です。',
    e0: '{x} の空間群は {s} です。', e1: '第 {i} 部分「{y}」：{note}', eL: '第 1 部分「{y}」は格子の記号です：{m}。図では結晶をこのベクトルだけ動かします。', end: '操作が終わると、格子内の {n} 個の原子はすべて同じ元素の原子に重なり、この結晶の対称操作です。', mid: '{p}% で止まっています。{n} 個のうち {m} 個が同じ元素の原子に重ならず、最大のずれは {d} Å です。', half: '回転または鏡映は終わり、並進がまだです。', start: '操作前の位置です。', pt: '並進をすべて除くと点群は {g}（{hm}）です。',
    LP: 'P は頂点だけに格子点があること', LC: 'C は ab 面の中心にも格子点があること', LF: 'F はすべての面の中心に格子点があること',
    p1: '{g}（{hm}）は{y}晶系に属し、操作は {o} 個、一般の点は {o} 個の等価な点になります。', pInv: '対称中心があります。', pNo: '対称中心はありませんが、鏡映面または回反軸があります。', pChi: '回転だけを含むので、この種の結晶はキラルになりえます。',
    triclinic: '三斜', monoclinic: '単斜', orthorhombic: '直方', tetragonal: '正方', trigonal: '三方', hexagonal: '六方', cubic: '立方',
    hN: 'n', hA: '角度', hC: '2cos(2π/n)', hL: 'l / a', hOk: '可能', yes: '可', no: '不可', hPart: '部分', hDir: '方向', hMove: '並進（格子の分率）', hSys: '晶系', hPg: '点群', hLat: '格子', corner: '頂点の格子点', centre: '中心の格子点', pcell: '基本単位格子', start2: '元の原子', axis: '回転軸・らせん軸', plane: '鏡映面・映進面', axisP: '回転軸', planeP: '鏡映面', inv: '回反軸と反転の点', shift: '並進の部分', proper: '回転で得られる点', improper: '鏡映・反転・回反で得られる点', ok: '格子上の点', bad: '格子上にない点', perp: '{d} に垂直', along: '{d} に沿う', none: '—',
  },
  fi: {
    view: 'Näkymä', fold: 'Kiertojen rajoitus', lat: 'Hilat', elem: 'Avaruusryhmän symboli', pg: 'Pisteryhmät', n: 'Akselin kertaluku n', which: 'Hilatyyppi', prim: 'Näytä alkeiskoppi (primitiivinen)', ex: 'Kide', part: 'Symbolin osa', t: 'Eteneminen', group: 'Pisteryhmä',
    f1: 'Kun kierretään {a}° pisteiden P ja Q ympäri, saadaan pisteet P′ ja Q′, joiden etäisyys on {l} a.', fOk: 'Se on a:n monikerta: hilalla voi olla {n}-kertainen akseli.', fNo: 'Se ei ole a:n monikerta, joten kiteessä ei ole {n}-kertaista akselia.', fShort: 'Pisteet ovat lähempänä kuin a, vaikka a on hilan lyhin etäisyys: ristiriita.',
    l1: '{name}: kopissa on {p} hilapistettä, ja sen tilavuus on {p} kertaa primitiivisen kopin tilavuus.', l2: 'Ohjelma kokeilee kaikki pisteoperaatiot, jotka vievät hilan itselleen, ja löytää {o}: pisteryhmä on {g} ({hm}).',
    e0: 'Aineen {x} avaruusryhmä on {s}.', e1: 'Osa {i}, ”{y}”: {note}', eL: 'Osa 1, ”{y}”, on hilan kirjain: {m}. Kuvassa kidettä siirretään yhden tällaisen vektorin verran.', end: 'Lopussa kopin kaikki {n} atomia ovat saman alkuaineen atomien kohdalla: kyseessä on kiteen symmetriaoperaatio.', mid: 'Pysäytetty kohtaan {p} %: {m} / {n} atomia ei ole saman alkuaineen atomin kohdalla; suurin poikkeama on {d} Å.', half: 'Kierto tai peilaus on tehty, siirto puuttuu vielä.', start: 'Tämä on lähtöasento.', pt: 'Ilman siirtoja pisteryhmä on {g} ({hm}).',
    LP: 'P tarkoittaa, että hilapisteitä on vain kärjissä', LC: 'C tarkoittaa, että myös ab-tahkon keskellä on hilapiste', LF: 'F tarkoittaa, että kaikkien tahkojen keskellä on hilapiste',
    p1: '{g} ({hm}) kuuluu järjestelmään ”{y}”; operaatioita on {o}, ja yleisellä pisteellä on {o} vastinpistettä.', pInv: 'Sillä on inversiokeskus.', pNo: 'Sillä ei ole inversiokeskusta, mutta sillä on peilitasoja tai kiertoinversioakseleita.', pChi: 'Se sisältää vain kiertoja, joten tällainen kide voi olla kiraalinen.',
    triclinic: 'trikliininen', monoclinic: 'monokliininen', orthorhombic: 'ortorombinen', tetragonal: 'tetragonaalinen', trigonal: 'trigonaalinen', hexagonal: 'heksagonaalinen', cubic: 'kuutiollinen',
    hN: 'n', hA: 'Kulma', hC: '2cos(2π/n)', hL: 'l / a', hOk: 'Sallittu', yes: 'kyllä', no: 'ei', hPart: 'Osa', hDir: 'Suunta', hMove: 'Siirto (kopin osina)', hSys: 'Järjestelmä', hPg: 'Pisteryhmät', hLat: 'Hilat', corner: 'hilapiste kärjessä', centre: 'keskityspiste', pcell: 'primitiivinen koppi', start2: 'atomit alussa', axis: 'kierto- tai ruuviakseli', plane: 'peili- tai liukutaso', axisP: 'kiertoakseli', planeP: 'peilitaso', inv: 'kiertoinversioakseli ja -piste', shift: 'siirto-osa', proper: 'kierroista saadut pisteet', improper: 'peilauksesta tai inversiosta saadut', ok: 'pisteet hilassa', bad: 'pisteet hilan ulkopuolella', perp: 'kohtisuorassa: {d}', along: 'suuntaan {d}', none: '—',
  },
});
type K = Parameters<typeof T>[0];

const blank = (): X.Picture => ({ balls: [], sticks: [], polys: [], lines: [], tags: [], key: [] });
const { add, sub, mul, len, cross, dot } = X;
/** 0.6667 → "2/3" */
export const frac = (x: number): string => {
  const y = Math.abs(x) < 1e-6 ? 0 : x;
  for (const d of [1, 2, 3, 4, 6]) if (Math.abs(y * d - Math.round(y * d)) < 1e-6) { const n = Math.round(y * d); return `${n < 0 ? '−' : ''}${Math.abs(n)}${d > 1 ? '/' + d : ''}`; }
  return y.toFixed(3);
};
/** direction in words of the cell edges: a, c, a − b, a + b + c */
const direction = (u: X.V3) => u.map((x, i) => (x ? `${x < 0 ? '− ' : '+ '}${Math.abs(x) === 1 ? '' : Math.abs(x)}${'abc'[i]}` : '')).filter(Boolean).join(' ').replace(/^\+ /, '');
const LETTER: Record<string, X.V3> = { P: [1, 0, 0], C: [0.5, 0.5, 0], F: [0, 0.5, 0.5] };

/** the same operation with its element as near as possible to the centre of the cell */
function central(k: X.Crystal, text: string): S.Operation {
  const V = X.vectors(k.cell);
  const mid = X.toXyz(V, [0.5, 0.5, 0.5]);
  const first = S.operation(k, text);
  if (first.symbol === '1') return first;
  let best = first;
  const far = (o: S.Operation) => { const d = sub(mid, o.at); return o.det > 0 ? len(cross(o.dir, d)) : o.n === 2 ? Math.abs(dot(o.dir, d)) : len(d); };
  const parts = text.split(',');
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) {
    const o = S.operation(k, parts.map((p, m) => `${p}${[i, j, l][m] < 0 ? '-1' : `+${[i, j, l][m]}`}`).join(','));
    if (o.symbol === first.symbol && X.dist(o.shift, first.shift) < 1e-6 && far(o) < far(best) - 1e-6) best = o;
  }
  return best;
}

export function symmetryMode(D: S.SymmetryData, look: X.Look) {
  const names = S.crystallographic().sort((a, b) => Object.keys(S.POINT_GROUPS).indexOf(a) - Object.keys(S.POINT_GROUPS).indexOf(b));
  const example = (v: ParamValues) => D.examples.find((e) => e.id === v.ex) ?? D.examples[0];
  const ops = new Map<string, S.Operation>();
  const opOf = (e: S.SpaceGroupExample, part: number): S.Operation => {
    const text = part === 0 ? LETTER[e.letter].map((x, i) => `${'xyz'[i]}+${x}`).join(',') : e.parts[part - 1].op;
    const key = `${e.id}|${part}`;
    let o = ops.get(key);
    if (!o) ops.set(key, (o = central(X.crystal(e.id), text)));
    return o;
  };
  const fit = (e: S.SpaceGroupExample, o: S.Operation, t: number) => {
    const k = X.crystal(e.id);
    const base = X.expand(k);
    const V = X.vectors(k.cell);
    return { n: base.length, ...S.landing(k, base, base.map((s) => ({ el: s.el, p: S.partway(o, X.toXyz(V, s.at), t) }))) };
  };
  const latName = (l: S.Bravais) => `${T(l.system as K)} ${l.centre}`;
  const cellHtml = (rows: string[][], cur: number, head: string[]) => `<table class="ktab"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr${i === cur ? ' class="cur"' : ''}>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  const constrain = (p: ParamValues): ParamValues => {
    const view = ['fold', 'lat', 'elem', 'pg'].includes(String(p.view)) ? String(p.view) : 'fold';
    const num = (x: unknown, lo: number, hi: number, d: number) => { const y = Number(x ?? d); return Math.min(hi, Math.max(lo, Number.isFinite(y) ? y : d)); };
    const e = example(p);
    return {
      view, fold: Math.round(num(p.fold, 2, 8, 5)), lat: S.lattice(String(p.lat)).id, prim: p.prim !== false, ex: e.id,
      part: String(Math.round(num(p.part, 0, e.parts.length, 1))), t: num(p.t, 0, 1, 1), pg: names.includes(String(p.pg)) ? String(p.pg) : 'D3',
    };
  };

  function foldPicture(n: number): X.Picture {
    const P = blank();
    const th = (2 * Math.PI) / n;
    const at = (c: X.V3, a: number): X.V3 => [c[0] + Math.cos(a), c[1] + Math.sin(a), 0];
    const [p, q]: X.V3[] = [[-0.5, 0, 0], [0.5, 0, 0]];
    const ok = S.allowedFold(n);
    const c = ok ? COLOR.C : COLOR.i;
    if (ok) {
      const u: X.V3 = n === 3 || n === 6 ? [0.5, Math.sqrt(3) / 2, 0] : [0, 1, 0];
      const R = 2.05;
      for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) {
        const x = add([i + 0.5, 0, 0], mul(u, j));
        if (len(x) > R) continue;
        P.balls.push({ p: x, r: 0.045, c: 0x9fb0bd });
        for (const d of [[1, 0, 0] as X.V3, u]) { const y = add(x, d); if (len(y) <= R) P.lines.push({ a: x, b: y, c: 0xc3ced7 }); }
      }
    }
    // all images of one point about the other
    for (let i = 0; i < n; i++) for (const [o, s] of [[p, 0], [q, Math.PI]] as [X.V3, number][]) {
      const x = at(o, s + i * th);
      P.balls.push({ p: x, r: 0.05, c: 0xb9a37c });
      P.lines.push({ a: o, b: x, c: 0xd9cdb6 });
    }
    const [p1, q1] = [at(q, Math.PI - th), at(p, th)];
    P.sticks.push({ a: p, b: q, c: INK, r: 0.022 }, { a: p, b: q1, c: ORANGE, r: 0.018 }, { a: q, b: p1, c: ORANGE, r: 0.018 });
    // arcs of the two rotations
    for (const [o, s, g] of [[p, 0, 1], [q, Math.PI, -1]] as [X.V3, number, number][]) for (let i = 0; i < 14; i++) {
      const e = (k: number): X.V3 => add(o, mul(sub(at(o, s + (g * th * k) / 14), o), 0.32));
      P.lines.push({ a: e(i), b: e(i + 1), c: ORANGE });
    }
    if (X.dist(p1, q1) > 1e-6) P.sticks.push({ a: p1, b: q1, c, r: 0.03 });
    P.balls.push({ p, r: 0.085, c: INK }, { p: q, r: 0.085, c: INK }, { p: p1, r: 0.085, c }, { p: q1, r: 0.085, c });
    const lift = (x: X.V3, dx: number, dy: number): X.V3 => [x[0] + dx, x[1] + dy, 0.1];
    const same = X.dist(p1, q1) < 0.5;
    const up = p1[1] > 0.3 ? 0.24 : -0.24;
    const left = q1[0] < p1[0] ? 1 : -1;
    P.tags.push({ p: lift(p, 0, -0.24), text: 'P' }, { p: lift(q, 0, -0.24), text: 'Q' }, { p: lift(p1, same ? 0.24 * left : 0, up), text: 'P′' }, { p: lift(q1, same ? -0.24 * left : 0, up), text: 'Q′' });
    P.key = [[INK, 'P, Q'], [c, T(ok ? 'ok' : 'bad')]];
    return P;
  }

  function latPicture(l: S.Bravais, prim: boolean): X.Picture {
    const P = blank();
    const V = X.vectors(l.cell);
    const c = X.toXyz(V, [0.5, 0.5, 0.5]);
    const put = (f: X.V3) => sub(X.toXyz(V, f), c);
    const pts = S.cellPoints(l);
    for (const q of pts) P.balls.push({ p: put(q.f), r: 0.075, c: q.corner ? INK : ORANGE });
    P.lines = X.boxLines(mul(c, -1), V);
    const v = S.primitive(l);
    if (prim) {
      const corners = Array.from({ length: 8 }, (_, i) => sub([0, 1, 2].reduce((s, j) => (i & (1 << j) ? add(s, v[j]) : s), [0, 0, 0] as X.V3), c));
      P.polys.push({ pts: corners, c: BLUE });
      for (const x of corners) if (!P.balls.some((b) => X.dist(b.p, x) < 1e-6)) P.balls.push({ p: x, r: 0.055, c: 0x9fb0bd });
    }
    const tag = (f: X.V3, d: X.V3) => add(put(f), mul(d, 0.14));
    P.tags.push({ p: tag([0.5, 0, 0], [0, -1, -0.6]), text: 'a' }, { p: tag([1, 0.5, 0], [1, 0, -0.6]), text: 'b' }, { p: tag([1, 0, 0.5], [0.7, -0.9, 0]), text: 'c' });
    P.key = [[INK, T('corner')], ...(l.centre === 'P' ? [] : [[ORANGE, T('centre')] as [number, string]]), ...(prim ? [[BLUE, T('pcell')] as [number, string]] : [])];
    return P;
  }

  function elemPicture(e: S.SpaceGroupExample, part: number, t: number): X.Picture {
    const P = blank();
    const k = X.crystal(e.id);
    const V = X.vectors(k.cell);
    const o = opOf(e, part);
    const cell = X.place(k, [1, 1, 1]).map((a) => ({ el: a.el, p: X.toXyz(V, a.f) }));
    const mid = X.toXyz(V, [0.5, 0.5, 0.5]);
    // middle between the start and the end of the movement
    const c = mul(add(mid, S.partway(o, mid, 1)), 0.5);
    const at = (p: X.V3) => sub(p, c);
    const size = Math.max(...cell.map((a) => X.dist(a.p, mid)));
    const scale = Math.min(1, size / 4.2);
    const r = (el: string) => look.small(el) * 0.62 * Math.max(0.55, scale);
    const fixed = [...cell, ...cell.map((a) => ({ el: a.el, p: S.partway(o, a.p, 1) }))].filter((a, i, all) => all.findIndex((b) => X.dist(a.p, b.p) < 0.05) === i);
    for (const a of fixed) P.balls.push({ p: at(a.p), r: r(a.el) * 1.25, c: look.color(a.el), o: 0.26 });
    const now = cell.map((a) => ({ el: a.el, p: S.partway(o, a.p, t) }));
    for (const a of now) P.balls.push({ p: at(a.p), r: r(a.el), c: look.color(a.el) });
    for (let i = 0; i < cell.length; i++) for (let j = 0; j < i; j++) {
      const m = X.bondMax(k, cell[i].el, cell[j].el);
      if (m && X.dist(cell[i].p, cell[j].p) < m) P.sticks.push({ a: at(now[i].p), b: at(now[j].p), r: 0.07 * Math.max(0.6, scale) });
    }
    P.lines = X.boxLines(at([0, 0, 0]), V);
    const kind = part === 0 || o.symbol === '1' ? '' : o.det > 0 ? 'C' : o.n === 2 ? 's' : 'S';
    const foot = add(o.at, mul(o.dir, dot(o.dir, sub(c, o.at)))); // point of the axis nearest to the middle
    if (kind === 'C' || kind === 'S') {
      const L = size * 1.12;
      P.sticks.push({ a: at(add(foot, mul(o.dir, -L))), b: at(add(foot, mul(o.dir, L))), c: COLOR[kind], r: 0.05 * Math.max(0.6, scale) });
      if (kind === 'S') P.balls.push({ p: at(o.at), r: 0.16 * Math.max(0.6, scale), c: COLOR.i });
      P.key.push([COLOR[kind], T(kind === 'C' ? 'axis' : 'inv')]);
    } else if (kind === 's') {
      const m = sub(c, mul(o.dir, dot(o.dir, sub(c, o.at))));
      const u = ((w: X.V3) => mul(w, 1 / len(w)))(Math.abs(o.dir[2]) < 0.9 ? cross(o.dir, [0, 0, 1]) : cross(o.dir, [0, 1, 0]));
      const w = cross(o.dir, u);
      const L = size * 0.86;
      const pts = [[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b]) => [0.012, -0.012].map((d) => at(add(add(m, mul(u, a * L)), add(mul(w, b * L), mul(o.dir, d))))));
      P.polys.push({ pts, c: COLOR.s });
      P.key.push([COLOR.s, T('plane')]);
    }
    if (len(o.shift) > 1e-6) {
      const from = kind === 's' ? sub(c, mul(o.dir, dot(o.dir, sub(c, o.at)))) : kind ? foot : c;
      const a = sub(from, mul(o.shift, 0.5));
      const b = add(a, o.shift);
      P.sticks.push({ a: at(a), b: at(b), c: COLOR.i, r: 0.085 * Math.max(0.6, scale) });
      P.balls.push({ p: at(b), r: 0.17 * Math.max(0.6, scale), c: COLOR.i });
      P.key.push([COLOR.i, `${T('shift')} (${o.shiftF.map(frac).join(', ')})`]);
    }
    for (const el of [...new Set(cell.map((a) => a.el))]) P.key.push([look.color(el), el]);
    return P;
  }

  function pgPicture(g: string): X.Picture {
    const P = blank();
    const { axes, planes } = S.groupElements(g);
    P.balls.push({ p: [0, 0, 0], r: 1, c: 0xb8c7d3, o: 0.18 });
    const ring = (u: X.V3, c: number) => {
      const a = ((w: X.V3) => mul(w, 1 / len(w)))(Math.abs(u[2]) < 0.9 ? cross(u, [0, 0, 1]) : cross(u, [0, 1, 0]));
      const b = cross(u, a);
      const e = (i: number) => { const x = (i * Math.PI) / 32; return add(mul(a, 1.004 * Math.cos(x)), mul(b, 1.004 * Math.sin(x))); };
      for (let i = 0; i < 64; i++) P.lines.push({ a: e(i), b: e(i + 1), c });
    };
    planes.forEach((u) => ring(u, COLOR.s));
    const top = Math.max(1, ...axes.map((a) => a.n));
    for (const a of axes) {
      const d = a.dir[2] < -1e-6 || (Math.abs(a.dir[2]) < 1e-6 && a.dir[0] < 0) ? mul(a.dir, -1) : a.dir;
      P.sticks.push({ a: mul(d, -1.2), b: mul(d, 1.2), c: COLOR.C, r: a.n === top ? 0.02 : 0.012 });
      if (axes.length <= 7 || a.n > 2) P.tags.push({ p: mul(d, 1.34), text: String(a.n) });
    }
    for (const x of S.orbit(g)) P.balls.push({ p: x.p, r: 0.062, c: x.proper ? BLUE : ORANGE });
    P.balls.push({ p: [0, 0, 1.36], r: 0.001, c: COLOR.C });
    P.key = [[BLUE, T('proper')], ...(S.pointGroup(g).chiral ? [] : [[ORANGE, T('improper')] as [number, string]]), ...(axes.length ? [[COLOR.C, T('axisP')] as [number, string]] : []), ...(planes.length ? [[COLOR.s, T('planeP')] as [number, string]] : [])];
    return P;
  }

  const hm = (g: string) => S.POINT_GROUPS[g][0];

  return {
    params(p: ParamValues): ParamSpec[] {
      const v = constrain(p);
      const e = example(v);
      const out: ParamSpec[] = [{ id: 'view', label: T('view'), type: 'select', options: (['fold', 'lat', 'elem', 'pg'] as const).map((x) => ({ value: x, label: T(x) })) }];
      if (v.view === 'fold') out.push({ id: 'fold', label: T('n'), type: 'int', min: 2, max: 8, step: 1 });
      else if (v.view === 'lat') out.push({ id: 'lat', label: T('which'), type: 'select', options: S.LATTICES.map((l) => ({ value: l.id, label: latName(l) })) }, { id: 'prim', label: T('prim'), type: 'toggle' });
      else if (v.view === 'elem') {
        out.push({ id: 'ex', label: T('ex'), type: 'select', options: D.examples.map((x) => ({ value: x.id, label: `${x.label}  ${x.symbol}` })) });
        out.push({ id: 'part', label: T('part'), type: 'select', options: [e.letter, ...e.parts.map((x) => x.sym)].map((s, i) => ({ value: String(i), label: `${i + 1}：${s}` })) });
        out.push({ id: 't', label: T('t'), type: 'range', min: 0, max: 1, step: 0.05 });
      } else out.push({ id: 'pg', label: T('group'), type: 'select', options: names.map((g) => ({ value: g, label: `${hm(g)}  ${groupText(g)}` })) });
      return out;
    },
    constrain,
    picture(v: ParamValues): X.Picture {
      if (v.view === 'fold') return foldPicture(Number(v.fold));
      if (v.view === 'lat') return latPicture(S.lattice(String(v.lat)), v.prim !== false);
      if (v.view === 'elem') return elemPicture(example(v), Number(v.part), Number(v.t));
      return pgPicture(String(v.pg));
    },
    viewKey: (v: ParamValues) => (v.view === 'elem' ? `elem|${v.ex}|${v.part}` : v.view === 'pg' ? 'pg' : `${v.view}|${v.view === 'lat' ? v.lat : ''}`),
    dir: (v: ParamValues): X.V3 => (v.view === 'fold' ? [0, 1, 0.06] : v.view === 'pg' ? [0.55, 0.5, 0.67] : v.view === 'lat' ? [0.5, 0.36, 0.79] : [0.42, 0.3, 0.86]),
    conclusion(v: ParamValues): string {
      if (v.view === 'fold') {
        const n = Number(v.fold);
        const l = Math.abs(S.newDistance(n));
        const ok = S.allowedFold(n);
        return T('f1', { a: frac(360 / n).includes('/') ? (360 / n).toFixed(1) : String(360 / n), l: ok ? Math.round(l) : l.toFixed(3) }) + T(ok ? 'fOk' : 'fNo', { n }) + (!ok && l < 1 ? T('fShort') : '');
      }
      if (v.view === 'lat') {
        const l = S.lattice(String(v.lat));
        const f = S.latticeFacts(l);
        return T('l1', { name: latName(l), p: f.points }) + T('l2', { o: f.order, g: groupText(f.group), hm: hm(f.group) }) + D.lattices[l.id];
      }
      if (v.view === 'elem') {
        const e = example(v);
        const i = Number(v.part);
        const o = opOf(e, i);
        const t = Number(v.t);
        const f = fit(e, o, t);
        const what = i === 0 ? T('eL', { y: e.letter, m: T(`L${e.letter}` as K) }) : T('e1', { i: i + 1, y: e.parts[i - 1].sym, note: e.parts[i - 1].note });
        const done = t >= 1 - 1e-9 ? T('end', { n: f.n }) : t < 1e-9 ? T('start') : T('mid', { p: Math.round(100 * t), n: f.n, m: f.n - f.fit, d: f.worst.toFixed(2) }) + (Math.abs(t - 0.5) < 1e-9 && i > 0 && len(o.shift) > 1e-6 ? T('half') : '');
        return T('e0', { x: e.label, s: e.symbol }) + what + done + T('pt', { g: groupText(e.group), hm: hm(e.group) }) + e.note;
      }
      const g = String(v.pg);
      const f = S.pointGroup(g);
      return T('p1', { g: groupText(g), hm: hm(g), y: T(S.POINT_GROUPS[g][1] as K), o: f.order }) + T(f.inversion ? 'pInv' : f.chiral ? 'pChi' : 'pNo');
    },
    side(v: ParamValues): string {
      if (v.view === 'fold') {
        const ns = [1, 2, 3, 4, 5, 6, 7, 8];
        return cellHtml(ns.map((n) => [String(n), `${Number((360 / n).toFixed(1))}°`, (2 * Math.cos((2 * Math.PI) / n)).toFixed(3).replace('-', '−').replace('−0.000', '0.000'), Math.abs(S.newDistance(n)).toFixed(3), esc(T(S.allowedFold(n) ? 'yes' : 'no'))]), Number(v.fold) - 1, [T('hN'), T('hA'), T('hC'), T('hL'), T('hOk')]);
      }
      if (v.view === 'lat') {
        const sys = [...new Set(S.LATTICES.map((l) => l.system))];
        const l = S.lattice(String(v.lat));
        return cellHtml(sys.map((y) => { const ls = S.LATTICES.filter((x) => x.system === y && !x.same); return [esc(T(y as K)), ls.map((x) => (x.id === l.id ? `<b>${x.centre}</b>` : x.centre)).join('、'), `${S.barHtml(hm(ls[0].holo))}（${groupHtml(ls[0].holo)}）`]; }), sys.indexOf(l.system), [T('hSys'), T('hLat'), T('hPg')]);
      }
      if (v.view === 'elem') {
        const e = example(v);
        const rows = [e.letter, ...e.parts.map((p) => p.sym)].map((s, i) => {
          const o = opOf(e, i);
          const part = i ? e.parts[i - 1] : null;
          const d = part && part.sym !== '1' ? T(o.det < 0 && o.n === 2 ? 'perp' : 'along', { d: direction(part.along) }) : T('none');
          return [`<b>${S.barHtml(s)}</b>`, esc(d), esc(len(o.shift) > 1e-6 ? o.shiftF.map(frac).join(', ') : T('none'))];
        });
        return cellHtml(rows, Number(v.part), [T('hPart'), T('hDir'), T('hMove')]);
      }
      const sys = [...new Set(names.map((g) => S.POINT_GROUPS[g][1]))];
      return cellHtml(sys.map((y) => { const gs = names.filter((g) => S.POINT_GROUPS[g][1] === y); return [esc(T(y as K)), gs.map((g) => (g === v.pg ? `<b>${S.barHtml(hm(g))}</b>` : S.barHtml(hm(g)))).join('、'), String(gs.length)]; }), sys.indexOf(S.POINT_GROUPS[String(v.pg)][1]), [T('hSys'), T('hPg'), 'Σ']);
    },
    title(v: ParamValues): string {
      return v.view === 'fold' ? `${T('fold')}, n = ${v.fold}` : v.view === 'lat' ? latName(S.lattice(String(v.lat))) : v.view === 'elem' ? `${example(v).label}, ${example(v).symbol}` : `${T('pg')} ${groupText(String(v.pg))}`;
    },
    debug(v: ParamValues): Record<string, unknown> {
      if (v.view === 'fold') return { view: 'fold', n: v.fold, l: Math.abs(S.newDistance(Number(v.fold))), allowed: S.allowedFold(Number(v.fold)) };
      if (v.view === 'lat') { const f = S.latticeFacts(S.lattice(String(v.lat))); return { view: 'lat', ...f, ratio: f.volume / f.primitive }; }
      if (v.view === 'elem') { const o = opOf(example(v), Number(v.part)); return { view: 'elem', group: example(v).symbol, symbol: o.symbol, ...fit(example(v), o, Number(v.t)) }; }
      return { view: 'pg', group: v.pg, order: S.pointGroup(String(v.pg)).order, count: names.length };
    },
  };
}

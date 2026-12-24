// Visualization type "cluster-count": electron count of a cluster beside its 3D skeleton (src/knowledge/cluster.ts).
//   step    1 all valence electrons · 2 minus the electrons outside the cage · 3 pairs → parent polyhedron ·
//           4 occupied and missing vertices → class and shape
//   de, dv  add or remove a skeletal pair, or a vertex (skeletal electrons kept): the predicted skeleton follows
//   rule    metals only: the same count read with the 18-electron (EAN) rule
// Main-group cages also show their extended Hückel levels, filled with the counted electrons.
import * as THREE from 'three';
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import {
  allowed, build, cageLevels, dist, model, occupied, predicted, state, twin, type ClusterData, type DrawnAtom, type Model, type State, type V3,
} from '../cluster.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { clearView, Stage } from './ball-stick.ts';
import ClusterWorker from './cluster.worker.ts?worker&inline';

/** a triangle is seen as a triangle: along its normal, tilted by about 25° */
const faceOn = ([a, b, c]: V3[]): V3 => {
  const u = b.map((x, i) => x - a[i]);
  const v = c.map((x, i) => x - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const [ln, lu] = [Math.hypot(...n), Math.hypot(...u)];
  const d = n.map((x, i) => x / ln + (0.45 * u[i]) / lu);
  return [d[0], d[2], -d[1]]; // data axes (z up) to screen axes (y up)
};

const FACE = 0x155e7a;
const HOLE = 0xc8372d;

const T = dict({
  zh: {
    sp: '簇', step: '计数步骤', de: '骨架电子对的增减', dv: '顶点的增减', keep: '骨架不变，只加电子', lig: '显示配体和氢', rule: '计数规则', wade: 'Wade–Mingos 规则', ean: '18 电子规则',
    s1: '第 1 步：把价电子加起来。{name} 共有 {t} 个。', s2m: '第 2 步：每个顶点向外的 B–H（C–H）键或孤对电子用去 2 个电子，共 {o} 个，剩下 {k} 个骨架电子。', s2t: '第 2 步：每个金属有 6 对电子用于金属–CO 键或不成键，共 {o} 个，剩下 {k} 个骨架电子。',
    s3: '第 3 步：骨架电子有 {p} 对。{N} 个顶点的三角面多面体有 {N} + 1 个骨架成键轨道，所以母体是{shape}。', s4: '第 4 步：母体有 {N} 个顶点，实际占据 {n} 个，{gone}。', s3none: '第 3 步：骨架电子有 {p} 对，母体应有 {N} 个顶点，表中没有这样的多面体。',
    gone0: '一个也不缺，属于闭式（closo）', gone1: '缺 1 个，属于巢式（nido）', gone2: '缺 2 个，属于网式（arachno）', gone3: '缺 3 个，属于敞网式（hypho）', gone4: '缺 4 个，属于枝式（klado）', capped: '多出 {c} 个，盖在三角面上（加帽型）',
    yes: '这与已知的结构一致。', no: '已知的结构不是这样：{note}', measured: '图中是测得的晶体结构；骨架与等边多面体的均方根偏差是 {r} Å。', ideal: '图中的骨架是按等边长算出的多面体，键长只为作图。', ligs: '配体的位置是示意。',
    changed: '改动后是 {n} 个顶点、{p} 对骨架电子（{z} 个价电子）。', twin: '{name} 就是这种情况。', which: '规则不说明缺哪个顶点，图中只画其中一种。', keepT: '骨架没有变，多出的 {k} 对电子只能进入最低的空轨道。这个轨道在能级图中隔着一段能隙，所以真实的簇会打开笼子，变成 {n} 个顶点的{g}。',
    keepM: '骨架没有变，但电子少了 {k} 对，最高的成键轨道空了出来。', e1: '18 电子规则：{n} 个金属要 {n} × 18 = {w} 个电子，现在有 {t} 个，少 {d} 个。每根金属–金属键让两个金属各多算 1 个电子，所以需要 {y} 根键。', eY: '骨架正好有 {e} 条边，规则成立。', eN: '骨架有 {e} 条边，对不上：每条边一根两电子键的画法在这里不成立。{note}', eC: '改动后按这条规则需要 {y} 根键；图中按 Wade–Mingos 规则画出的骨架有 {e} 条边。',
    thPart: '来源', thN: '个数 × 每个', thSum: '电子', total: '价电子总数', out: '骨架外', skel: '骨架电子', pairs: '骨架电子对', parent: '母体顶点数', occ: '已占据的顶点', charge: '电荷', change: '改动', check: '按碎片计算（BH 2，CH 3，多余的 H 各 1）：{x} 对，相同', checkM: '按碎片计算（v − 12 + 2 × CO）：{x} 对，相同', need: '要达到 18 n', bonds: '需要的 M–M 键', edges: '骨架的边', formula: '写成 {m}n 的形式',
    lev: '扩展 Hückel 能级（定性示意）', levA: '{n} 条能级被占据，最高占据与最低空轨道之间有能隙', occL: '占据', empL: '空', legFace: '骨架多面体', legHole: '空缺的顶点', legEdge: '边表示相邻，不等于一根两电子键', aria: '{name} 的三维模型，{n} 个骨架原子', hint: '拖动旋转，滚轮缩放，双击复位',
    P5: '三角双锥', P6: '八面体', P7: '五角双锥', P8: '十二面体', P9: '三帽三棱柱', P10: '双帽四方反棱柱', P11: '十八面体', P12: '二十面体', clsNone: '规则没有给出多面体',
    c0: '闭式（closo）', c1: '巢式（nido）', c2: '网式（arachno）', c3: '敞网式（hypho）', c4: '枝式（klado）', cc: '加帽型',
  },
  en: {
    sp: 'Cluster', step: 'Step of the count', de: 'Skeletal pairs added or removed', dv: 'Vertices added or removed', keep: 'Keep the cage, change electrons only', lig: 'Show ligands and hydrogen', rule: 'Rule', wade: 'Wade–Mingos rules', ean: '18-electron rule',
    s1: 'Step 1: add up the valence electrons. {name} has {t}.', s2m: 'Step 2: the outward B–H (C–H) bond or lone pair of each vertex takes 2 electrons, {o} in all; {k} skeletal electrons remain.', s2t: 'Step 2: each metal keeps 6 pairs for M–CO bonds or as nonbonding pairs, {o} electrons in all; {k} skeletal electrons remain.',
    s3: 'Step 3: there are {p} skeletal pairs. A deltahedron with {N} vertices has {N} + 1 skeletal bonding orbitals, so the parent is the {shape}.', s4: 'Step 4: the parent has {N} vertices and {n} are occupied: {gone}.', s3none: 'Step 3: there are {p} skeletal pairs; the parent would have {N} vertices, and the table has no such polyhedron.',
    gone0: 'none is missing, closo', gone1: 'one is missing, nido', gone2: 'two are missing, arachno', gone3: 'three are missing, hypho', gone4: 'four are missing, klado', capped: '{c} more than the parent has, capping a triangular face',
    yes: 'This agrees with the known structure.', no: 'The known structure is different: {note}', measured: 'The picture shows the measured crystal structure; its skeleton deviates from the polyhedron with equal edges by {r} Å (root mean square).', ideal: 'The skeleton in the picture is computed with equal edges; bond lengths are for drawing only.', ligs: 'Ligand positions are schematic.',
    changed: 'After the change there are {n} vertices and {p} skeletal pairs ({z} valence electrons).', twin: '{name} is an example.', which: 'The rules do not say which vertex is missing; the picture shows one possibility.', keepT: 'The cage is unchanged, so the {k} added pair(s) must enter the lowest empty orbital, which lies above a gap in the level diagram. A real cluster opens instead: {n} vertices, {g}.',
    keepM: 'The cage is unchanged but {k} pair(s) are gone, so the highest bonding orbital is empty.', e1: '18-electron rule: {n} metals need {n} × 18 = {w} electrons; there are {t}, {d} too few. Each metal–metal bond adds 1 electron to the count of both metals, so {y} bonds are needed.', eY: 'The skeleton has exactly {e} edges: the rule holds.', eN: 'The skeleton has {e} edges, which does not fit: one two-electron bond per edge is not a valid picture here. {note}', eC: 'After the change this rule asks for {y} bonds; the skeleton drawn by the Wade–Mingos rules has {e} edges.',
    thPart: 'Source', thN: 'Number × each', thSum: 'Electrons', total: 'Valence electrons', out: 'Outside the cage', skel: 'Skeletal electrons', pairs: 'Skeletal pairs', parent: 'Vertices of the parent', occ: 'Occupied vertices', charge: 'Charge', change: 'Change', check: 'From fragments (BH 2, CH 3, each further H 1): {x} pairs, the same', checkM: 'From fragments (v − 12 + 2 × CO): {x} pairs, the same', need: 'Needed for 18 n', bonds: 'M–M bonds needed', edges: 'Edges of the skeleton', formula: 'Written with {m}n',
    lev: 'Extended Hückel levels (qualitative)', levA: '{n} levels are occupied; a gap separates the highest occupied from the lowest empty level', occL: 'occupied', empL: 'empty', legFace: 'skeletal polyhedron', legHole: 'missing vertex', legEdge: 'an edge means neighbours, not a two-electron bond', aria: '3D model of {name}, {n} skeletal atoms', hint: 'Drag to rotate, scroll to zoom, double-click to reset',
    P5: 'trigonal bipyramid', P6: 'octahedron', P7: 'pentagonal bipyramid', P8: 'dodecahedron', P9: 'tricapped trigonal prism', P10: 'bicapped square antiprism', P11: 'octadecahedron', P12: 'icosahedron', clsNone: 'the rules give no polyhedron',
    c0: 'closo', c1: 'nido', c2: 'arachno', c3: 'hypho', c4: 'klado', cc: 'capped',
  },
  ja: {
    sp: 'クラスター', step: '数える段階', de: '骨格電子対の増減', dv: '頂点の増減', keep: '骨格はそのまま、電子だけ変える', lig: '配位子と水素を表示', rule: '数え方', wade: 'Wade–Mingos 則', ean: '18 電子則',
    s1: '第 1 段階：価電子を合計します。{name} は {t} 個です。', s2m: '第 2 段階：各頂点の外向きの B–H（C–H）結合または孤立電子対に 2 個ずつ、計 {o} 個を使い、骨格電子は {k} 個残ります。', s2t: '第 2 段階：金属 1 個につき 6 対が M–CO 結合または非結合電子対に使われ、計 {o} 個。骨格電子は {k} 個残ります。',
    s3: '第 3 段階：骨格電子は {p} 対です。頂点 {N} 個の三角面多面体は {N} + 1 個の骨格結合性軌道をもつので、母体は{shape}です。', s4: '第 4 段階：母体の頂点 {N} 個のうち {n} 個が占められ、{gone}。', s3none: '第 3 段階：骨格電子は {p} 対で、母体の頂点は {N} 個になりますが、表にそのような多面体はありません。',
    gone0: '欠けはなく、クロソ（closo）型です', gone1: '1 個欠けたニド（nido）型です', gone2: '2 個欠けたアラクノ（arachno）型です', gone3: '3 個欠けたヒホ（hypho）型です', gone4: '4 個欠けたクラド（klado）型です', capped: '{c} 個多く、三角面にかぶさります（キャップ型）',
    yes: '既知の構造と一致します。', no: '既知の構造は異なります：{note}', measured: '図は測定された結晶構造です。等しい辺の多面体からの二乗平均平方根偏差は {r} Å です。', ideal: '図の骨格は辺の長さを等しくして計算した多面体で、結合距離は作図用です。', ligs: '配位子の位置は模式的です。',
    changed: '変更後は頂点 {n} 個、骨格電子 {p} 対（価電子 {z} 個）です。', twin: '{name} がその例です。', which: 'どの頂点が欠けるかは規則からは決まりません。図は一例です。', keepT: '骨格を変えないので、加えた {k} 対は最低の空軌道に入るしかありません。この軌道はギャップの上にあるため、実際のクラスターは開いて、頂点 {n} 個の{g}になります。',
    keepM: '骨格は同じですが電子が {k} 対少なく、最高の結合性軌道が空になります。', e1: '18 電子則：金属 {n} 個には {n} × 18 = {w} 個必要ですが、{t} 個しかなく {d} 個不足です。金属間結合 1 本で両方の金属が 1 個ずつ多く数えられるので、{y} 本必要です。', eY: '骨格の辺はちょうど {e} 本で、規則が成り立ちます。', eN: '骨格の辺は {e} 本で合いません。辺ごとに 2 電子結合を置く描き方はここでは成り立ちません。{note}', eC: '変更後、この規則では {y} 本必要です。Wade–Mingos 則で描いた骨格の辺は {e} 本です。',
    thPart: '由来', thN: '数 × 1 個あたり', thSum: '電子', total: '価電子の総数', out: '骨格の外', skel: '骨格電子', pairs: '骨格電子対', parent: '母体の頂点数', occ: '占められた頂点', charge: '電荷', change: '変更', check: 'フラグメントから（BH 2、CH 3、余分の H は 1）：{x} 対で同じ', checkM: 'フラグメントから（v − 12 + 2 × CO）：{x} 対で同じ', need: '18 n に必要', bonds: '必要な M–M 結合', edges: '骨格の辺', formula: '{m}n を使った形',
    lev: '拡張 Hückel 準位（定性的）', levA: '{n} 個の準位が占められ、最高被占準位と最低空準位の間にギャップがある', occL: '占有', empL: '空', legFace: '骨格の多面体', legHole: '欠けた頂点', legEdge: '辺は隣接を示し、2 電子結合ではない', aria: '{name} の 3D モデル、骨格原子 {n} 個', hint: 'ドラッグで回転、ホイールで拡大縮小、ダブルクリックで戻す',
    P5: '三方両錐', P6: '八面体', P7: '五方両錐', P8: '十二面体', P9: '三面冠三角柱', P10: '二面冠四角逆プリズム', P11: '十八面体', P12: '二十面体', clsNone: '規則からは多面体が決まりません',
    c0: 'クロソ（closo）型', c1: 'ニド（nido）型', c2: 'アラクノ（arachno）型', c3: 'ヒホ（hypho）型', c4: 'クラド（klado）型', cc: 'キャップ型',
  },
  fi: {
    sp: 'Klusteri', step: 'Laskun vaihe', de: 'Runkoelektroniparien muutos', dv: 'Kärkien muutos', keep: 'Pidä runko, muuta vain elektroneja', lig: 'Näytä ligandit ja vety', rule: 'Sääntö', wade: 'Waden–Mingosin säännöt', ean: '18 elektronin sääntö',
    s1: 'Vaihe 1: laske valenssielektronit yhteen. {name}: {t}.', s2m: 'Vaihe 2: kunkin kärjen ulospäin suuntautuva B–H- tai C–H-sidos tai vapaa pari vie 2 elektronia, yhteensä {o}; runkoelektroneja jää {k}.', s2t: 'Vaihe 2: kullakin metallilla on 6 paria M–CO-sidoksissa tai sitomattomina, yhteensä {o} elektronia; runkoelektroneja jää {k}.',
    s3: 'Vaihe 3: runkopareja on {p}. {N}-kärkisellä kolmiotahokkaalla on {N} + 1 sitovaa runko-orbitaalia, joten kantamuoto on {shape}.', s4: 'Vaihe 4: kantamuodossa on {N} kärkeä, joista {n} on käytössä: {gone}.', s3none: 'Vaihe 3: runkopareja on {p}; kantamuodossa olisi {N} kärkeä, eikä taulukossa ole sellaista monitahokasta.',
    gone0: 'yhtään ei puutu, closo', gone1: 'yksi puuttuu, nido', gone2: 'kaksi puuttuu, arachno', gone3: 'kolme puuttuu, hypho', gone4: 'neljä puuttuu, klado', capped: '{c} ylimääräinen kärki kolmiotahkon päällä',
    yes: 'Tulos vastaa tunnettua rakennetta.', no: 'Tunnettu rakenne on toinen: {note}', measured: 'Kuvassa on mitattu kiderakenne; rungon keskineliöpoikkeama tasasärmäisestä monitahokkaasta on {r} Å.', ideal: 'Kuvan runko on laskettu yhtä pitkin särmin; sidospituudet ovat vain piirtämistä varten.', ligs: 'Ligandien paikat ovat kaaviomaisia.',
    changed: 'Muutoksen jälkeen kärkiä on {n} ja runkopareja {p} ({z} valenssielektronia).', twin: 'Esimerkki: {name}.', which: 'Säännöt eivät kerro, mikä kärki puuttuu; kuvassa on yksi mahdollisuus.', keepT: 'Runko ei muutu, joten lisätyt {k} paria joutuvat alimmalle tyhjälle orbitaalille, joka on energia-aukon yläpuolella. Todellinen klusteri avautuu: {n} kärkeä, {g}.',
    keepM: 'Runko ei muutu, mutta {k} paria puuttuu, joten ylin sitova orbitaali on tyhjä.', e1: '18 elektronin sääntö: {n} metallia tarvitsee {n} × 18 = {w} elektronia; niitä on {t}, puuttuu {d}. Jokainen metalli–metallisidos lisää kummankin metallin lukuun 1 elektronin, joten sidoksia tarvitaan {y}.', eY: 'Rungossa on täsmälleen {e} särmää: sääntö pätee.', eN: 'Rungossa on {e} särmää, mikä ei täsmää: yksi kahden elektronin sidos särmää kohti ei kelpaa tässä. {note}', eC: 'Muutoksen jälkeen sääntö vaatii {y} sidosta; Waden–Mingosin säännöillä piirretyssä rungossa on {e} särmää.',
    thPart: 'Lähde', thN: 'Määrä × kukin', thSum: 'Elektronit', total: 'Valenssielektronit', out: 'Rungon ulkopuolella', skel: 'Runkoelektronit', pairs: 'Runkoparit', parent: 'Kantamuodon kärjet', occ: 'Käytetyt kärjet', charge: 'Varaus', change: 'Muutos', check: 'Osista laskettuna (BH 2, CH 3, muut H 1): {x} paria, sama', checkM: 'Osista laskettuna (v − 12 + 2 × CO): {x} paria, sama', need: 'Tarvitaan 18 n', bonds: 'Tarvittavat M–M-sidokset', edges: 'Rungon särmät', formula: 'Muodossa {m}n',
    lev: 'Laajennetun Hückelin tasot (kvalitatiivinen)', levA: '{n} tasoa on miehitetty; ylimmän miehitetyn ja alimman tyhjän tason välissä on aukko', occL: 'miehitetty', empL: 'tyhjä', legFace: 'rungon monitahokas', legHole: 'puuttuva kärki', legEdge: 'särmä tarkoittaa naapuruutta, ei kahden elektronin sidosta', aria: '3D-malli: {name}, {n} runkoatomia', hint: 'Kierrä vetämällä, zoomaa rullalla, palauta kaksoisnapsautuksella',
    P5: 'trigonaalinen kaksoispyramidi', P6: 'oktaedri', P7: 'pentagonaalinen kaksoispyramidi', P8: 'dodekaedri', P9: 'kolmihattuinen trigonaalinen prisma', P10: 'kaksihattuinen neliöantiprisma', P11: 'oktadekaedri', P12: 'ikosaedri', clsNone: 'säännöt eivät anna monitahokasta',
    c0: 'closo', c1: 'nido', c2: 'arachno', c3: 'hypho', c4: 'klado', cc: 'hatutettu',
  },
});
type K = Parameters<typeof T>[0];

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as ClusterData;
  const metal = data.mode === 'metal';
  const stage = new Stage(host);
  let worker: Worker | null = null;
  try { worker = new ClusterWorker(); } catch { worker = null; }
  const levels = new Map<string, number[]>();
  const waiting = new Map<string, (l: number[]) => void>();
  if (worker) worker.onmessage = (e: MessageEvent<{ key: string; levels: number[] }>) => { waiting.get(e.data.key)?.(e.data.levels); waiting.delete(e.data.key); };
  const energies = async (key: string, atoms: DrawnAtom[]): Promise<number[]> => {
    const have = levels.get(key);
    if (have) return have;
    const l = worker ? await new Promise<number[]>((r) => { waiting.set(key, r); worker!.postMessage({ key, atoms }); }) : cageLevels(atoms);
    levels.set(key, l);
    return l;
  };

  let now: ParamValues = {};
  let st: State = state(data, data.species[0].id, 0, 0);
  let md: Model = model(st.s);
  let concl = '';
  let gap = 0;
  let dead = false;
  let shown = '';

  const cls = (x: State) => (x.pred.cls === 'none' ? T('clsNone') : x.pred.cls === 'capped' ? T('cc') : T(`c${x.pred.missing}` as K));
  const gone = (x: State) => (x.pred.cls === 'capped' ? T('capped', { c: x.pred.caps }) : T(`gone${x.pred.missing}` as K));

  function draw(step: number, lig: boolean) {
    stage.clear();
    const at = (i: number) => md.atoms[i].at;
    const faces = step >= 3;
    if (faces && md.faces.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(md.faces.flatMap((f) => f.flatMap((i) => at(i))), 3));
      const m = new THREE.Mesh(g, stage.material(FACE, 0.14, true));
      m.userData.own = true;
      stage.world.add(m);
    }
    for (const [a, b] of md.edges) stage.stick(at(a), at(b), metal ? 0.06 : 0.05, step >= 3 ? FACE : 0x8794a1);
    md.atoms.forEach((a, i) => {
      if (i < md.n || lig || a.el === st.s.inner && isInner(i)) stage.atom(a.el, a.at, 1, i < md.n ? (metal ? 0.75 : 0.8) : 0.62);
    });
    if (lig) for (const [a, b] of md.bonds) {
      const out = a < md.n && step === 2;
      stage.stick(at(a), at(b), out ? 0.075 : 0.045, out ? 0xe0812a : 0xaab4be);
    }
    if (step >= 4) for (const h of md.holes) {
      stage.ball(h.at, metal ? 0.34 : 0.24, HOLE, 0.45);
      for (const v of h.to) stage.dashed(h.at, at(v), 0.018, HOLE);
    }
    const all = [...md.atoms.filter((_, i) => lig || i < md.n).map((a) => a.at), ...md.holes.map((h) => h.at)];
    const ext = Math.max(...all.map((p) => Math.hypot(...p))) + 0.35;
    const key = `${st.s.id}|${md.n}|${st.pred.N}|${lig}`;
    if (key !== shown) stage.view(ext, md.n === 3 ? faceOn(md.atoms.slice(0, 3).map((a) => a.at) as V3[]) : clearView([...md.atoms.slice(0, md.n).map((a) => a.at), ...md.holes.map((h) => h.at)] as V3[]));
    shown = key;
    stage.cv.setAttribute('aria-label', `${T('aria', { name: st.s.name, n: md.n })}. ${concl}`);
    stage.invalidate();
  }
  const isInner = (i: number) => dist(md.atoms[i].at, [0, 0, 0]) < 1.2 && i >= md.n;

  function table(step: number, ean: boolean): string {
    const { c, pred } = st;
    const row = (a: string, b: string, s: string | number, cur = false, bold = false) => `<tr${cur ? ' class="cur"' : ''}><td>${bold ? `<b>${esc(a)}</b>` : esc(a)}</td><td>${esc(b)}</td><td>${bold ? `<b>${esc(String(s))}</b>` : esc(String(s))}</td></tr>`;
    const neg = (x: number) => String(x).replace('-', '−');
    const rows = c.parts.map((p) => row(p.what === 'vertex' || p.what === 'inner' ? p.el! : p.what === 'h' ? (st.s.id === 'b4cl4' ? 'Cl' : 'H') : p.what === 'co' ? 'CO' : T('charge'), p.what === 'charge' ? neg(-p.each).replace(/^(\d)/, '+$1') : `${p.k} × ${p.each}`, neg(p.k * p.each), step === 1));
    const base = c.parts.reduce((a, p) => a + p.k * p.each, 0);
    if (c.total !== base) rows.push(row(T('change'), '', neg(c.total - base).replace(/^(\d)/, '+$1'), step === 1));
    rows.push(row(T('total'), '', c.total, step === 1, true));
    if (ean) {
      rows.push(row(T('need'), `18 × ${c.n}`, 18 * c.n), row(T('bonds'), `(${18 * c.n} − ${c.total}) ÷ 2`, st.ean, true, true), row(T('edges'), '', md.edges.length, true, true));
    } else {
      if (step >= 2) rows.push(row(T('out'), `${c.n} × ${metal ? 12 : 2}`, `−${c.outside}`, step === 2), row(T('skel'), '', c.skeletal, step === 2, true));
      if (step >= 3) rows.push(row(T('pairs'), `${c.skeletal} ÷ 2`, c.pairs, step === 3, true), row(T('parent'), `${c.pairs} − 1`, c.pairs - 1, step === 3));
      if (step >= 4) {
        const k = c.total - (metal ? 14 : 4) * c.n;
        rows.push(row(T('occ'), pred.cls === 'none' ? '' : cls(st), c.n, true), row(T('formula', { m: metal ? 14 : 4 }), `${metal ? 14 : 4}n ${k < 0 ? '−' : '+'} ${Math.abs(k)}`, c.total, true));
      }
    }
    return `<table class="ktab"><thead><tr><th>${esc(T('thPart'))}</th><th>${esc(T('thN'))}</th><th>${esc(T('thSum'))}</th></tr></thead><tbody>${rows.join('')}</tbody></table>${!ean && step >= 3 ? `<p class="note">${esc(T(metal ? 'checkM' : 'check', { x: c.check }))}</p>` : ''}`;
  }

  /** level picture: occupied levels blue, empty ones grey, pairs as dots on the highest and lowest of them */
  function levelSvg(E: number[], occ: number): string {
    const lo = Math.min(E[0], -20) - 0.5;
    const hi = Math.min(6, E[occ + 4] ?? 6) + 0.5;
    const y = (e: number) => 14 + ((hi - e) / (hi - lo)) * 168;
    const vis = E.map((e, i) => ({ e, i })).filter((x) => x.e < hi);
    // nearly equal levels side by side
    const groups: { e: number; i: number }[][] = [];
    for (const v of vis) { const g = groups[groups.length - 1]; if (g && v.e - g[0].e < 0.8) g.push(v); else groups.push([v]); }
    const lines = groups.map((g) => g.map((v, k) => {
      const w = Math.min(24, 200 / g.length - 5);
      const x = 128 + (k - (g.length - 1) / 2) * (w + 5);
      const on = v.i < occ;
      return `<line x1="${(x - w / 2).toFixed(1)}" x2="${(x + w / 2).toFixed(1)}" y1="${y(v.e).toFixed(1)}" y2="${y(v.e).toFixed(1)}" stroke="${on ? '#155e7a' : '#8b97a3'}" stroke-width="2.4"/>${on ? `<circle cx="${(x - 3).toFixed(1)}" cy="${(y(v.e) - 3.6).toFixed(1)}" r="1.8" fill="#155e7a"/><circle cx="${(x + 3).toFixed(1)}" cy="${(y(v.e) - 3.6).toFixed(1)}" r="1.8" fill="#155e7a"/>` : ''}`;
    }).join('')).join('');
    return `<p class="note" style="margin-top:10px">${esc(T('lev'))}</p><svg viewBox="0 0 256 200" role="img" aria-label="${esc(T('levA', { n: occ }))}" style="width:100%;max-width:300px"><line x1="12" x2="12" y1="190" y2="10" stroke="#5a6673"/><path d="M12 6l-3 7h6z" fill="#5a6673"/><text x="18" y="14" font-size="11" fill="#5a6673">E</text>${lines}<text x="252" y="${(y(E[occ - 1]) + 13).toFixed(1)}" font-size="10.5" text-anchor="end" fill="#155e7a">${esc(T('occL'))}</text><text x="252" y="${(y(E[occ]) - 6).toFixed(1)}" font-size="10.5" text-anchor="end" fill="#5a6673">${esc(T('empL'))}</text></svg>`;
  }

  function text(step: number, ean: boolean, keep: boolean, de: number): string {
    const { s, c, pred, own } = st;
    const v = { name: s.name, t: c.total, o: c.outside, k: c.skeletal, p: c.pairs, N: pred.N, n: c.n };
    const out: string[] = [];
    if (keep) return de > 0 ? T('keepT', { k: de, n: c.n, g: cls(st) }) : T('keepM', { k: -de });
    if (ean) {
      out.push(T('e1', { n: c.n, w: 18 * c.n, t: c.total, d: 18 * c.n - c.total, y: st.ean }));
      out.push(!own ? T('eC', { y: st.ean, e: md.edges.length }) : st.ean === md.edges.length ? T('eY', { e: md.edges.length }) : T('eN', { e: md.edges.length, note: st.agrees === false || pred.cls === 'none' ? s.note : '' }));
      return out.join('');
    }
    if (!own) {
      const tw = twin(data, st);
      out.push(T('changed', { n: c.n, p: c.pairs, z: c.total }));
      out.push(T('s4', { ...v, gone: gone(st) }));
      if (tw) out.push(T('twin', { name: tw.name }));
      if (pred.missing) out.push(T('which'));
      return out.join('');
    }
    if (step === 1) out.push(T('s1', v));
    else if (step === 2) out.push(T(metal ? 's2t' : 's2m', v));
    else if (pred.cls === 'none') out.push(T('s3none', v), T('no', { note: s.note }));
    else if (step === 3) out.push(T('s3', { ...v, shape: T(`P${pred.N}` as K) }));
    else out.push(T('s4', { ...v, gone: gone(st) }), st.agrees ? T('yes') + s.note : T('no', { note: s.note }));
    out.push(md.measured && md.rmsd !== null ? T('measured', { r: md.rmsd.toFixed(2) }) : T('ideal') + (metal ? T('ligs') : ''));
    return out.join('');
  }

  return {
    params(v) {
      const p: ParamSpec[] = [{ id: 'sp', label: T('sp'), type: 'select', options: data.species.map((s) => ({ value: s.id, label: s.name })) }];
      if (metal) p.push({ id: 'rule', label: T('rule'), type: 'select', options: [{ value: 'wade', label: T('wade') }, { value: 'ean', label: T('ean') }] });
      if (v.rule !== 'ean') p.push({ id: 'step', label: T('step'), type: 'int', min: 1, max: 4, step: 1 });
      p.push({ id: 'de', label: T('de'), type: 'int', min: -1, max: 2, step: 1 }, { id: 'dv', label: T('dv'), type: 'int', min: -2, max: 1, step: 1 });
      if (!metal && Number(v.de) !== 0 && Number(v.dv) === 0) p.push({ id: 'keep', label: T('keep'), type: 'toggle' });
      p.push({ id: 'lig', label: T('lig'), type: 'toggle' });
      return p;
    },
    constrain(v) {
      const sp = data.species.some((s) => s.id === v.sp) ? String(v.sp) : data.species[0].id;
      const int = (x: unknown, lo: number, hi: number, d: number) => { const k = Math.round(Number(x ?? d)); return Math.max(lo, Math.min(hi, Number.isFinite(k) ? k : d)); };
      let de = int(v.de, -1, 2, 0);
      let dv = int(v.dv, -2, 1, 0);
      while (!allowed(data, sp, de, dv)) { if (dv && (Math.abs(dv) >= Math.abs(de) || !de)) dv -= Math.sign(dv); else de -= Math.sign(de); }
      return { sp, rule: v.rule === 'ean' ? 'ean' : 'wade', step: int(v.step, 1, 4, 4), de, dv, keep: v.keep === true && de !== 0 && dv === 0, lig: v.lig !== false };
    },
    async set(v) {
      now = v;
      const [de, dv] = [Number(v.de), Number(v.dv)];
      st = state(data, String(v.sp), de, dv);
      const keep = !metal && v.keep === true && de !== 0;
      const ean = metal && v.rule === 'ean';
      const free = !st.own && !keep;
      md = st.own || keep ? model(st.s) : build(predicted(st.pred)!, st.s, false);
      const step = st.own && !ean ? Number(v.step) : 4;
      concl = text(step, ean, keep, de);
      draw(step, v.lig !== false);
      let svg = '';
      side.innerHTML = table(step, ean);
      gap = 0;
      if (!metal) {
        const key = free ? `N${st.pred.N}-${st.pred.missing}+${st.pred.caps}` : st.s.id;
        const E = await energies(key, md.atoms);
        if (dead || now !== v) return;
        const occ = occupied(st.c, md.atoms);
        gap = E[occ] - E[occ - 1];
        svg = levelSvg(E, occ);
      }
      side.innerHTML = table(step, ean) + svg;
    },
    conclusion: () => concl,
    canvas: () => { stage.render(); return stage.cv; },
    hint: () => T('hint'),
    legend: () => `<div><span class="sw" style="background:#155e7a;opacity:.45"></span>${esc(T('legFace'))}　<span class="sw" style="background:#c8372d;opacity:.6"></span>${esc(T('legHole'))}</div><div>${esc(T('legEdge'))}</div>`,
    debug: () => ({ species: st.s.id, total: st.c.total, skeletal: st.c.skeletal, pairs: st.c.pairs, n: st.c.n, cls: st.pred.cls, parent: st.pred.N, agrees: st.agrees, edges: md.edges.length, ean: st.ean, measured: md.measured, rmsd: md.rmsd, gap }),
    destroy() {
      dead = true;
      worker?.terminate();
      worker = null;
      waiting.clear();
      stage.destroy();
    },
  };
}

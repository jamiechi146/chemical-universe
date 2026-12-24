// Four modes of the visualization type "molecule-3d" for coordination compounds; all geometry comes from
// src/knowledge/complex.ts.
//   coord-poly     coordination polyhedra (CN 2-9) with real examples; angles and repulsion compared
//   coord-isomers  two structures side by side; the program decides whether they are the same, enantiomers,
//                  diastereomers or constitutional isomers
//   coord-chiral   delta / lambda from the skew lines of each pair of chelate rings; mirror image
//   coord-chelate  delta / lambda of an en ring from its torsion angle; lel / ob combinations of a tris(en) complex
import { esc } from '../../dom.ts';
import { t } from '../../i18n/index.ts';
import { dict } from '../../i18n/local.ts';
import * as C from '../complex.ts';
import { analyse, apply, dot, groupText, isChiral, unit, type Mat, type SymAtom, type Vec } from '../symmetry.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { Stage } from './ball-stick.ts';

const BLUE = 0x155e7a;
const RED = 0xc8372d;
const GREEN = 0x2c6e3f;
const VIOLET = 0x6a3fa0;

const T = dict({
  zh: {
    cn: '配位数', shape: '多面体', ex: '实例', faces: '显示多面体的面', ang: '标出相邻键角',
    line: '直线形', triangle: '平面三角形', tetrahedron: '四面体', square: '平面四方形', tbp: '三角双锥', spy: '四方锥', octahedron: '八面体', prism: '三棱柱', pbp: '五角双锥', coct: '加冠八面体', ctp: '加冠三棱柱', sap: '四方反棱柱', dodecahedron: '三角十二面体', cube: '立方体', ttp: '三加冠三棱柱', csap: '加冠四方反棱柱',
    polySum: '{name}：配位数 {cn}，{s}（点群 {g}）。相邻键角 {a}。', donor: '这里只画出配位原子。', least: '在配位数 {cn} 的几种多面体中，它的配体间排斥最小。', more: '它的配体间排斥比{b}大 {p}%。', close: '两者相差很小，很容易互相转变。', only: '这个配位数只列出这一种多面体。',
    tA: '键角', tN: '个数', tS: '多面体', tE: '排斥能（最小 = 1）', tF: '面 / 棱', src: '实例出处', legLen: '键长统一画，不按比例', legCpk: '原子颜色按 CPK 惯例', legFace: '多面体的面', ariaP: '{name} 的三维模型，{s}，配位数 {cn}',
    fam: '组成', a: '结构 A（第几种摆法）', b: '结构 B（第几种摆法）', la: '结构 A', lb: '结构 B', fit: '把 B 转到与 A 重合',
    cis: '顺式（cis）', trans: '反式（trans）', fac: '面式（fac）', mer: '经式（mer）',
    same: 'A 和 B 是同一种结构：把 B 旋转以后，每个配体都与 A 重合。', enant: 'A 和 B 是对映体：试过 {n} 种旋转都不能重合，B 的镜像却能与 A 重合。', dia: 'A 和 B 是几何异构体：试过 {n} 种旋转，B 和它的镜像都不能与 A 重合。', isA: 'A 是{x}，B 是{y}。', opp: '相对的配体：A 为 {x}，B 为 {y}。',
    count: '这个组成共有 {p} 种摆法，去掉重复后只有 {n} 种立体异构体', pairs0: '，都不是手性的。', pairs: '，其中有 {k} 对对映体。',
    cSame: 'A 和 B 选的是同一种化合物。', linkage: '键合异构：配体相同，但与金属相连的原子不同。', hydrate: '水合异构：总组成相同，配位的水分子数不同。', ionization: '电离异构：总组成相同，内界和外界的离子互换。', coordination: '配位异构：总组成相同，配体在两个金属之间的分配不同。', different: '两者的总组成不同，不是异构体。', comp: '两者的总组成都是 {x}。', inner: '内界', outer: '外界', none: '无',
    tI: '异构体', tC: '摆法数', tH: '手性', yes: '有', no: '无', opposite: '相对的配体', legA: '左：A，右：B', legFree: '外界的离子或分子：与金属没有连线', ariaI: '{f} 的两种结构并排：{r}',
    cpx: '配合物', hand: '结构', h1: '原结构', h2: '镜像', both: '并排显示原结构和镜像', pair: '比较哪两个环', p0: '不显示', view: '视角', free: '自由', front: '沿两条线的公垂线看', c3: '沿三重轴看', sideV: '垂直于三重轴看', ringNo: '环 {i} 与环 {j}',
    cw: '前面的线相对后面的线{d}转 {a}°，是 {s}。', shared: '共用一个配位原子，不参与判定', coplanar: '两个环共面，不参与判定', all: '{n} 对环都是 {s}，所以整个配合物是 {s}。', mixed: '各对环分别是 {s}，按约定全部写出。', nil: '没有符合条件的环对，不用 Δ 或 Λ 标记。',
    chiral: '点群 {g}，没有对称面、反演中心或旋转反映轴；试过 {n} 种旋转，都不能与镜像重合，所以是手性的。', achiral: '点群 {g}，有对称面或反演中心；旋转后能与镜像重合，所以没有手性。', bothT: '左边是{x}，右边是{y}。',
    tP: '环对', tT: '夹角', tR: '结果', legFront: '前面的线', legBack: '后面的线', legDash: '虚线：把后面的线平移到前面', legMir: '镜面', ariaC: '{name}，{s}',
    sys: '显示', single: '单个 en 环', tris: '[Co(en)₃]³⁺', tau: 'N–C–C–N 扭转角 / 度', H: '显示氢原子', prop: '螺旋桨手性', r: '环 {i} 的构象', temp: '温度 / K',
    ringS: '扭转角 {t}°：C–C 线相对 N–N 线{d}转 {a}°，构象是 {s}。', ringO: '反方向扭转就得到 {s}，两者互为镜像。', ring0: '扭转角为 0：五个原子共面，C–C 线与 N–N 线平行，没有手性。平面环是 δ 与 λ 互变的中间形状。', cwise: '顺时针', ccwise: '逆时针', strain: 'N–C–C 键角现在是 {a}°；环越平，这个角越偏离四面体角，相邻的 C–H 也越接近重叠。',
    trisS: '{h}({c})：{n} 个环是 lel（C–C 键与三重轴的夹角 {x}），{m} 个环是 ob（{y}）。', trisN: '{h} 构型中，{l} 环是 lel，{o} 环是 ob。', trisE: '按“每个 ob 环多 {e} kJ/mol”估算，{f} 在 {T} K 下占 {p}%。', trisM: '占比最大的是 {f}：能量最低的一种只有 1 种排法，它有 3 种。', trisM0: '占比最大的是 {f}，能量最低。',
    tK: '组合', tG: '排法数', tEn: '相对能量 / kJ·mol⁻¹（估算）', tSh: '占比（估算）', skewA: '两线夹角', torsion: '扭转角', hand2: '构象', legLel: 'lel：C–C 键近于平行三重轴', legOb: 'ob：C–C 键倾斜', legAxis: '三重轴', legNN: 'N–N 线（后）', legCC: 'C–C 线（前）', gapSrc: '能量差的出处', planar: '平面', ariaR: 'en 螯合环，扭转角 {t} 度，{s}', ariaT: '三个 en 环的配合物，{s}',
  },
  en: {
    cn: 'Coordination number', shape: 'Polyhedron', ex: 'Example', faces: 'Show the faces', ang: 'Show neighbouring bond angles',
    line: 'linear', triangle: 'trigonal planar', tetrahedron: 'tetrahedron', square: 'square planar', tbp: 'trigonal bipyramid', spy: 'square pyramid', octahedron: 'octahedron', prism: 'trigonal prism', pbp: 'pentagonal bipyramid', coct: 'capped octahedron', ctp: 'capped trigonal prism', sap: 'square antiprism', dodecahedron: 'trigonal dodecahedron', cube: 'cube', ttp: 'tricapped trigonal prism', csap: 'capped square antiprism',
    polySum: '{name}: coordination number {cn}, {s} (point group {g}). Neighbouring bond angles {a}. ', donor: 'Only the donor atoms are drawn.', least: 'Of the polyhedra listed for coordination number {cn}, this one has the least repulsion between ligands.', more: 'Its ligand repulsion is {p}% larger than that of the {b}.', close: 'The difference is small, so the two interconvert easily.', only: 'This is the only polyhedron listed for this coordination number.',
    tA: 'Angle', tN: 'Count', tS: 'Polyhedron', tE: 'Repulsion (least = 1)', tF: 'Faces / edges', src: 'Source of the example', legLen: 'all bonds drawn equally long', legCpk: 'CPK atom colours', legFace: 'faces of the polyhedron', ariaP: '3D model of {name}, {s}, coordination number {cn}',
    fam: 'Composition', a: 'Structure A (arrangement no.)', b: 'Structure B (arrangement no.)', la: 'Structure A', lb: 'Structure B', fit: 'Turn B onto A',
    cis: 'cis', trans: 'trans', fac: 'fac', mer: 'mer',
    same: 'A and B are the same structure: after a rotation every ligand of B lies on one of A.', enant: 'A and B are enantiomers: none of the {n} rotations makes them coincide, but the mirror image of B fits A.', dia: 'A and B are geometric isomers: none of the {n} rotations makes B or its mirror image coincide with A.', isA: 'A is {x}, B is {y}.', opp: 'Opposite ligands: {x} in A, {y} in B.',
    count: 'This composition has {p} arrangements but only {n} different stereoisomers', pairs0: ', none of them chiral.', pairs: ', including {k} pair(s) of enantiomers.',
    cSame: 'A and B are the same compound.', linkage: 'Linkage isomers: same ligands, bound through different atoms.', hydrate: 'Hydrate isomers: same composition, different numbers of coordinated water molecules.', ionization: 'Ionization isomers: same composition, ions exchanged between the inner and the outer sphere.', coordination: 'Coordination isomers: same composition, ligands distributed differently between two metals.', different: 'The compositions differ, so these are not isomers.', comp: 'Both have the composition {x}.', inner: 'inner sphere', outer: 'outer sphere', none: 'none',
    tI: 'Isomer', tC: 'Arrangements', tH: 'Chiral', yes: 'yes', no: 'no', opposite: 'opposite ligands', legA: 'left: A, right: B', legFree: 'outer-sphere ions or molecules: not joined to the metal', ariaI: 'Two structures of {f} side by side: {r}',
    cpx: 'Complex', hand: 'Structure', h1: 'original', h2: 'mirror image', both: 'Show original and mirror image together', pair: 'Rings compared', p0: 'none', view: 'View', free: 'free', front: 'along the common perpendicular', c3: 'along the threefold axis', sideV: 'across the threefold axis', ringNo: 'rings {i} and {j}',
    cw: 'The front line is turned from the back line by {a}° {d}: {s}. ', shared: 'share a donor atom, not counted', coplanar: 'coplanar, not counted', all: 'All {n} pairs of rings are {s}, so the complex is {s}.', mixed: 'The pairs of rings are {s}; by convention all are given.', nil: 'No pair of rings qualifies, so neither Δ nor Λ is used.',
    chiral: 'Point group {g} has no mirror plane, inversion centre or improper axis; none of the {n} rotations brings the complex onto its mirror image, so it is chiral.', achiral: 'Point group {g} has a mirror plane or an inversion centre; the complex can be turned onto its mirror image, so it is not chiral.', bothT: 'Left: {x}, right: {y}.',
    tP: 'Rings', tT: 'Angle', tR: 'Result', legFront: 'front line', legBack: 'back line', legDash: 'dashed: back line shifted to the front', legMir: 'mirror plane', ariaC: '{name}, {s}',
    sys: 'Show', single: 'one en ring', tris: '[Co(en)₃]³⁺', tau: 'N–C–C–N torsion / degrees', H: 'Show hydrogen atoms', prop: 'Propeller', r: 'Ring {i}', temp: 'Temperature / K',
    ringS: 'Torsion angle {t}°: the C–C line is turned from the N–N line by {a}° {d}, so the conformation is {s}.', ringO: 'The opposite twist gives {s}, its mirror image.', ring0: 'Torsion angle 0: the five atoms lie in one plane and the C–C and N–N lines are parallel; there is no handedness. The flat ring lies between δ and λ.', cwise: 'clockwise', ccwise: 'counterclockwise', strain: 'The N–C–C angle is now {a}°; the flatter the ring, the further this angle is from tetrahedral and the closer the C–H bonds come to eclipsing.',
    trisS: '{h}({c}): {n} lel ring(s) (C–C bond at {x} to the threefold axis) and {m} ob ring(s) ({y}).', trisN: 'In the {h} complex a {l} ring is lel and a {o} ring is ob.', trisE: 'With {e} kJ/mol for each ob ring, {f} makes up {p}% at {T} K.', trisM: 'The most abundant is {f}: the lowest-energy form has only 1 arrangement, this one has 3.', trisM0: 'The most abundant is {f}, the lowest in energy.',
    tK: 'Combination', tG: 'Arrangements', tEn: 'Relative energy / kJ·mol⁻¹ (estimate)', tSh: 'Share (estimate)', skewA: 'Angle of the lines', torsion: 'Torsion angle', hand2: 'Conformation', legLel: 'lel: C–C bond nearly parallel to the axis', legOb: 'ob: C–C bond oblique', legAxis: 'threefold axis', legNN: 'N–N line (back)', legCC: 'C–C line (front)', gapSrc: 'Source of the energy difference', planar: 'planar', ariaR: 'en chelate ring, torsion angle {t} degrees, {s}', ariaT: 'complex with three en rings, {s}',
  },
  ja: {
    cn: '配位数', shape: '多面体', ex: '例', faces: '多面体の面を表示', ang: '隣り合う結合角を表示',
    line: '直線形', triangle: '平面三角形', tetrahedron: '四面体', square: '平面四角形', tbp: '三方両錐', spy: '四角錐', octahedron: '八面体', prism: '三角柱', pbp: '五方両錐', coct: '一冠八面体', ctp: '一冠三角柱', sap: '四角逆プリズム', dodecahedron: '三角十二面体', cube: '立方体', ttp: '三冠三角柱', csap: '一冠四角逆プリズム',
    polySum: '{name}：配位数 {cn}、{s}（点群 {g}）。隣り合う結合角 {a}。', donor: '配位原子だけを描いています。', least: '配位数 {cn} の多面体の中で、配位子間の反発が最も小さい形です。', more: '配位子間の反発は{b}より {p}% 大きくなります。', close: '差は小さく、互いに変わりやすい形です。', only: 'この配位数ではこの多面体だけを挙げています。',
    tA: '結合角', tN: '個数', tS: '多面体', tE: '反発（最小 = 1）', tF: '面 / 辺', src: '例の出典', legLen: '結合の長さは一律', legCpk: '原子の色は CPK', legFace: '多面体の面', ariaP: '{name} の 3D モデル、{s}、配位数 {cn}',
    fam: '組成', a: '構造 A（配置の番号）', b: '構造 B（配置の番号）', la: '構造 A', lb: '構造 B', fit: 'B を回して A に重ねる',
    cis: 'シス（cis）', trans: 'トランス（trans）', fac: 'fac', mer: 'mer',
    same: 'A と B は同じ構造です。B を回転すると、すべての配位子が A と重なります。', enant: 'A と B は鏡像異性体です。{n} 通りの回転では重なりませんが、B の鏡像は A と重なります。', dia: 'A と B は幾何異性体です。{n} 通りの回転でも、B もその鏡像も A と重なりません。', isA: 'A は{x}、B は{y}。', opp: '向かい合う配位子：A は {x}、B は {y}。',
    count: 'この組成の配置は {p} 通りですが、重複を除くと立体異性体は {n} 種', pairs0: 'で、キラルなものはありません。', pairs: 'で、鏡像異性体が {k} 組あります。',
    cSame: 'A と B は同じ化合物です。', linkage: '結合異性体：配位子は同じで、金属に結合する原子が異なります。', hydrate: '水和異性体：組成は同じで、配位した水の数が異なります。', ionization: 'イオン化異性体：組成は同じで、内圏と外圏のイオンが入れ替わっています。', coordination: '配位異性体：組成は同じで、二つの金属への配位子の分かれ方が異なります。', different: '組成が異なるので異性体ではありません。', comp: 'どちらの組成も {x} です。', inner: '内圏', outer: '外圏', none: 'なし',
    tI: '異性体', tC: '配置の数', tH: 'キラル', yes: 'はい', no: 'いいえ', opposite: '向かい合う配位子', legA: '左：A、右：B', legFree: '外圏のイオンや分子：金属と線で結ばない', ariaI: '{f} の二つの構造：{r}',
    cpx: '錯体', hand: '構造', h1: '元の構造', h2: '鏡像', both: '元の構造と鏡像を並べる', pair: '比べる環', p0: '表示しない', view: '視点', free: '自由', front: '共通垂線に沿って見る', c3: '三回軸に沿って見る', sideV: '三回軸に垂直に見る', ringNo: '環 {i} と環 {j}',
    cw: '手前の線は奥の線から{d}に {a}° 回っているので {s} です。', shared: '配位原子を共有するので数えない', coplanar: '同一平面なので数えない', all: '{n} 組の環がすべて {s} なので、錯体は {s} です。', mixed: '環の組は {s} で、規約ではすべて書きます。', nil: '条件に合う環の組がないので、Δ や Λ は付けません。',
    chiral: '点群 {g} には鏡面、対称心、回映軸がありません。{n} 通りの回転でも鏡像と重ならないので、キラルです。', achiral: '点群 {g} には鏡面または対称心があります。回転すると鏡像と重なるので、キラルではありません。', bothT: '左は{x}、右は{y}。',
    tP: '環の組', tT: '角度', tR: '結果', legFront: '手前の線', legBack: '奥の線', legDash: '破線：奥の線を手前に平行移動', legMir: '鏡面', ariaC: '{name}、{s}',
    sys: '表示', single: 'en 環一つ', tris: '[Co(en)₃]³⁺', tau: 'N–C–C–N ねじれ角 / 度', H: '水素原子を表示', prop: 'プロペラの向き', r: '環 {i} の配座', temp: '温度 / K',
    ringS: 'ねじれ角 {t}°：C–C の線は N–N の線から{d}に {a}° 回っていて、配座は {s} です。', ringO: '逆にねじると鏡像の {s} になります。', ring0: 'ねじれ角 0：五つの原子が同一平面にあり、C–C と N–N の線は平行で、キラリティーはありません。平面の環は δ と λ の中間の形です。', cwise: '時計回り', ccwise: '反時計回り', strain: 'N–C–C 角は {a}° です。環が平らになるほど四面体角からずれ、C–H 結合は重なり形に近づきます。',
    trisS: '{h}({c})：lel の環が {n} 個（C–C 結合と三回軸の角度 {x}）、ob の環が {m} 個（{y}）。', trisN: '{h} の錯体では {l} 環が lel、{o} 環が ob です。', trisE: 'ob の環一つにつき {e} kJ/mol として、{f} は {T} K で {p}% です。', trisM: '最も多いのは {f} です。最低エネルギーの形は 1 通り、この形は 3 通りあります。', trisM0: '最も多いのは、エネルギーが最低の {f} です。',
    tK: '組み合わせ', tG: '通り', tEn: '相対エネルギー / kJ·mol⁻¹（推定）', tSh: '割合（推定）', skewA: '二つの線の角度', torsion: 'ねじれ角', hand2: '配座', legLel: 'lel：C–C 結合が三回軸にほぼ平行', legOb: 'ob：C–C 結合が斜め', legAxis: '三回軸', legNN: 'N–N の線（奥）', legCC: 'C–C の線（手前）', gapSrc: 'エネルギー差の出典', planar: '平面', ariaR: 'en キレート環、ねじれ角 {t} 度、{s}', ariaT: 'en 環三つの錯体、{s}',
  },
  fi: {
    cn: 'Koordinaatioluku', shape: 'Monitahokas', ex: 'Esimerkki', faces: 'Näytä tahkot', ang: 'Näytä vierekkäiset sidoskulmat',
    line: 'lineaarinen', triangle: 'tasokolmio', tetrahedron: 'tetraedri', square: 'tasoneliö', tbp: 'trigonaalinen bipyramidi', spy: 'neliöpyramidi', octahedron: 'oktaedri', prism: 'kolmioprisma', pbp: 'pentagonaalinen bipyramidi', coct: 'yksihuippuinen oktaedri', ctp: 'yksihuippuinen kolmioprisma', sap: 'neliöantiprisma', dodecahedron: 'trigonaalinen dodekaedri', cube: 'kuutio', ttp: 'kolmihuippuinen kolmioprisma', csap: 'yksihuippuinen neliöantiprisma',
    polySum: '{name}: koordinaatioluku {cn}, {s} (pisteryhmä {g}). Vierekkäiset sidoskulmat {a}. ', donor: 'Vain donoriatomit on piirretty.', least: 'Koordinaatioluvun {cn} monitahokkaista tässä ligandien hylkiminen on pienin.', more: 'Ligandien hylkiminen on {p} % suurempi kuin muodossa {b}.', close: 'Ero on pieni, joten muodot muuttuvat helposti toisikseen.', only: 'Tälle koordinaatioluvulle on vain tämä monitahokas.',
    tA: 'Kulma', tN: 'Määrä', tS: 'Monitahokas', tE: 'Hylkiminen (pienin = 1)', tF: 'Tahkot / särmät', src: 'Esimerkin lähde', legLen: 'sidokset piirretty yhtä pitkiksi', legCpk: 'atomien CPK-värit', legFace: 'monitahokkaan tahkot', ariaP: '{name}, 3D-malli, {s}, koordinaatioluku {cn}',
    fam: 'Koostumus', a: 'Rakenne A (järjestys nro)', b: 'Rakenne B (järjestys nro)', la: 'Rakenne A', lb: 'Rakenne B', fit: 'Kierrä B A:n päälle',
    cis: 'cis', trans: 'trans', fac: 'fac', mer: 'mer',
    same: 'A ja B ovat sama rakenne: kierron jälkeen B:n kaikki ligandit osuvat A:n ligandeihin.', enant: 'A ja B ovat enantiomeereja: mikään {n} kierrosta ei saa niitä yhtymään, mutta B:n peilikuva sopii A:han.', dia: 'A ja B ovat geometrisia isomeereja: mikään {n} kierrosta ei saa B:tä eikä sen peilikuvaa yhtymään A:han.', isA: 'A on {x}, B on {y}.', opp: 'Vastakkaiset ligandit: A {x}, B {y}.',
    count: 'Tällä koostumuksella on {p} järjestystä, mutta vain {n} eri stereoisomeeria', pairs0: ', joista yksikään ei ole kiraalinen.', pairs: ', joista enantiomeeripareja on {k}.',
    cSame: 'A ja B ovat sama yhdiste.', linkage: 'Sidosisomeerit: samat ligandit, sitoutuminen eri atomin kautta.', hydrate: 'Hydraatti-isomeerit: sama koostumus, eri määrä koordinoitunutta vettä.', ionization: 'Ionisaatioisomeerit: sama koostumus, ionit vaihtaneet paikkaa sisä- ja ulkokehän välillä.', coordination: 'Koordinaatioisomeerit: sama koostumus, ligandit jakautuneet eri tavoin kahdelle metallille.', different: 'Koostumukset eroavat, joten nämä eivät ole isomeereja.', comp: 'Molempien koostumus on {x}.', inner: 'sisäkehä', outer: 'ulkokehä', none: 'ei mitään',
    tI: 'Isomeeri', tC: 'Järjestyksiä', tH: 'Kiraalinen', yes: 'kyllä', no: 'ei', opposite: 'vastakkaiset ligandit', legA: 'vasen: A, oikea: B', legFree: 'ulkokehän ionit tai molekyylit: ei viivaa metalliin', ariaI: 'Kaksi rakennetta rinnakkain, {f}: {r}',
    cpx: 'Kompleksi', hand: 'Rakenne', h1: 'alkuperäinen', h2: 'peilikuva', both: 'Näytä alkuperäinen ja peilikuva', pair: 'Vertailtavat renkaat', p0: 'ei mitään', view: 'Katselusuunta', free: 'vapaa', front: 'yhteistä normaalia pitkin', c3: 'kolmitahoista akselia pitkin', sideV: 'kohtisuoraan akselia vastaan', ringNo: 'renkaat {i} ja {j}',
    cw: 'Etummainen viiva on kiertynyt takimmaisesta {a}° {d}: {s}. ', shared: 'yhteinen donoriatomi, ei lasketa', coplanar: 'samassa tasossa, ei lasketa', all: 'Kaikki {n} rengasparia ovat {s}, joten kompleksi on {s}.', mixed: 'Rengasparit ovat {s}; sovitusti kaikki kirjoitetaan.', nil: 'Yksikään rengaspari ei kelpaa, joten Δ- tai Λ-merkintää ei käytetä.',
    chiral: 'Pisteryhmässä {g} ei ole peilitasoa, inversiokeskusta eikä kiertopeilausakselia; mikään {n} kierrosta ei vie kompleksia peilikuvansa päälle, joten se on kiraalinen.', achiral: 'Pisteryhmässä {g} on peilitaso tai inversiokeskus; kompleksi voidaan kiertää peilikuvansa päälle, joten se ei ole kiraalinen.', bothT: 'Vasemmalla {x}, oikealla {y}.',
    tP: 'Renkaat', tT: 'Kulma', tR: 'Tulos', legFront: 'etummainen viiva', legBack: 'takimmainen viiva', legDash: 'katkoviiva: takimmainen viiva siirretty eteen', legMir: 'peilitaso', ariaC: '{name}, {s}',
    sys: 'Näytä', single: 'yksi en-rengas', tris: '[Co(en)₃]³⁺', tau: 'N–C–C–N-kiertokulma / astetta', H: 'Näytä vetyatomit', prop: 'Potkurin kätisyys', r: 'Rengas {i}', temp: 'Lämpötila / K',
    ringS: 'Kiertokulma {t}°: C–C-viiva on kiertynyt N–N-viivasta {a}° {d}, joten konformaatio on {s}.', ringO: 'Vastakkainen kierto antaa peilikuvan {s}.', ring0: 'Kiertokulma 0: viisi atomia on samassa tasossa ja C–C- ja N–N-viivat ovat yhdensuuntaiset; kätisyyttä ei ole. Tasomainen rengas on δ:n ja λ:n välissä.', cwise: 'myötäpäivään', ccwise: 'vastapäivään', strain: 'N–C–C-kulma on nyt {a}°; mitä tasaisempi rengas, sitä kauempana kulma on tetraedrikulmasta ja sitä lähempänä C–H-sidokset ovat eklipsistä asentoa.',
    trisS: '{h}({c}): {n} lel-rengasta (C–C-sidoksen kulma akseliin {x}) ja {m} ob-rengasta ({y}).', trisN: '{h}-kompleksissa {l}-rengas on lel ja {o}-rengas ob.', trisE: 'Kun jokainen ob-rengas maksaa {e} kJ/mol, {f} muodostaa {p} % lämpötilassa {T} K.', trisM: 'Yleisin on {f}: energialtaan alimmalla muodolla on vain 1 järjestys, tällä 3.', trisM0: 'Yleisin on energialtaan alin {f}.',
    tK: 'Yhdistelmä', tG: 'Järjestyksiä', tEn: 'Suhteellinen energia / kJ·mol⁻¹ (arvio)', tSh: 'Osuus (arvio)', skewA: 'Viivojen kulma', torsion: 'Kiertokulma', hand2: 'Konformaatio', legLel: 'lel: C–C-sidos lähes akselin suuntainen', legOb: 'ob: C–C-sidos vino', legAxis: 'kolmitahoinen akseli', legNN: 'N–N-viiva (takana)', legCC: 'C–C-viiva (edessä)', gapSrc: 'Energiaeron lähde', planar: 'tasomainen', ariaR: 'en-kelaattirengas, kiertokulma {t} astetta, {s}', ariaT: 'kolmen en-renkaan kompleksi, {s}',
  },
});
type K = Parameters<typeof T>[0];
const deg = (a: number) => `${a.toFixed(1)}°`;
const swatch = (color: number, text: string) => `<div><span class="sw" style="background:#${color.toString(16).padStart(6, '0')}"></span>${esc(text)}</div>`;
const num = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d);
const SIGN = { D: 'Δ', L: 'Λ', '0': '–' } as const;
const RSIGN = { D: 'δ', L: 'λ', '0': '–' } as const;
const table = (head: string[], rows: { c: string[]; cur?: boolean }[]) =>
  `<table class="ktab"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr${r.cur ? ' class="cur"' : ''}>${r.c.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
/** the page asks for the legend once, before the first drawing; afterwards the wrapper below rewrites it */
const live = (html: string) => `<div class="cxlg">${html}</div>`;
/** data direction seen as a camera direction (the data z axis points up on the screen) */
const cam = (v: Vec): Vec => [v[0], v[2], -v[1]];

function drawModel(st: Stage, m: C.Model, at: Vec = [0, 0, 0], turn: Mat | null = null) {
  const p = m.atoms.map((a) => C.add(turn ? apply(turn, a.p) : a.p, at));
  m.atoms.forEach((a, i) => st.atom(a.el, p[i], 1, i === 0 ? 1.05 : 0.85));
  for (const [a, b, o] of m.bonds) st.bond(p[a], p[b], o);
}

/** stage that keeps a wide picture (half width w, half height h) in view when the panel changes its shape */
function framed(host: HTMLElement) {
  const st = new Stage(host);
  let box: { w: number; h: number; dir: Vec } | null = null;
  const fit = () => {
    if (!box) return;
    const a = (host.clientWidth || 300) / (host.clientHeight || 300);
    st.view(a * 0.95 >= 1 ? Math.max(box.h, box.w / (a * 0.95)) : Math.max(box.w, box.h * a), box.dir);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  return {
    st,
    frame(w: number, h: number, dir: Vec, reset = false) {
      box = { w, h, dir };
      fit();
      if (reset) st.orbit.reset();
    },
    destroy() {
      ro.disconnect();
      st.destroy();
    },
  };
}

/* ---------- polyhedra ---------- */
function mountPoly(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as C.PolyData;
  const f = framed(host);
  const { st } = f;
  const cns = [...new Set(data.examples.map((e) => C.cnOf(e.shape)))].sort((a, b) => a - b);
  let v = { cn: 6, shape: 'octahedron' as C.Shape, ex: '', faces: true, ang: true };
  const of = (s: C.Shape) => data.examples.filter((e) => e.shape === s);
  const constrain = (p: ParamValues): ParamValues => {
    const cn = Math.round(num(p.cn, cns[0], cns[cns.length - 1], 6));
    const list = C.shapesFor(cn);
    const shape = list.includes(p.shape as C.Shape) ? (p.shape as C.Shape) : list[0];
    return { cn, shape, ex: of(shape).some((e) => e.id === p.ex) ? (p.ex as string) : of(shape)[0].id, faces: p.faces !== false, ang: p.ang !== false };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    return [
      { id: 'cn', label: T('cn'), type: 'int', min: cns[0], max: cns[cns.length - 1], step: 1 },
      { id: 'shape', label: T('shape'), type: 'select', options: C.shapesFor(c.cn).map((s) => ({ value: s, label: T(s) })) },
      { id: 'ex', label: T('ex'), type: 'select', options: of(c.shape).map((e) => ({ value: e.id, label: e.name })) },
      { id: 'faces', label: T('faces'), type: 'toggle' },
      { id: 'ang', label: T('ang'), type: 'toggle' },
    ];
  };
  const ex = () => data.examples.find((e) => e.id === v.ex)!;
  /** angles of neighbouring vertices (edges of the polyhedron), equal ones together */
  const near = (s: C.Shape) => {
    const q = C.vertices(s);
    const pairs: [number, number][] = s === 'line' ? [[0, 1]] : C.edges(q);
    const out: { a: number; n: number; pair: [number, number] }[] = [];
    for (const [i, j] of pairs) {
      const a = C.angleOf(q[i], q[j]);
      const g = out.find((x) => Math.abs(x.a - a) < 0.05);
      if (g) g.n++;
      else out.push({ a, n: 1, pair: [i, j] });
    }
    return out.sort((x, y) => x.a - y.a);
  };
  const rank = () => C.shapesFor(v.cn).map((s) => ({ s, e: C.repulsion(C.vertices(s)) })).sort((a, b) => a.e - b.e);

  const set = async (p: ParamValues) => {
    const old = v.shape;
    v = constrain(p) as typeof v;
    const e = ex();
    const q = C.vertices(v.shape);
    const R = (i: number) => C.L0 * (e.long?.includes(i) ? 1.22 : 1);
    st.clear();
    const m: C.Model = { atoms: [{ el: e.metal, p: [0, 0, 0] }], bonds: [] };
    q.forEach((u, i) => C.attach(m, 0, Array.isArray(e.ligands) ? e.ligands[i] : e.ligands, u, R(i)));
    drawModel(st, m);
    const w = q.map((u, i) => C.times(u, R(i)));
    if (v.faces) {
      for (const x of C.faces(q)) st.polygon(x.idx.map((i) => w[i]), BLUE, 0.13);
      for (const [a, b] of C.edges(q)) st.stick(w[a], w[b], 0.022, BLUE);
    }
    const g = near(v.shape);
    if (v.ang) g.slice(0, 3).forEach((x, i) => {
      const at = st.arc(q[x.pair[0]], q[x.pair[1]], 0.75 + 0.2 * i, RED);
      st.label(deg(x.a), at, { color: '#b02a22', size: 0.32 });
    });
    const ext = Math.max(...m.atoms.map((a) => Math.hypot(...a.p))) + 0.35;
    f.frame(ext, ext, [0.62, 0.36, 0.7], old !== v.shape);
    const r = rank();
    side.innerHTML = table([T('tA'), T('tN')], g.map((x) => ({ c: [deg(x.a), String(x.n)] })))
      + (r.length > 1 ? table([T('tS'), T('tE')], r.map((x) => ({ c: [T(x.s), (x.e / r[0].e).toFixed(3)], cur: x.s === v.shape }))) : '')
      + `<p class="kfig">${esc(T('src'))}: ${esc(e.source)}</p>`;
    st.cv.setAttribute('aria-label', T('ariaP', { name: e.name, s: T(v.shape), cn: v.cn }));
    st.invalidate();
  };
  return {
    params, constrain, set,
    conclusion() {
      const e = ex();
      const r = rank();
      const out = [T('polySum', { name: e.name, cn: v.cn, s: T(v.shape), g: groupText(C.groupOf(v.shape)), a: near(v.shape).map((x) => deg(x.a)).join(t('listSep')) })];
      if (r.length === 1) out.push(T('only'));
      else if (r[0].s === v.shape) out.push(T('least', { cn: v.cn }));
      else {
        const k = (r.find((x) => x.s === v.shape)!.e / r[0].e - 1) * 100;
        out.push(T('more', { b: T(r[0].s), p: k.toFixed(1) }));
        if (k < 2) out.push(T('close'));
      }
      if (e.donorOnly) out.push(T('donor'));
      if (e.note) out.push(e.note);
      return out.map((x) => x.trim()).join(' ');
    },
    legend: () => live((v.faces && v.shape !== 'line' ? swatch(BLUE, T('legFace')) : '') + `<div>${esc(T('legCpk'))}</div><div>${esc(T('legLen'))}</div>`),
    canvas: () => (st.render(), st.cv),
    debug: () => {
      const q = C.vertices(v.shape);
      return { mode: 'coord-poly', cn: v.cn, shape: v.shape, group: analyse([{ el: 'M', x: 0, y: 0, z: 0 }, ...q.map(([x, y, z]): SymAtom => ({ el: 'X', x, y, z }))]).name, angles: near(v.shape).map((x) => [x.n, Number(x.a.toFixed(2))]), order: rank().map((x) => x.s) };
    },
    destroy() {
      f.destroy();
      side.innerHTML = '';
    },
  };
}

/* ---------- isomers ---------- */
function mountIsomers(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as C.IsoData;
  const f = framed(host);
  const { st } = f;
  const lists = new Map<string, { list: C.Placement[]; cls: C.IsomerClass[]; of: number[] }>();
  const enumerate = (x: C.StereoFamily) => {
    let e = lists.get(x.id);
    if (!e) {
      const list = C.placementsOf(x.sites, x.ligands);
      e = { list, ...C.isomerClasses(x.sites, list) };
      lists.set(x.id, e);
    }
    return e;
  };
  let v = { fam: data.families[0].id, a: 1, b: 2, la: '', lb: '', fit: false };
  const fam = (id: unknown = v.fam) => data.families.find((x) => x.id === id) ?? data.families[0];
  const constrain = (p: ParamValues): ParamValues => {
    const x = fam(p.fam);
    if (x.type === 'list') {
      const ids = x.compounds.map((c) => c.id);
      return { fam: x.id, a: 1, b: 2, la: ids.includes(p.la as string) ? p.la : ids[0], lb: ids.includes(p.lb as string) ? p.lb : ids[1], fit: false };
    }
    const { list } = enumerate(x);
    const a = Math.round(num(p.a, 1, list.length, 1));
    const b = Math.round(num(p.b, 1, list.length, 2));
    return { fam: x.id, a, b, la: '', lb: '', fit: p.fit === true };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    const x = fam(c.fam);
    const head: ParamSpec = { id: 'fam', label: T('fam'), type: 'select', options: data.families.map((q) => ({ value: q.id, label: q.name })) };
    if (x.type === 'list') return [head, ...(['la', 'lb'] as const).map((id): ParamSpec => ({ id, label: T(id), type: 'select', options: x.compounds.map((q) => ({ value: q.id, label: q.name })) }))];
    const n = enumerate(x).list.length;
    return [head, { id: 'a', label: T('a'), type: 'int', min: 1, max: n, step: 1 }, { id: 'b', label: T('b'), type: 'int', min: 1, max: n, step: 1 }, { id: 'fit', label: T('fit'), type: 'toggle' }];
  };
  const show = (x: C.StereoFamily, pairs: string) => pairs.replace(/[a-zA-Z]/g, (c) => { const k = x.letters[c]; return `${k === 'en' ? 'N(en)' : C.LIGAND_INFO[k].label.replace(/[⁻²]+$/, '')}·`; }).replace(/·$/, '');
  const opposite = (x: C.StereoFamily, p: C.Placement) => C.transPairs(x.sites, p).map((q) => show(x, q)).join(t('listSep'));
  const title = (x: C.StereoFamily, p: C.Placement) => { const g = C.geoName(x, p); return g ? T(g) : ''; };
  const state = (x: C.StereoFamily) => {
    const e = enumerate(x);
    const [A, B] = [e.list[v.a - 1], e.list[v.b - 1]];
    return { e, A, B, r: C.compare(x.sites, A, B) };
  };
  const pair = (x: C.ListFamily) => [v.la, v.lb].map((id) => x.compounds.find((c) => c.id === id)!) as [C.Compound, C.Compound];
  const sphere = (u: C.Unit) => {
    const n = new Map<string, number>(u.en ? [['en', u.en]] : []);
    for (const l of u.ligands) n.set(C.LIGAND_INFO[l].label, (n.get(C.LIGAND_INFO[l].label) ?? 0) + 1);
    return `${u.metal}: ${[...n].map(([l, k]) => `${k} ${l}`).join(' + ')}`;
  };
  const freeText = (c: C.Compound) => (c.free.length ? [...new Set(c.free)].map((l) => `${c.free.filter((q) => q === l).length} ${C.LIGAND_INFO[l].label}`).join(' + ') : T('none'));

  const set = async (p: ParamValues) => {
    const old = v.fam;
    v = constrain(p) as typeof v;
    const x = fam();
    st.clear();
    if (x.type === 'stereo') {
      const { e, A, B, r } = state(x);
      const X = 3.7;
      drawModel(st, C.placementModel(x, A), [-X, 0, 0]);
      drawModel(st, C.placementModel(x, B), [X, 0, 0], v.fit && r.rel === 'same' ? r.m : null);
      st.label('A', [-X, 0, 3.75], { size: 0.62, color: '#155e7a' });
      st.label('B', [X, 0, 3.75], { size: 0.62, color: '#8a5200' });
      f.frame(X + 3.1, 4.1, [0.12, 0.34, 0.93], old !== v.fam);
      side.innerHTML = table([T('tI'), T('tC'), T('tH')], e.cls.map((c, i) => {
        const q = e.list[c.first];
        const who = [e.of[v.a - 1] === i ? 'A' : '', e.of[v.b - 1] === i ? 'B' : ''].filter(Boolean).join(' = ');
        return { c: [`${who ? `[${who}] ` : ''}${title(x, q) || opposite(x, q) || x.name}`, String(c.count), T(c.chiral ? 'yes' : 'no')], cur: !!who };
      })) + `<p class="kfig">${esc(x.source)}</p>`;
      st.cv.setAttribute('aria-label', T('ariaI', { f: x.name, r: rel(x) }));
    } else {
      const pr = pair(x);
      const tall = Math.max(...pr.map((c) => c.units.length));
      const X = 4.3;
      pr.forEach((c, k) => {
        const cx = k ? X : -X;
        c.units.forEach((u, i) => drawModel(st, C.unitModel(u), [cx, 0, tall > 1 ? 3.3 - 6.6 * i : c.free.length ? 0.9 : 0]));
        c.free.forEach((l, i) => {
          const at: Vec = [cx + (i - (c.free.length - 1) / 2) * 2.2, 0, -4];
          const g = C.ligand(l, [0, 0, 0], [0, 0, -1], [1, 0, 0]);
          g.atoms.forEach((a, n) => st.atom(a.el, C.add(a.p, at), 1, n ? 0.85 : 1));
          for (const [a, b, o] of g.bonds) st.bond(C.add(g.atoms[a].p, at), C.add(g.atoms[b].p, at), o);
        });
      });
      const top = tall > 1 ? 7 : 4.7;
      st.label('A', [-X, 0, top], { size: 0.62, color: '#155e7a' });
      st.label('B', [X, 0, top], { size: 0.62, color: '#8a5200' });
      f.frame(X + 3.4, tall > 1 ? 7.4 : 5.3, [0.12, 0.3, 0.94], old !== v.fam);
      side.innerHTML = table(['', T('inner'), T('outer')], pr.map((c, k) => ({ c: [`${k ? 'B' : 'A'} ${c.name}`, c.units.map(sphere).join('; '), freeText(c)] }))) + `<p class="kfig">${esc(x.source)}</p>`;
      st.cv.setAttribute('aria-label', T('ariaI', { f: x.name, r: rel(x) }));
    }
    st.invalidate();
  };
  function rel(x: C.StereoFamily | C.ListFamily): string {
    if (x.type === 'stereo') {
      const { r } = state(x);
      return T(r.rel === 'same' ? 'same' : r.rel === 'enantiomer' ? 'enant' : 'dia', { n: r.tried });
    }
    const k = C.constitution(...pair(x));
    return T(k === 'same' ? 'cSame' : k);
  }
  return {
    params, constrain, set,
    conclusion() {
      const x = fam();
      const out = [rel(x)];
      if (x.type === 'stereo') {
        const { e, A, B } = state(x);
        if (title(x, A)) out.push(T('isA', { x: title(x, A), y: title(x, B) }));
        else if (opposite(x, A)) out.push(T('opp', { x: opposite(x, A), y: opposite(x, B) }));
        const k = e.cls.filter((c) => c.chiral).length / 2;
        out.push(T('count', { p: e.list.length, n: e.cls.length }) + (k ? T('pairs', { k }) : T('pairs0')));
      } else {
        const [a, b] = pair(x);
        if (a !== b) out.push(T('comp', { x: C.composition(a).split(' ').map((q) => q.replace(/\d+/, (k) => (k === '1' ? '' : [...k].map((d) => '₀₁₂₃₄₅₆₇₈₉'[+d]).join('')))).join(' ') }));
        for (const c of new Set([a, b])) if (c.note) out.push(c.note);
      }
      out.push(x.note);
      return out.join(' ');
    },
    legend: () => live(`<div>${esc(T('legA'))}</div>${fam().type === 'list' ? `<div>${esc(T('legFree'))}</div>` : ''}<div>${esc(T('legCpk'))}</div>`),
    canvas: () => (st.render(), st.cv),
    debug: () => {
      const x = fam();
      if (x.type === 'list') return { mode: 'coord-isomers', fam: v.fam, relation: C.constitution(...pair(x)) };
      const { e, A, B, r } = state(x);
      return { mode: 'coord-isomers', fam: v.fam, relation: r.rel, placements: e.list.length, isomers: e.cls.length, enantiomerPairs: e.cls.filter((c) => c.chiral).length / 2, a: C.geoName(x, A), b: C.geoName(x, B) };
    },
    destroy() {
      f.destroy();
      side.innerHTML = '';
    },
  };
}

/** the two lines of a pair: the front one red, the back one blue; dashed = back direction moved to the front, arc = turn */
function drawSkew(st: Stage, front: [Vec, Vec], back: [Vec, Vec], s: C.Skew, at: Vec, ext: number, r: number) {
  const mid = (l: [Vec, Vec]) => C.times(C.add(l[0], l[1]), 0.5);
  const [u, w0] = [unit(C.sub(front[1], front[0])), unit(C.sub(back[1], back[0]))];
  const w = dot(u, w0) < 0 ? C.times(w0, -1) : w0;
  const lineAt = (c: Vec, d: Vec, l: number): [Vec, Vec] => [C.add(C.add(c, C.times(d, -l)), at), C.add(C.add(c, C.times(d, l)), at)];
  const [fa, fb] = lineAt(mid(front), u, ext);
  st.stick(fa, fb, 0.05, RED);
  const [ba, bb] = lineAt(mid(back), w, ext);
  st.stick(ba, bb, 0.05, BLUE);
  if (s.sign === '0') return;
  const c = s.p1;
  const [da, db] = lineAt(c, w, r * 1.15);
  st.dashed(da, db, 0.03, BLUE);
  // arc from the shifted back direction to the front direction, drawn at both ends of the lines
  const th = (s.angle * Math.PI) / 180;
  const e = unit(C.sub(u, C.times(w, dot(u, w))));
  for (const g of [1, -1]) {
    const P = (k: number): Vec => C.add(C.add(c, at), C.times(C.add(C.times(w, Math.cos(k * th)), C.times(e, Math.sin(k * th))), g * r));
    const n = 14;
    for (let i = 0; i < n - 2; i++) st.stick(P(i / n), P((i + 1) / n), 0.035, VIOLET);
    st.arrow(P((n - 3) / n), C.sub(P(1), P((n - 3) / n)), VIOLET, 0.04);
  }
}

/* ---------- delta / lambda of chelate complexes ---------- */
function mountChiral(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as C.ChiralData;
  const f = framed(host);
  const { st } = f;
  let v = { cpx: data.complexes[0].id, hand: '1', both: false, pair: '', view: 'free' };
  const cpx = (id: unknown = v.cpx) => data.complexes.find((c) => c.id === id) ?? data.complexes[0];
  const lines = (c: C.ChiralComplex, mirror: boolean) => C.ringLines(c.rings.map((r) => r.at), mirror);
  const pairsOf = (c: C.ChiralComplex, mirror = false) => C.ringPairs(lines(c, mirror));
  const usable = (c: C.ChiralComplex) => pairsOf(c).filter((p) => p.skew).map((p) => `${p.i}-${p.j}`);
  const isTris = (c: C.ChiralComplex) => c.rings.length === 3 && !c.mono.length;
  const constrain = (p: ParamValues): ParamValues => {
    const c = cpx(p.cpx);
    const both = p.both === true;
    const pair = p.pair === 'none' ? 'none' : usable(c).includes(p.pair as string) ? (p.pair as string) : (usable(c)[0] ?? 'none');
    const view = both ? 'free' : p.view === 'front' && pair !== 'none' ? 'front' : p.view === 'c3' && isTris(c) ? 'c3' : 'free';
    return { cpx: c.id, hand: p.hand === '2' ? '2' : '1', both, pair, view };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const k = constrain(p) as typeof v;
    const c = cpx(k.cpx);
    const views = ['free', ...(k.pair !== 'none' ? ['front'] : []), ...(isTris(c) ? ['c3'] : [])];
    return [
      { id: 'cpx', label: T('cpx'), type: 'select', options: data.complexes.map((q) => ({ value: q.id, label: q.name })) },
      ...(k.both ? [] : [{ id: 'hand', label: T('hand'), type: 'select' as const, options: [{ value: '1', label: T('h1') }, { value: '2', label: T('h2') }] }]),
      { id: 'both', label: T('both'), type: 'toggle' },
      { id: 'pair', label: T('pair'), type: 'select', options: [...usable(c).map((q) => { const [i, j] = q.split('-').map(Number); return { value: q, label: T('ringNo', { i: i + 1, j: j + 1 }) }; }), { value: 'none', label: T('p0') }] },
      ...(k.both || views.length < 2 ? [] : [{ id: 'view', label: T('view'), type: 'select' as const, options: views.map((q) => ({ value: q, label: T(q as K) })) }]),
    ];
  };
  const mirrored = () => !v.both && v.hand === '2';
  const chosen = (mirror: boolean) => pairsOf(cpx(), mirror).find((p) => `${p.i}-${p.j}` === v.pair);
  const signs = (c: C.ChiralComplex, mirror: boolean) => C.descriptor(lines(c, mirror));
  const label = (d: string) => [...C.shortForm(d)].map((x) => SIGN[x as 'D' | 'L']).join('');
  const full = (c: C.ChiralComplex, mirror: boolean) => { const l = label(signs(c, mirror)); return (l ? `${l}-` : '') + c.name; };
  const facts = (c: C.ChiralComplex) => {
    const g = analyse(C.skeleton(c));
    const r = C.compare('octahedron', C.placementOf(c), C.mirrorOf('octahedron', C.placementOf(c)));
    return { g, chiral: r.rel !== 'same', tried: r.tried };
  };

  const set = async (p: ParamValues) => {
    const old = v;
    v = constrain(p) as typeof v;
    const c = cpx();
    st.clear();
    const X = 4.4;
    let dir: Vec = [0.5, 0.3, 0.81];
    for (const mirror of v.both ? [false, true] : [mirrored()]) {
      const at: Vec = v.both ? [mirror ? X : -X, 0, 0] : [0, 0, 0];
      drawModel(st, C.chiralModel(c, mirror), at);
      const all = lines(c, mirror).map(([a, b]) => [C.times(a, C.L0), C.times(b, C.L0)] as [Vec, Vec]);
      const q = chosen(mirror);
      const active = q ? [q.i, q.j] : [];
      all.forEach(([a, b], i) => {
        const m = C.times(unit(C.add(a, b)), c.rings[i].kind === 'en' ? 3.35 : 3.75);
        st.label(String(i + 1), C.add(m, at), { size: v.both ? 0.6 : 0.4, color: active.includes(i) ? (i === active[0] ? '#b02a22' : '#155e7a') : '#5a6673' });
      });
      if (q) {
        const s = C.skew(...all[q.i], ...all[q.j]);
        drawSkew(st, all[q.i], all[q.j], s, at, 2.0, 1.25);
        if (v.view === 'front') dir = cam(s.axis);
      }
      if (v.view === 'c3') dir = cam(mirror ? C.flip(C.C3) : C.C3);
    }
    if (v.both) {
      st.disc([1, 0, 0], 3.1, VIOLET, 0.12);
      dir = [0.18, 0.3, 0.94];
      f.frame(X + 3.5, 4, dir, !old.both || old.cpx !== v.cpx);
    } else f.frame(4, 4, dir, old.view !== v.view || old.cpx !== v.cpx || old.both || (v.view !== 'free' && (old.pair !== v.pair || old.hand !== v.hand)));
    side.innerHTML = table([T('tP'), T('tT'), T('tR')], pairsOf(c, mirrored()).map((q) => ({ c: [`${q.i + 1} – ${q.j + 1}`, q.skew ? deg(q.skew.angle) : '–', q.skew ? SIGN[q.skew.sign] : T(q.skip!)], cur: `${q.i}-${q.j}` === v.pair }))) + `<p class="kfig">${esc(c.source)}</p>`;
    st.cv.setAttribute('aria-label', T('ariaC', { name: v.both ? `${full(c, false)} / ${full(c, true)}` : full(c, mirrored()), s: groupText(facts(c).g.name) }));
    st.invalidate();
  };
  return {
    params, constrain, set,
    conclusion() {
      const c = cpx();
      const out: string[] = [];
      const m = mirrored();
      const d = signs(c, m);
      if (v.both && d) out.push(T('bothT', { x: full(c, false), y: full(c, true) }));
      const q = chosen(m)?.skew;
      if (q && !v.both) out.push(T('cw', { a: q.angle.toFixed(0), s: SIGN[q.sign], d: T(q.sign === 'D' ? 'cwise' : 'ccwise') }).trim());
      if (!v.both) out.push(!d ? T('nil') : C.shortForm(d).length === 1 && d.length > 1 ? T('all', { n: d.length, s: SIGN[d[0] as 'D' | 'L'] }) : d.length > 1 ? T('mixed', { s: label(d) }) : '');
      const { g, chiral, tried } = facts(c);
      out.push(T(chiral ? 'chiral' : 'achiral', { g: groupText(g.name), n: tried }), c.note);
      return out.filter(Boolean).join(' ');
    },
    legend: () => live((v.pair !== 'none' ? swatch(RED, T('legFront')) + swatch(BLUE, T('legBack')) + `<div>${esc(T('legDash'))}</div>` : '') + (v.both ? swatch(VIOLET, T('legMir')) : '')),
    canvas: () => (st.render(), st.cv),
    debug: () => {
      const c = cpx();
      const { g, chiral } = facts(c);
      return { mode: 'coord-chiral', cpx: c.id, descriptor: signs(c, mirrored()), mirrorDescriptor: signs(c, !mirrored()), group: g.name, chiral, chiralByGroup: isChiral(g) };
    },
    destroy() {
      f.destroy();
      side.innerHTML = '';
    },
  };
}

/* ---------- conformation of chelate rings ---------- */
function mountChelate(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as C.ChelateData;
  const f = framed(host);
  const { st } = f;
  let v = { sys: 'ring', tau: C.TAU, hand: 'L', r1: 'd', r2: 'd', r3: 'd', T: 298, view: 'c3', H: false };
  const constrain = (p: ParamValues): ParamValues => {
    const sys = p.sys === 'tris' ? 'tris' : 'ring';
    const dl = (x: unknown) => (x === 'l' ? 'l' : 'd');
    return { sys, tau: Math.round(num(p.tau, -60, 60, C.TAU) / 5) * 5, hand: p.hand === 'D' ? 'D' : 'L', r1: dl(p.r1), r2: dl(p.r2), r3: dl(p.r3), T: Math.round(num(p.T, 200, 400, 298)), view: ['front', 'c3', 'sideV'].includes(p.view as string) && (p.view === 'front') === (sys === 'ring') ? p.view : sys === 'ring' ? (p.view === 'free' ? 'free' : 'front') : p.view === 'free' ? 'free' : 'c3', H: p.H === true };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    const sel = (id: string, label: string, o: [string, string][]): ParamSpec => ({ id, label, type: 'select', options: o.map(([value, l]) => ({ value, label: l })) });
    const head = sel('sys', T('sys'), [['ring', T('single')], ['tris', T('tris')]]);
    const H: ParamSpec = { id: 'H', label: T('H'), type: 'toggle' };
    if (c.sys === 'ring') return [head, { id: 'tau', label: T('tau'), type: 'int', min: -60, max: 60, step: 5 }, sel('view', T('view'), [['front', T('front')], ['free', T('free')]]), H];
    return [
      head, sel('hand', T('prop'), [['D', 'Δ'], ['L', 'Λ']]),
      ...(['r1', 'r2', 'r3'] as const).map((id, i) => sel(id, T('r', { i: i + 1 }), [['d', 'δ'], ['l', 'λ']])),
      { id: 'T', label: T('temp'), type: 'int', min: 200, max: 400, step: 1 },
      sel('view', T('view'), [['c3', T('c3')], ['sideV', T('sideV')], ['free', T('free')]]), H,
    ];
  };
  const bite: [Vec, Vec] = [unit([-1, 0, 1]), unit([1, 0, 1])];
  const ring = () => C.chelateRing(bite[0], bite[1], v.tau);
  const tris = () => C.trisEn(v.hand as 'D' | 'L', [v.r1, v.r2, v.r3] as ('d' | 'l')[]);
  const EPS = data.gap / 3;
  /** ring letter that is lel for the current propeller, from the coordinates */
  const lelLetter = () => (C.trisEn(v.hand as 'D' | 'L', ['d', 'd', 'd']).folds[0].fold === 'lel' ? 'δ' : 'λ');
  const comboName = (ob: number) => { const l = lelLetter(); const o = l === 'δ' ? 'λ' : 'δ'; return `${SIGN[v.hand as 'D' | 'L']}(${l.repeat(3 - ob)}${o.repeat(ob)})`; };
  const kinds = ['lel₃', 'lel₂ob', 'lelob₂', 'ob₃'];
  const obs = () => tris().folds.filter((x) => x.fold === 'ob').length;

  const set = async (p: ParamValues) => {
    const old = v;
    v = constrain(p) as typeof v;
    st.clear();
    const M: C.Model = { atoms: [{ el: data.metal, p: [0, 0, 0] }], bonds: [] };
    if (v.sys === 'ring') {
      const r = ring();
      const s = C.ringHand(r);
      C.attachRing(M, 0, r, 'en', v.H);
      const down: Vec = [0, 0, -1.6];
      drawModel(st, M, down);
      // the C–C line lies further out and is the front one when the ring is seen from outside towards the metal
      const cc: [Vec, Vec] = [r.C1, r.C2];
      const nn: [Vec, Vec] = [r.D1, r.D2];
      drawSkew(st, cc, nn, { ...C.skew(...cc, ...nn), sign: s.sign, angle: s.angle }, down, 1.9, 1.3);
      const dir: Vec = v.view === 'front' ? cam([0, -0.28, 0.96]) : [0.35, 0.4, 0.85];
      f.frame(3.1, 3.1, dir, old.sys !== v.sys || old.view !== v.view);
      const ncc = C.angleOf(C.sub(r.D1, r.C1), C.sub(r.C2, r.C1));
      side.innerHTML = table(['', ''], [{ c: [T('torsion'), `${v.tau}°`.replace('-', '−')] }, { c: [T('skewA'), deg(s.angle)] }, { c: ['N–C–C', deg(ncc)] }, { c: [T('hand2'), s.sign === '0' ? T('planar') : RSIGN[s.sign]] }]);
      st.cv.setAttribute('aria-label', T('ariaR', { t: v.tau, s: s.sign === '0' ? T('planar') : RSIGN[s.sign] }));
    } else {
      const { rings, axis, folds } = tris();
      for (const r of rings) C.attachRing(M, 0, r, 'en', v.H);
      drawModel(st, M);
      rings.forEach((r, i) => {
        st.stick(r.C1, r.C2, 0.13, folds[i].fold === 'lel' ? GREEN : 0xb35c00);
        const m = C.times(C.add(r.C1, r.C2), 0.5);
        st.label(`${i + 1} ${[v.r1, v.r2, v.r3][i] === 'd' ? 'δ' : 'λ'} ${folds[i].fold}`, C.add(m, C.times(unit(m), v.H ? 1.15 : 0.75)), { size: 0.36, color: folds[i].fold === 'lel' ? '#2c6e3f' : '#8a4600' });
      });
      st.dashed(C.times(axis, -3.4), C.times(axis, 3.4), 0.035, VIOLET);
      const across = unit([axis[2], 0, -axis[0]]);
      f.frame(4.1, 4.1, v.view === 'c3' ? cam(axis) : v.view === 'sideV' ? cam(across) : [0.5, 0.3, 0.81], old.sys !== v.sys || old.view !== v.view || (old.hand !== v.hand && v.view !== 'free'));
      const s = C.shares(EPS, v.T);
      const k = obs();
      side.innerHTML = table([T('tK'), T('tG'), T('tEn'), T('tSh')], [0, 1, 2, 3].map((i) => ({ c: [`${comboName(i)} ${kinds[i]}`, String([1, 3, 3, 1][i]), (i * EPS).toFixed(1), `${(s[i] * 100).toFixed(1)}%`], cur: i === k }))) + `<p class="kfig">${esc(T('gapSrc'))}: ${esc(data.gapSource)}</p>`;
      st.cv.setAttribute('aria-label', T('ariaT', { s: `${comboName(k)} ${kinds[k]}` }));
    }
    st.invalidate();
  };
  return {
    params, constrain, set,
    conclusion() {
      if (v.sys === 'ring') {
        const r = ring();
        const s = C.ringHand(r);
        const ncc = T('strain', { a: C.angleOf(C.sub(r.D1, r.C1), C.sub(r.C2, r.C1)).toFixed(1) });
        if (s.sign === '0') return `${T('ring0')} ${ncc}`;
        return [T('ringS', { t: String(v.tau).replace('-', '−'), d: T(s.sign === 'D' ? 'cwise' : 'ccwise'), a: s.angle.toFixed(0), s: RSIGN[s.sign] }), T('ringO', { s: s.sign === 'D' ? 'λ' : 'δ' }), ncc].join(' ');
      }
      const { folds } = tris();
      const k = obs();
      const l = lelLetter();
      const mean = (x: C.Fold) => { const a = folds.filter((q) => q.fold === x); return a.length ? `${(a.reduce((q, y) => q + y.angle, 0) / a.length).toFixed(0)}°` : '–'; };
      const s = C.shares(EPS, v.T);
      const top = s.indexOf(Math.max(...s));
      return [
        T('trisS', { h: SIGN[v.hand as 'D' | 'L'], c: [v.r1, v.r2, v.r3].map((x) => (x === 'd' ? 'δ' : 'λ')).join(''), n: 3 - k, m: k, x: mean('lel'), y: mean('ob') }),
        T('trisN', { h: SIGN[v.hand as 'D' | 'L'], l, o: l === 'δ' ? 'λ' : 'δ' }),
        T('trisE', { e: EPS.toFixed(1), f: `${comboName(k)} ${kinds[k]}`, T: v.T, p: (s[k] * 100).toFixed(1) }),
        T(top ? 'trisM' : 'trisM0', { f: `${comboName(top)} ${kinds[top]}` }),
      ].join(' ');
    },
    legend: () => live((v.sys === 'ring' ? swatch(RED, T('legCC')) + swatch(BLUE, T('legNN')) + `<div>${esc(T('legDash'))}</div>` : swatch(GREEN, T('legLel')) + swatch(0xb35c00, T('legOb')) + swatch(VIOLET, T('legAxis')))),
    canvas: () => (st.render(), st.cv),
    debug: () => {
      if (v.sys === 'ring') { const r = ring(); return { mode: 'coord-chelate', sys: 'ring', tau: Number(C.dihedral(r.D1, r.C1, r.C2, r.D2).toFixed(3)), hand: C.ringHand(r).sign }; }
      return { mode: 'coord-chelate', sys: 'tris', hand: v.hand, folds: tris().folds.map((x) => x.fold), lel: lelLetter(), shares: C.shares(EPS, v.T) };
    },
    destroy() {
      f.destroy();
      side.innerHTML = '';
    },
  };
}

export function mountComplex(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const mode = (item.data as C.ComplexData).mode;
  const viz = (mode === 'coord-poly' ? mountPoly : mode === 'coord-isomers' ? mountIsomers : mode === 'coord-chiral' ? mountChiral : mountChelate)(host, side, item);
  return {
    ...viz,
    async set(p) {
      await viz.set(p);
      const box = document.querySelector('.cxlg');
      if (box) box.outerHTML = viz.legend!();
    },
  };
}

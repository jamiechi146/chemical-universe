// Visualization type "crystal-cell": crystals and their building units in 3D. The mode comes from the item's data:
//   cell      unit cell or block of cells from lattice parameters and coordinates (crystals.ts)
//   layers    close-packed layers with their holes
//   ratio     radius ratio rule: contact of hard spheres, prediction against real structures
//   silicate  corner-sharing SiO4 tetrahedra
//   defect    point defects in a neutral block of 2 × 2 × 2 cells
//   symmetry  crystallographic symmetry (crystal-symmetry-mode.ts)
// All positions and numbers come from src/knowledge/crystal.ts; this file draws them with instanced meshes.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { ELEMENTS } from '../../engine/viewer3d.ts';
import { dict } from '../../i18n/local.ts';
import { esc } from '../../dom.ts';
import { Stage } from './ball-stick.ts';
import * as X from '../crystal.ts';
import { symmetryMode } from './crystal-symmetry-mode.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    struct: '结构', style: '画法', ball: '球棍', fill: '空间填充', poly: '{e} 的配位多面体', ext: '画多个晶胞', cut: '沿晶胞边界切开', hole: '空隙', none: '不显示', T: '四面体空隙', O: '八面体空隙', C: '立方体空隙',
    stack: '堆积顺序', layers: '层数', near: '突出一个原子的近邻', outline: '晶胞边框', layer: '{l} 层', chosen: '选中的原子',
    pair: '化合物', free: '自己调半径比', cn: '摆成几配位', ratio: '半径比', old: '用传统离子半径', clear: '外围离子半透明',
    unit: '结构单元', size: '画多大', angle: 'Si–O–Si 键角（°）', al: '被 Al 取代的 Si 的比例', both: '四面体加球棍', tetra: '只画四面体', bridge: '桥氧（两个四面体共用）',
    defect: '缺陷', count: '缺陷数目', temp: '温度（K）', vc: '阳离子空位', va: '阴离子空位', el: '元素',
    cCell: '每个晶胞含 {n}，化学式 {f}，即 {Z} 个化学式单位。配位数：{cn}。最短距离 {d} Å。', cMol: '每个晶胞含 {Z} 个 {f} 分子。分子内每个原子的键数：{cn}；最短键长 {d} Å。',
    cPack: '等径球互相接触时，球占空间的 {p}%。', cBlock: '画面是 {n} 个晶胞拼成的一块。', cOne: '画面是一个晶胞，边界上的原子与相邻晶胞共用。', cCut: '切开后，每个原子只剩属于这个晶胞的部分。', cPoly: '多面体以 {e} 为中心，有 {n} 个顶点。', cFill: '球按半径的实际比例画。', cHole: '{h}有 {n} 个近邻，能放进半径为 {r} R 的小球，每个晶胞有 {m} 个。',
    cLay: '{s} 堆积，画出 {n} 层。每个原子有 {cn} 个近邻，空间占有率 {p}%。平均每个原子有 {t} 个四面体空隙和 {o} 个八面体空隙。', cLayH: '{h}能放进半径为 {r} R 的小球。', cLayN: '近邻：同层 {a} 个，上层 {b} 个，下层 {c} 个。', cLayE: '选中的原子在最外层，所以近邻不全。', cLayO: '边框画出一个{c}。', cube: '面心立方晶胞，它的体对角线垂直于密堆积层', prism: '六方晶胞', cLayX: '层数不够，画不出完整的晶胞。',
    cPair: '{p}：半径比 {r}，规则预测配位数 {a}，实际是 {b}（{s}），{ok}。', yes: '相符', no: '不符', cInv: '这里阴离子较小，所以用 r₋/r₊，把阴离子放在中心。', cFree: '半径比 {r}，规则预测配位数 {a}。', cGap: '摆成 {n} 配位时，外围离子互相接触，中心离子四周空出 {g} pm，不稳定。', cTouch: '摆成 {n} 配位时，中心离子与外围离子接触，外围离子之间隔开 {g} pm。', cTally: '用{set}，图中 {n} 个化合物有 {k} 个预测正确。', setNew: '晶体半径', setOld: '传统离子半径',
    axis: '半径比', real: '实际配位数', ok: '预测正确', bad: '预测错误',
    cSil: '每个四面体用 {s} 个顶点与别的四面体共用，式子是 {f}，O 与 Si（含 Al）之比为 {r}。', cSilD: '这里有 {a} 个四面体共用 3 个顶点、{b} 个共用 2 个顶点，平均 {s} 个。式子是 {f}，O 与 Si 之比为 {r}。', cSilQ: '平均每个四面体带 {q} 个负电荷，由别的阳离子平衡。', cSil0: '不带电荷，不需要别的阳离子。', cSilN: '画出 {n} 个四面体；边缘的四面体没有画完整的连接。', cAng: 'Si–O–Si 键角 {a}°，两个 Si 相距 {d} Å。', cAl: '{x}% 的 Si 换成 Al，每换一个多一个负电荷。', inter: '共用氧',
    cDef: '块中有 {c} 个阳离子和 {a} 个阴离子，总电荷为 {q}。密度是完整晶体的 {d}%。', cF: '{n} 个电子留在阴离子空位里，补上缺少的负电荷。', cFe: '组成是 Fe{x}O，其中 {f} 个 Fe 是 +3 价，{t} 个是 +2 价。', cVac: '{T} K 时，平衡状态下大约每 {n} 个阳离子位置有 1 个空位。画面中的浓度远高于实际。', perfect: '没有缺陷，每个位置都有离子。',
    tWhere: '位置', tCorner: '顶点（1/8）', tEdge: '棱（1/4）', tFace: '面（1/2）', tIn: '内部（1）', tSum: '合计', tDen: '密度', tVol: '晶胞体积', tA: '晶格常数', tCmp: '堆积方式', tCn: '配位数', tPack: '空间占有率', simple: '简单立方', bcc: '体心立方', dia: '金刚石型', tQty: '数值', tMol: '分子中心', tDist: '距离', tSrc: '数据来源',
    aria: '晶体结构的三维图：{t}', hint: '拖动旋转，滚轮缩放，双击复位', chart: '半径比与实际配位数',
  },
  en: {
    struct: 'Structure', style: 'Picture', ball: 'Ball and stick', fill: 'Space filling', poly: 'Polyhedra around {e}', ext: 'Several cells', cut: 'Cut at the cell faces', hole: 'Holes', none: 'None', T: 'tetrahedral hole', O: 'octahedral hole', C: 'cubic hole',
    stack: 'Stacking', layers: 'Layers', near: 'Highlight the neighbours of one atom', outline: 'Cell outline', layer: 'layer {l}', chosen: 'chosen atom',
    pair: 'Compound', free: 'Set the ratio yourself', cn: 'Coordination drawn', ratio: 'Radius ratio', old: 'Traditional ionic radii', clear: 'Translucent outer ions',
    unit: 'Unit', size: 'Size drawn', angle: 'Si–O–Si angle (°)', al: 'Fraction of Si replaced by Al', both: 'Tetrahedra and balls', tetra: 'Tetrahedra only', bridge: 'bridging O (shared by two tetrahedra)',
    defect: 'Defect', count: 'Number of defects', temp: 'Temperature (K)', vc: 'cation vacancy', va: 'anion vacancy', el: 'Element',
    cCell: 'One cell holds {n}: formula {f}, {Z} formula units. Coordination numbers: {cn}. Shortest distance {d} Å.', cMol: 'One cell holds {Z} molecules of {f}. Bonds of each atom inside the molecule: {cn}; shortest bond {d} Å.',
    cPack: 'Equal touching spheres fill {p}% of space.', cBlock: 'The picture is a block of {n} cells.', cOne: 'The picture is one cell; atoms on its boundary are shared with the neighbouring cells.', cCut: 'After the cut, only the part of each atom that belongs to this cell is left.', cPoly: 'The polyhedra are centred on {e} and have {n} corners.', cFill: 'The radii of the spheres are drawn to scale.', cHole: 'A {h} has {n} neighbours and takes a sphere of radius {r} R; there are {m} per cell.',
    cLay: '{s} stacking, {n} layers drawn. Each atom has {cn} neighbours and {p}% of space is filled. There are {t} tetrahedral and {o} octahedral holes per atom.', cLayH: 'A {h} takes a sphere of radius {r} R.', cLayN: 'Neighbours: {a} in the same layer, {b} above, {c} below.', cLayE: 'The chosen atom lies in an outer layer, so some neighbours are missing.', cLayO: 'The outline shows {c}.', cube: 'a face-centred cubic cell; its body diagonal is perpendicular to the close-packed layers', prism: 'a hexagonal cell', cLayX: 'There are too few layers for a complete cell.',
    cPair: '{p}: radius ratio {r}; the rule predicts coordination number {a}, the real one is {b} ({s}): {ok}.', yes: 'correct', no: 'wrong', cInv: 'The anion is the smaller ion here, so r₋/r₊ is used and the anion sits in the centre.', cFree: 'Radius ratio {r}: the rule predicts coordination number {a}.', cGap: 'With {n} neighbours the outer ions touch one another and a gap of {g} pm is left around the centre ion: not stable.', cTouch: 'With {n} neighbours the centre ion touches the outer ions, which are {g} pm apart.', cTally: 'With {set}, {k} of the {n} compounds in the chart are predicted correctly.', setNew: 'crystal radii', setOld: 'traditional ionic radii',
    axis: 'radius ratio', real: 'real coordination number', ok: 'predicted correctly', bad: 'predicted wrongly',
    cSil: 'Each tetrahedron shares {s} corners. The formula is {f}, O : Si (with Al) = {r}.', cSilD: '{a} tetrahedra share 3 corners and {b} share 2, {s} on average. The formula is {f}, O : Si = {r}.', cSilQ: 'Each tetrahedron carries {q} negative charges on average, balanced by other cations.', cSil0: 'There is no charge, so no other cations are needed.', cSilN: '{n} tetrahedra are drawn; the links of those at the edge are incomplete.', cAng: 'Si–O–Si angle {a}°, Si···Si distance {d} Å.', cAl: '{x}% of the Si is replaced by Al; each replacement adds one negative charge.', inter: 'shared O',
    cDef: 'The block has {c} cations and {a} anions, total charge {q}. Its density is {d}% of that of the perfect crystal.', cF: '{n} electrons stay in the anion vacancies and make up for the missing negative charge.', cFe: 'The composition is Fe{x}O; {f} Fe ions are +3 and {t} are +2.', cVac: 'At {T} K, about 1 in {n} cation sites is empty at equilibrium. The picture shows far more defects than a real crystal has.', perfect: 'No defects: every site is occupied.',
    tWhere: 'Position', tCorner: 'corner (1/8)', tEdge: 'edge (1/4)', tFace: 'face (1/2)', tIn: 'inside (1)', tSum: 'Total', tDen: 'Density', tVol: 'Cell volume', tA: 'Lattice parameters', tCmp: 'Packing', tCn: 'Coordination number', tPack: 'Space filled', simple: 'primitive cubic', bcc: 'body-centred cubic', dia: 'diamond type', tQty: 'Value', tMol: 'molecule centres', tDist: 'Distance', tSrc: 'Data source',
    aria: '3D picture of a crystal structure: {t}', hint: 'Drag to rotate, scroll to zoom, double-click to reset', chart: 'Radius ratio and real coordination number',
  },
  ja: {
    struct: '構造', style: '描き方', ball: '球棒モデル', fill: '空間充填', poly: '{e} の配位多面体', ext: '複数の単位格子', cut: '格子の境界で切る', hole: '隙間', none: '表示しない', T: '四面体隙間', O: '八面体隙間', C: '立方体隙間',
    stack: '積み重ね順', layers: '層の数', near: '1 個の原子の隣接原子を強調', outline: '単位格子の枠', layer: '{l} 層', chosen: '選んだ原子',
    pair: '化合物', free: '半径比を自分で決める', cn: '描く配位数', ratio: '半径比', old: '従来のイオン半径を使う', clear: '外側のイオンを半透明に',
    unit: '構造単位', size: '描く大きさ', angle: 'Si–O–Si 結合角（°）', al: 'Al で置き換えた Si の割合', both: '四面体と球棒', tetra: '四面体のみ', bridge: '架橋酸素（2 個の四面体が共有）',
    defect: '欠陥', count: '欠陥の数', temp: '温度（K）', vc: '陽イオン空孔', va: '陰イオン空孔', el: '元素',
    cCell: '単位格子 1 個に {n} が含まれ、組成式は {f}、式単位は {Z} 個です。配位数：{cn}。最短距離は {d} Å。', cMol: '単位格子 1 個に {f} 分子が {Z} 個含まれます。分子内の各原子の結合数：{cn}。最短結合 {d} Å。',
    cPack: '同じ大きさの球が接すると、空間の {p}% を占めます。', cBlock: '図は {n} 個の単位格子です。', cOne: '図は単位格子 1 個で、境界の原子は隣の格子と共有されます。', cCut: '切ると、各原子のうちこの格子に属する部分だけが残ります。', cPoly: '多面体の中心は {e}、頂点は {n} 個です。', cFill: '球の半径は実際の比で描いています。', cHole: '{h}の隣接原子は {n} 個で、半径 {r} R の球が入り、格子あたり {m} 個あります。',
    cLay: '{s} の積み重ねを {n} 層描いています。各原子の隣接原子は {cn} 個、空間充填率は {p}%。原子 1 個あたり四面体隙間 {t} 個、八面体隙間 {o} 個です。', cLayH: '{h}には半径 {r} R の球が入ります。', cLayN: '隣接原子：同じ層に {a} 個、上の層に {b} 個、下の層に {c} 個。', cLayE: '選んだ原子は一番外の層にあるため、隣接原子がそろっていません。', cLayO: '枠は{c}です。', cube: '面心立方格子で、体対角線が最密層に垂直', prism: '六方格子', cLayX: '層が足りず、完全な単位格子を描けません。',
    cPair: '{p}：半径比 {r}、規則の予測は配位数 {a}、実際は {b}（{s}）で、{ok}。', yes: '一致', no: '不一致', cInv: 'ここでは陰イオンの方が小さいので r₋/r₊ を使い、陰イオンを中心に置きます。', cFree: '半径比 {r}：規則の予測は配位数 {a} です。', cGap: '{n} 配位では外側のイオンどうしが接し、中心イオンの周りに {g} pm の隙間が残るため不安定です。', cTouch: '{n} 配位では中心イオンが外側のイオンに接し、外側どうしは {g} pm 離れます。', cTally: '{set}を使うと、図の {n} 個の化合物のうち {k} 個の予測が正しくなります。', setNew: '結晶半径', setOld: '従来のイオン半径',
    axis: '半径比', real: '実際の配位数', ok: '予測が正しい', bad: '予測が誤り',
    cSil: '各四面体は {s} 個の頂点を共有します。式は {f}、O と Si（Al を含む）の比は {r} です。', cSilD: '{a} 個の四面体が 3 頂点、{b} 個が 2 頂点を共有し、平均 {s} 個です。式は {f}、O と Si の比は {r} です。', cSilQ: '四面体 1 個あたり平均 {q} 個の負電荷があり、他の陽イオンが打ち消します。', cSil0: '電荷がなく、他の陽イオンは要りません。', cSilN: '{n} 個の四面体を描いています。端の四面体のつながりは不完全です。', cAng: 'Si–O–Si 角 {a}°、Si 間の距離 {d} Å。', cAl: 'Si の {x}% を Al に置き換えています。1 個ごとに負電荷が 1 つ増えます。', inter: '共有 O',
    cDef: 'ブロックには陽イオン {c} 個と陰イオン {a} 個があり、総電荷は {q}。密度は完全結晶の {d}% です。', cF: '{n} 個の電子が陰イオン空孔に残り、足りない負電荷を補います。', cFe: '組成は Fe{x}O で、Fe の {f} 個が +3、{t} 個が +2 です。', cVac: '{T} K の平衡では、陽イオン位置のおよそ {n} 個に 1 個が空です。図の濃度は実際よりはるかに高いです。', perfect: '欠陥はなく、すべての位置にイオンがあります。',
    tWhere: '位置', tCorner: '頂点（1/8）', tEdge: '辺（1/4）', tFace: '面（1/2）', tIn: '内部（1）', tSum: '合計', tDen: '密度', tVol: '格子体積', tA: '格子定数', tCmp: '積み重ね', tCn: '配位数', tPack: '空間充填率', simple: '単純立方', bcc: '体心立方', dia: 'ダイヤモンド型', tQty: '値', tMol: '分子の中心', tDist: '距離', tSrc: 'データの出典',
    aria: '結晶構造の 3D 図：{t}', hint: 'ドラッグで回転、ホイールで拡大縮小、ダブルクリックで戻す', chart: '半径比と実際の配位数',
  },
  fi: {
    struct: 'Rakenne', style: 'Esitystapa', ball: 'Pallo-tikkumalli', fill: 'Avaruustäyttö', poly: 'Monitahokkaat, keskellä {e}', ext: 'Useita alkeiskoppeja', cut: 'Leikkaa kopin rajoilta', hole: 'Aukot', none: 'Ei mitään', T: 'tetraedriaukko', O: 'oktaedriaukko', C: 'kuutioaukko',
    stack: 'Pinoamisjärjestys', layers: 'Kerroksia', near: 'Korosta yhden atomin naapurit', outline: 'Alkeiskopin reunat', layer: 'kerros {l}', chosen: 'valittu atomi',
    pair: 'Yhdiste', free: 'Valitse suhde itse', cn: 'Piirretty koordinaatioluku', ratio: 'Sädesuhde', old: 'Perinteiset ionisäteet', clear: 'Läpikuultavat ulkoionit',
    unit: 'Rakenneyksikkö', size: 'Piirretty koko', angle: 'Si–O–Si-kulma (°)', al: 'Al:lla korvattu osuus Si:stä', both: 'Tetraedrit ja pallot', tetra: 'Vain tetraedrit', bridge: 'siltahappi (kahden tetraedrin yhteinen)',
    defect: 'Kidevirhe', count: 'Virheiden määrä', temp: 'Lämpötila (K)', vc: 'kationivakanssi', va: 'anionivakanssi', el: 'Alkuaine',
    cCell: 'Yhdessä kopissa on {n}: kaava {f}, {Z} kaavayksikköä. Koordinaatioluvut: {cn}. Lyhin etäisyys {d} Å.', cMol: 'Yhdessä kopissa on {Z} molekyyliä {f}. Kunkin atomin sidokset molekyylissä: {cn}; lyhin sidos {d} Å.',
    cPack: 'Toisiaan koskettavat samankokoiset pallot täyttävät {p} % tilasta.', cBlock: 'Kuvassa on {n} koppia.', cOne: 'Kuvassa on yksi koppi; sen rajalla olevat atomit ovat yhteisiä naapurikoppien kanssa.', cCut: 'Leikkauksen jälkeen kustakin atomista on jäljellä vain tähän koppiin kuuluva osa.', cPoly: 'Monitahokkaiden keskellä on {e}, ja niissä on {n} kärkeä.', cFill: 'Pallojen säteet ovat oikeassa suhteessa.', cHole: '{h}: {n} naapuria, sisään mahtuu pallo, jonka säde on {r} R; kopissa niitä on {m}.',
    cLay: 'Pinoaminen {s}, piirretty {n} kerrosta. Kullakin atomilla on {cn} naapuria, ja tilasta täyttyy {p} %. Atomia kohti on {t} tetraedriaukkoa ja {o} oktaedriaukkoa.', cLayH: '{h}: sisään mahtuu pallo, jonka säde on {r} R.', cLayN: 'Naapurit: samassa kerroksessa {a}, yläpuolella {b}, alapuolella {c}.', cLayE: 'Valittu atomi on uloimmassa kerroksessa, joten osa naapureista puuttuu.', cLayO: 'Reunaviivat näyttävät: {c}.', cube: 'pintakeskinen kuutiollinen koppi, jonka avaruuslävistäjä on kohtisuorassa tiiviisti pakattuja kerroksia vastaan', prism: 'heksagoninen koppi', cLayX: 'Kerroksia on liian vähän kokonaiseen koppiin.',
    cPair: '{p}: sädesuhde {r}; säännön ennuste {a}, todellinen koordinaatioluku {b} ({s}): {ok}.', yes: 'oikein', no: 'väärin', cInv: 'Anioni on tässä pienempi, joten käytetään suhdetta r₋/r₊ ja anioni on keskellä.', cFree: 'Sädesuhde {r}: säännön ennuste on koordinaatioluku {a}.', cGap: 'Kun naapureita on {n}, ulkoionit koskettavat toisiaan ja keskusionin ympärille jää {g} pm rako: rakenne ei ole pysyvä.', cTouch: 'Kun naapureita on {n}, keskusioni koskettaa ulkoioneja, joiden väli on {g} pm.', cTally: 'Kun käytössä ovat {set}, kuvaajan {n} yhdisteestä {k} ennustetaan oikein.', setNew: 'kidesäteet', setOld: 'perinteiset ionisäteet',
    axis: 'sädesuhde', real: 'todellinen koordinaatioluku', ok: 'ennuste oikein', bad: 'ennuste väärin',
    cSil: 'Kukin tetraedri jakaa {s} kärkeä. Kaava on {f}, O : Si (ja Al) = {r}.', cSilD: '{a} tetraedria jakaa 3 kärkeä ja {b} jakaa 2, keskimäärin {s}. Kaava on {f}, O : Si = {r}.', cSilQ: 'Tetraedria kohti on keskimäärin {q} negatiivista varausta, jotka muut kationit kumoavat.', cSil0: 'Varausta ei ole, joten muita kationeja ei tarvita.', cSilN: 'Piirretty {n} tetraedria; reunimmaisten liitokset ovat vajaita.', cAng: 'Si–O–Si-kulma {a}°, Si-atomien väli {d} Å.', cAl: '{x} % Si:stä on korvattu Al:lla; jokainen korvaus lisää yhden negatiivisen varauksen.', inter: 'yhteinen O',
    cDef: 'Lohkossa on {c} kationia ja {a} anionia, kokonaisvaraus {q}. Tiheys on {d} % virheettömän kiteen tiheydestä.', cF: '{n} elektronia jää anionivakansseihin ja korvaa puuttuvan negatiivisen varauksen.', cFe: 'Koostumus on Fe{x}O; {f} Fe-ionia on +3 ja {t} on +2.', cVac: 'Lämpötilassa {T} K tasapainossa noin 1 kationipaikka {n}:stä on tyhjä. Kuvassa virheitä on paljon enemmän kuin todellisessa kiteessä.', perfect: 'Ei virheitä: jokaisella paikalla on ioni.',
    tWhere: 'Paikka', tCorner: 'kärki (1/8)', tEdge: 'särmä (1/4)', tFace: 'tahko (1/2)', tIn: 'sisällä (1)', tSum: 'Yhteensä', tDen: 'Tiheys', tVol: 'Kopin tilavuus', tA: 'Hilavakiot', tCmp: 'Pakkaus', tCn: 'Koordinaatioluku', tPack: 'Täyttöaste', simple: 'yksinkertainen kuutiollinen', bcc: 'tilakeskinen kuutiollinen', dia: 'timanttityyppi', tQty: 'Arvo', tMol: 'molekyylien keskipisteet', tDist: 'Etäisyys', tSrc: 'Tietolähde',
    aria: 'Kiderakenteen 3D-kuva: {t}', hint: 'Kierrä vetämällä, zoomaa rullalla, palauta kaksoisnapsauttamalla', chart: 'Sädesuhde ja todellinen koordinaatioluku',
  },
});

const LOOK: X.Look = {
  color: (el) => ELEMENTS[el]?.c ?? X.EXTRA_COLOR[el] ?? 0x9aa4ae,
  small: (el) => ELEMENTS[el]?.r ?? 0.52,
};
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const pct = (x: number) => (100 * x).toFixed(2);
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** "FeT" → "Fe (T)" */
const elName = (k: string) => k.replace(/^([A-Z][a-z]?)([A-Z])$/, '$1 ($2)');
const range = (r: { min: number; max: number }) => (r.max - r.min < 0.0015 ? r.min.toFixed(3) : `${r.min.toFixed(3)}–${r.max.toFixed(3)}`);
const optional = (v: string, l: string) => ({ value: v, label: l });

/** what a mode provides; the 3D part is common */
interface Mode {
  params(v: ParamValues): ParamSpec[];
  constrain(v: ParamValues): ParamValues;
  picture(v: ParamValues): X.Picture;
  /** a new value resets the view */
  viewKey(v: ParamValues): string;
  dir?(v: ParamValues): X.V3;
  conclusion(v: ParamValues): string;
  side(v: ParamValues): string;
  title(v: ParamValues): string;
  debug(v: ParamValues): Record<string, unknown>;
}

// ------------------------------------------------------------------------------------------------ cell
function cellMode(D: X.CellData): Mode {
  const S = (v: ParamValues) => D.structures.find((s) => s.id === v.struct) ?? D.structures[0];
  const styles = (k: X.Crystal) => ['ball', 'fill', ...(k.molecular ? [] : Object.keys(k.cn).filter((e) => k.cn[e] >= 4).map((e) => 'poly:' + e))];
  const rep = (k: X.Crystal) => k.rep ?? [2, 2, 2];
  const canExt = (k: X.Crystal) => rep(k).some((n) => n > 1);
  const anyHole = D.structures.some((s) => X.crystal(s.id).holes);
  const constrain = (p: ParamValues): ParamValues => {
    const s = S(p);
    const k = X.crystal(s.id);
    const style = styles(k).includes(String(p.style)) ? String(p.style) : String(p.style).startsWith('poly:') ? styles(k).find((x) => x.startsWith('poly:')) ?? 'ball' : 'ball';
    const ext = canExt(k) && p.ext === true;
    return { struct: s.id, style, ext, cut: !ext && !style.startsWith('poly:') && !k.molecular && p.cut === true, ...(anyHole ? { hole: k.holes && String(p.hole) in k.holes ? String(p.hole) : 'none' } : {}) };
  };
  const cnText = (k: X.Crystal) => Object.entries(X.facts(k).cn).map(([e, x]) => `${elName(e)} ${x.n}`).join(' · ');
  return {
    constrain,
    params(p) {
      const v = constrain(p);
      const k = X.crystal(String(v.struct));
      const out: ParamSpec[] = [
        { id: 'struct', label: T('struct'), type: 'select', options: D.structures.map((s) => optional(s.id, s.label)) },
        { id: 'style', label: T('style'), type: 'select', options: styles(k).map((s) => optional(s, s.startsWith('poly:') ? T('poly', { e: elName(s.slice(5)) }) : T(s as 'ball'))) },
      ];
      if (k.holes) out.push({ id: 'hole', label: T('hole'), type: 'select', options: ['none', ...Object.keys(k.holes)].map((h) => optional(h, T(h as 'T'))) });
      if (canExt(k)) out.push({ id: 'ext', label: T('ext'), type: 'toggle' });
      if (!v.ext && !k.molecular && !String(v.style).startsWith('poly:')) out.push({ id: 'cut', label: T('cut'), type: 'toggle' });
      return out;
    },
    picture: (v) => X.cellPicture(X.crystal(String(v.struct)), { style: String(v.style), ext: v.ext === true, cut: v.cut === true, hole: String(v.hole ?? 'none') }, LOOK),
    viewKey: (v) => `${v.struct}|${v.ext}|${String(v.style).startsWith('poly:') ? v.style : ''}`,
    dir: () => [0.38, 0.3, 1],
    title: (v) => S(v).label,
    conclusion(v) {
      const s = S(v);
      const k = X.crystal(s.id);
      const f = X.facts(k);
      const z = Math.round(f.Z);
      const n = Object.entries(f.count).map(([e, m]) => `${Math.round(m)} ${e}`).join(' + ');
      const out = [k.molecular ? T('cMol', { Z: z, f: f.formula, cn: cnText(k), d: f.dmin.toFixed(3) }) : T('cCell', { n, f: f.formula, Z: z, cn: cnText(k), d: f.dmin.toFixed(3) })];
      if (f.packing) out.push(T('cPack', { p: pct(f.packing) }));
      out.push(v.ext ? T('cBlock', { n: rep(k).join(' × ') }) : v.cut ? T('cCut') : T('cOne'));
      const st = String(v.style);
      if (st.startsWith('poly:')) out.push(T('cPoly', { e: elName(st.slice(5)), n: k.cn[st.slice(5)] }));
      if (st === 'fill') out.push(T('cFill'));
      const h = k.holes?.[v.hole as 'T'];
      if (h) { const q = X.holeShell(k, h[0]); out.push(T('cHole', { h: T(v.hole as 'T'), n: q.n, r: (X.holeRadius(k, h[0]) / (f.dmin / 2)).toFixed(3), m: h.length })); }
      return out.join(' ') + ' ' + s.note;
    },
    side(v) {
      const k = X.crystal(String(v.struct));
      const f = X.facts(k);
      const c = k.cell;
      const els = Object.keys(f.where);
      const rows = ([['tCorner', 3, 1 / 8], ['tEdge', 2, 1 / 4], ['tFace', 1, 1 / 2], ['tIn', 0, 1]] as const).map(([l, i, g]) => `<tr><td>${T(l)}</td>${els.map((e) => { const m = f.where[e][i]; return `<td>${m ? (g < 1 ? `${m} × ${{ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' }[g]}` : m) : '—'}</td>`; }).join('')}</tr>`).join('');
      const table = k.molecular ? '' : `<table class="ktab"><tr><th>${T('tWhere')}</th>${els.map((e) => `<th>${e}</th>`).join('')}</tr>${rows}<tr class="cur"><td>${T('tSum')}</td>${els.map((e) => `<td>${Math.round(f.count[e])}</td>`).join('')}</tr></table>`;
      const ang = c.al === 90 && c.be === 90 && c.ga === 90 ? '' : `；α = ${c.al}°, β = ${c.be}°, γ = ${c.ga}°`;
      const lat = c.a === c.b && c.b === c.c ? `a = ${c.a} Å` : c.a === c.b ? `a = ${c.a}, c = ${c.c} Å` : `a = ${c.a}, b = ${c.b}, c = ${c.c} Å`;
      return `${table}<table class="ktab"><tr><td>${T('tA')}</td><td>${lat}${ang}</td></tr><tr><td>${T('tVol')}</td><td>${f.volume.toFixed(1)} Å³</td></tr><tr><td>${T('tDen')}</td><td>${f.density.toFixed(2)} g/cm³</td></tr>${Object.entries(f.cn).map(([e, x]) => `<tr><td>${T('tDist')} ${esc(elName(e))}</td><td>${x.n} × ${range(x)} Å</td></tr>`).join('')}<tr><td>${T('tSrc')}</td><td>${esc(k.source)}</td></tr></table>`;
    },
    debug(v) {
      const f = X.facts(X.crystal(String(v.struct)));
      return { Z: f.Z, formula: f.formula, packing: f.packing, density: f.density, dmin: f.dmin, cn: Object.fromEntries(Object.entries(f.cn).map(([e, x]) => [e, x.n])) };
    },
  };
}

// ---------------------------------------------------------------------------------------------- layers
const STACKS: [string, string][] = [['ABC', 'ABCABC… (ccp / fcc)'], ['AB', 'ABAB… (hcp)'], ['ABAC', 'ABAC… (dhcp)']];
function layerMode(D: X.LayerData): Mode {
  const minCell: Record<string, number> = { ABC: 4, AB: 3, ABAC: 5 };
  const constrain = (p: ParamValues): ParamValues => ({ stack: STACKS.some(([s]) => s === p.stack) ? p.stack : 'ABC', n: Math.round(clamp(num(p.n, 4), 1, 6)), style: p.style === 'fill' ? 'fill' : 'ball', hole: p.hole === 'T' || p.hole === 'O' ? p.hole : 'none', near: p.near === true, outline: p.outline === true });
  const F = new Map<string, X.StackFacts>();
  const facts = (s: string) => { let f = F.get(s); if (!f) F.set(s, (f = X.stackFacts(s))); return f; };
  return {
    constrain,
    params: () => [
      { id: 'stack', label: T('stack'), type: 'select', options: STACKS.map(([v, l]) => optional(v, l)) },
      { id: 'n', label: T('layers'), type: 'int', min: 1, max: 6, step: 1 },
      { id: 'style', label: T('style'), type: 'select', options: [optional('ball', T('ball')), optional('fill', T('fill'))] },
      { id: 'hole', label: T('hole'), type: 'select', options: [optional('none', T('none')), optional('T', T('T')), optional('O', T('O'))] },
      { id: 'near', label: T('near'), type: 'toggle' },
      { id: 'outline', label: T('outline'), type: 'toggle' },
    ],
    picture: (v) => X.layerPicture({ stack: String(v.stack), n: Number(v.n), fill: v.style === 'fill', hole: String(v.hole), near: v.near === true, cell: v.outline === true }),
    viewKey: (v) => `${v.stack}|${v.n}`,
    dir: () => [0.22, 0.3, 1],
    title: (v) => STACKS.find(([s]) => s === v.stack)![1],
    conclusion(v) {
      const s = String(v.stack);
      const f = facts(s);
      const out = [T('cLay', { s, n: Number(v.n), cn: f.cn, p: pct(f.packing), t: Math.round(f.T), o: Math.round(f.O) })];
      if (v.hole !== 'none') out.push(T('cLayH', { h: T(v.hole as 'T'), r: (v.hole === 'T' ? f.rT : f.rO).toFixed(3) }));
      if (v.near) { const c = X.layerNeighbours(s, Number(v.n)); out.push(T('cLayN', { a: c[0], b: c[1], c: c[2] })); if (c[0] + c[1] + c[2] < 12) out.push(T('cLayE')); }
      if (v.outline) out.push(Number(v.n) >= minCell[s] ? T('cLayO', { c: T(s === 'ABC' ? 'cube' : 'prism') }) : T('cLayX'));
      return out.join(' ') + ' ' + (D.notes[s] ?? '');
    },
    side() {
      const row = (l: string, cn: number, p: number) => `<tr><td>${l}</td><td>${cn}</td><td>${pct(p)}%</td></tr>`;
      const c = (id: string) => X.facts(X.crystal(id));
      return `<table class="ktab"><tr><th>${T('tCmp')}</th><th>${T('tCn')}</th><th>${T('tPack')}</th></tr>${row(T('dia'), 4, c('diamond').packing!)}${row(T('simple'), 6, c('po').packing!)}${row(T('bcc'), 8, c('fe').packing!)}${STACKS.map(([s, l]) => row(l, facts(s).cn, facts(s).packing)).join('')}</table>`;
    },
    debug: (v) => ({ ...facts(String(v.stack)), near: X.layerNeighbours(String(v.stack), Number(v.n)) }),
  };
}

// ----------------------------------------------------------------------------------------------- ratio
function ratioMode(D: X.RatioData): Mode {
  const at = (v: ParamValues) => D.pairs.find((p) => p.id === v.pair);
  const constrain = (p: ParamValues): ParamValues => {
    const q = at(p);
    return { pair: q ? q.id : 'free', cn: String(X.CNS.includes(Number(p.cn)) ? Number(p.cn) : 6), ...(q ? { ratio: num(p.ratio, 0.5) } : { ratio: clamp(num(p.ratio, 0.5), 0.1, 1) }), old: p.old === true, clear: p.clear !== false };
  };
  const state = (v: ParamValues) => {
    const p = at(v);
    if (!p) { const ratio = Number(v.ratio); return { p, ratio, inner: 170 * ratio, outer: 170, inverted: false, predicted: X.predictCn(ratio) }; }
    const r = X.pairRatio(p, v.old === true);
    return { p, ratio: r.ratio, inner: Math.min(r.rc, r.ra), outer: Math.max(r.rc, r.ra), inverted: r.inverted, predicted: r.predicted };
  };
  const tally = (old: boolean) => D.pairs.filter((p) => X.pairRatio(p, old).predicted === p.cn).length;
  return {
    constrain,
    params(p) {
      const v = constrain(p);
      const out: ParamSpec[] = [
        { id: 'pair', label: T('pair'), type: 'select', options: [optional('free', T('free')), ...D.pairs.map((q) => optional(q.id, q.id))] },
        { id: 'cn', label: T('cn'), type: 'select', options: X.CNS.map((n) => optional(String(n), String(n))) },
      ];
      if (v.pair === 'free') out.push({ id: 'ratio', label: T('ratio'), type: 'range', min: 0.1, max: 1, step: 0.01 });
      out.push({ id: 'old', label: T('old'), type: 'toggle' }, { id: 'clear', label: T('clear'), type: 'toggle' });
      return out;
    },
    picture(v) {
      const s = state(v);
      const cn = Number(v.cn);
      const f = X.fit(cn, s.inner, s.outer);
      const k = 1 / 170;
      const [ce, oe] = s.p ? (s.inverted ? [s.p.anion[0], s.p.cation[0]] : [s.p.cation[0], s.p.anion[0]]) : ['Na', 'Cl'];
      const pts = X.POLY[cn].map((u) => X.mul(u, f.d * k));
      return {
        balls: [{ p: [0, 0, 0], r: s.inner * k, c: LOOK.color(ce) }, ...pts.map((p) => ({ p, r: s.outer * k, c: LOOK.color(oe), o: v.clear ? 0.34 : undefined }))],
        sticks: pts.map((p) => ({ a: [0, 0, 0] as X.V3, b: p, r: 0.025 })), polys: cn > 3 ? [{ pts, c: LOOK.color(ce) }] : [], lines: [], tags: [],
        key: s.p ? [[LOOK.color(ce), ce], [LOOK.color(oe), oe]] : [[LOOK.color(ce), 'inner'], [LOOK.color(oe), 'outer']],
      };
    },
    viewKey: (v) => `${v.cn}|${v.pair}`,
    dir: () => [0.42, 0.34, 1],
    title: (v) => `${v.pair === 'free' ? T('ratio') + ' ' + Number(v.ratio).toFixed(2) : v.pair}, ${T('tCn')} ${v.cn}`,
    conclusion(v) {
      const s = state(v);
      const out: string[] = [];
      if (s.p) {
        out.push(T('cPair', { p: s.p.id, r: s.ratio.toFixed(3), a: s.predicted, b: s.p.cn, s: s.p.structure, ok: T(s.predicted === s.p.cn ? 'yes' : 'no') }));
        if (s.inverted) out.push(T('cInv'));
      } else out.push(T('cFree', { r: s.ratio.toFixed(2), a: s.predicted }));
      const f = X.fit(Number(v.cn), s.inner, s.outer);
      out.push(f.gapCentre > 0.05 ? T('cGap', { n: Number(v.cn), g: f.gapCentre.toFixed(0) }) : T('cTouch', { n: Number(v.cn), g: Math.max(0, f.gapOuter).toFixed(0) }));
      out.push(T('cTally', { set: T(v.old ? 'setOld' : 'setNew'), n: D.pairs.length, k: tally(v.old === true) }));
      return out.join(' ');
    },
    side(v) {
      // chart: ratio (x) against the real coordination number (rows); bands = ranges of the rule
      const [W, H, L, R] = [320, 176, 26, 8];
      const x = (r: number) => L + ((r - 0.1) / 0.9) * (W - L - R);
      const row: Record<number, number> = { 8: 32, 6: 76, 4: 120 };
      const lim = X.CNS.map((n) => ({ n, r: X.ratioLimit(n) })).filter((l) => l.n < 12);
      const cur = state(v).ratio;
      let g = '';
      lim.forEach((l, i) => {
        const to = lim[i + 1]?.r ?? 1;
        g += `<rect x="${x(l.r).toFixed(1)}" y="12" width="${(x(to) - x(l.r)).toFixed(1)}" height="132" fill="${i % 2 ? '#e8eef3' : '#f4f6f8'}"/>`;
        if (row[l.n]) g += `<rect x="${x(l.r).toFixed(1)}" y="${row[l.n] - 19}" width="${(x(to) - x(l.r)).toFixed(1)}" height="38" fill="#cfe3d6"/>`;
        g += `<text x="${x(l.r).toFixed(1)}" y="156" class="axl" text-anchor="${l.n === 3 ? 'end' : l.n === 4 ? 'start' : 'middle'}">${l.r.toFixed(3)}</text>`;
      });
      for (const n of [8, 6, 4]) g += `<text x="4" y="${row[n] + 4}" class="pl">${n}</text>`;
      const lane: Record<number, number[]> = { 4: [], 6: [], 8: [] };
      const dots = D.pairs.map((p) => ({ p, q: X.pairRatio(p, v.old === true) })).sort((a, b) => a.q.ratio - b.q.ratio).map(({ p, q }) => {
        const px = x(q.ratio);
        const l = lane[p.cn];
        let i = l.findIndex((e) => px - e > 9);
        if (i < 0) i = l.length;
        l[i] = px;
        const y = row[p.cn] + [0, -10, 10, -5, 5][i % 5];
        const good = q.predicted === p.cn;
        const on = p.id === v.pair;
        return `<g><title>${esc(p.id)} ${q.ratio.toFixed(3)}</title>${good ? `<circle cx="${px.toFixed(1)}" cy="${y}" r="${on ? 6 : 4}" fill="#1d6b45"${on ? ' stroke="#17202a" stroke-width="2"' : ''}/>` : `<path d="M${(px - 4).toFixed(1)} ${y - 4}l8 8m0-8l-8 8" stroke="#c0282d" stroke-width="${on ? 4 : 2.2}"/>`}</g>`;
      }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T('chart'))}">${g}<line x1="${x(cur).toFixed(1)}" x2="${x(cur).toFixed(1)}" y1="12" y2="144" stroke="#155e7a" stroke-width="1.4" stroke-dasharray="4 3"/>${dots}<text x="${W / 2}" y="171" class="axl" text-anchor="middle">${T('axis')}</text><text x="4" y="8" class="axl">${T('real')}</text></svg><p class="note"><span style="color:#1d6b45">●</span> ${T('ok')}　<span style="color:#c0282d">✕</span> ${T('bad')}</p>`;
    },
    debug(v) { const s = state(v); return { ratio: s.ratio, predicted: s.predicted, real: s.p?.cn ?? null, correct: tally(v.old === true), total: D.pairs.length, limits: X.CNS.map(X.ratioLimit), ...X.fit(Number(v.cn), s.inner, s.outer) }; },
  };
}

// -------------------------------------------------------------------------------------------- silicate
function silicateMode(D: X.SilicateData): Mode {
  const finite = (u: string) => ['ortho', 'pyro', 'ring3', 'ring6'].includes(u);
  const canAl = (u: string) => u === 'sheet' || u === 'framework';
  const constrain = (p: ParamValues): ParamValues => {
    const unit = X.SILICATES.includes(p.unit as X.Silicate) ? (p.unit as X.Silicate) : 'ortho';
    return { unit, style: ['both', 'tetra', 'ball'].includes(String(p.style)) ? p.style : 'both', size: Math.round(clamp(num(p.size, 3), 2, unit === 'framework' ? 3 : 5)), angle: clamp(num(p.angle, 144), 120, 180), al: canAl(unit) ? Math.round(clamp(num(p.al, 0), 0, 0.5) * 4) / 4 : 0 };
  };
  const build = (v: ParamValues) => X.silicate(v.unit as X.Silicate, Number(v.size), Number(v.angle));
  return {
    constrain,
    params(p) {
      const v = constrain(p);
      const u = String(v.unit);
      const out: ParamSpec[] = [
        { id: 'unit', label: T('unit'), type: 'select', options: X.SILICATES.map((s) => optional(s, D.units[s].label)) },
        { id: 'style', label: T('style'), type: 'select', options: (['both', 'tetra', 'ball'] as const).map((s) => optional(s, T(s))) },
      ];
      if (!finite(u)) out.push({ id: 'size', label: T('size'), type: 'int', min: 2, max: u === 'framework' ? 3 : 5, step: 1 });
      if (u === 'pyro') out.push({ id: 'angle', label: T('angle'), type: 'int', min: 120, max: 180, step: 1 });
      if (canAl(u)) out.push({ id: 'al', label: T('al'), type: 'range', min: 0, max: 0.5, step: 0.25 });
      return out;
    },
    picture: (v) => X.silicatePicture({ unit: v.unit as X.Silicate, size: Number(v.size), angle: Number(v.angle), al: Number(v.al), style: v.style === 'tetra' ? 'poly' : String(v.style) }, LOOK),
    viewKey: (v) => `${v.unit}|${v.size}`,
    dir: (v) => (['sheet', 'double', 'ring6', 'ring3', 'chain'].includes(String(v.unit)) ? [0.12, 0.85, 0.6] : [0.42, 0.3, 1]),
    title: (v) => D.units[v.unit as X.Silicate].label,
    conclusion(v) {
      const u = v.unit as X.Silicate;
      const U = build(v);
      const f = X.silicateFormula(u, Number(v.al));
      const n3 = U.shared.filter((s) => s === 3).length;
      const mean = U.shared.reduce((s, x) => s + x, 0) / U.shared.length;
      const o = { f: f.text, r: String(Number((f.o / (f.si + f.al)).toFixed(3))), s: Number(mean.toFixed(2)) };
      const out = [u === 'double' ? T('cSilD', { ...o, a: n3, b: U.shared.length - n3 }) : T('cSil', o)];
      const q = -f.q / (f.si + f.al);
      out.push(q > 1e-9 ? T('cSilQ', { q: Number(q.toFixed(2)) }) : T('cSil0'));
      if (v.al) out.push(T('cAl', { x: 100 * Number(v.al) }));
      if (u === 'pyro') out.push(T('cAng', { a: Number(v.angle), d: X.dist(U.si[0], U.si[1]).toFixed(2) }));
      if (!finite(u)) out.push(T('cSilN', { n: U.si.length }));
      return out.join(' ') + ' ' + D.units[u].note;
    },
    side() {
      return `<table class="ktab"><tr><th>${T('unit')}</th><th>${T('inter')}</th><th>O : Si</th></tr>${X.SILICATES.map((s) => { const U = X.silicate(s, 3); const f = X.silicateFormula(s); const m = U.shared.reduce((a, b) => a + b, 0) / U.shared.length; return `<tr><td>${esc(D.units[s].label)}<br><span class="note">${f.text}</span></td><td>${Number(m.toFixed(2))}</td><td>${Number((f.o / f.si).toFixed(3))}</td></tr>`; }).join('')}</table>`;
    },
    debug(v) { const U = build(v); return { ...X.silicateFormula(v.unit as X.Silicate, Number(v.al)), tetrahedra: U.si.length, oxygens: U.o.length }; },
  };
}

// ---------------------------------------------------------------------------------------------- defect
function defectMode(D: X.DefectData): Mode {
  const kinds = X.DEFECTS.filter((k) => D.kinds[k]);
  const constrain = (p: ParamValues): ParamValues => {
    const kind = kinds.includes(p.kind as X.Defect) ? (p.kind as X.Defect) : kinds[0];
    const max = X.defectMax[kind];
    return { kind, n: Math.round(clamp(num(p.n, 1), Math.min(1, max), max)), T: Math.round(clamp(num(p.T, D.schottky.Tmax), 400, D.schottky.Tmax)), style: p.style === 'fill' ? 'fill' : 'ball' };
  };
  const block = (v: ParamValues) => X.defectBlock(v.kind as X.Defect, Number(v.n));
  return {
    constrain,
    params(p) {
      const v = constrain(p);
      const max = X.defectMax[v.kind as X.Defect];
      const out: ParamSpec[] = [{ id: 'kind', label: T('defect'), type: 'select', options: kinds.map((k) => optional(k, D.kinds[k]!.label)) }];
      if (max > 1) out.push({ id: 'n', label: T('count'), type: 'int', min: 1, max, step: 1 });
      out.push({ id: 'style', label: T('style'), type: 'select', options: [optional('ball', T('ball')), optional('fill', T('fill'))] });
      if (v.kind === 'schottky') out.push({ id: 'T', label: T('temp'), type: 'int', min: 400, max: D.schottky.Tmax, step: 1 });
      return out;
    },
    picture: (v) => X.defectPicture(block(v), v.style === 'fill', LOOK),
    viewKey: (v) => String(v.kind),
    dir: () => [0.34, 0.26, 1],
    title: (v) => D.kinds[v.kind as X.Defect]!.label,
    conclusion(v) {
      const k = v.kind as X.Defect;
      const b = block(v);
      const f = X.blockFacts(b);
      const out = k === 'none' ? [T('perfect')] : [];
      out.push(T('cDef', { c: f.cations, a: f.anions, q: f.charge, d: (100 * f.densityRatio).toFixed(1) }));
      if (b.electrons.length) out.push(T('cF', { n: b.electrons.length }));
      if (k.startsWith('fe-')) out.push(T('cFe', { x: X.sub10(Number(f.ratio.toFixed(3))), f: f.fe3, t: f.cations - f.fe3 }));
      if (k === 'schottky') out.push(T('cVac', { T: Number(v.T), n: sig(1 / X.vacancyShare(D.schottky.h, D.schottky.s, Number(v.T))) }));
      return out.join(' ') + ' ' + D.kinds[k]!.note;
    },
    side(v) {
      const src = D.kinds[v.kind as X.Defect]!.source;
      return `<table class="ktab"><tr><td>${T('tSrc')}</td><td>${esc(src)}</td></tr></table>`;
    },
    debug(v) { return { ...X.blockFacts(block(v)), share: X.vacancyShare(D.schottky.h, D.schottky.s, Number(v.T)) }; },
  };
}
/** two significant figures; large numbers as a × 10ⁿ */
function sig(x: number): string {
  if (x < 1e5) return String(Number(x.toPrecision(2)));
  const e = Math.floor(Math.log10(x));
  return `${(x / 10 ** e).toFixed(1)} × 10${[...String(e)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`;
}

// ---------------------------------------------------------------------------------------------- common
function makeMode(D: X.CrystalData): Mode {
  switch (D.mode) {
    case 'cell': return cellMode(D);
    case 'layers': return layerMode(D);
    case 'ratio': return ratioMode(D);
    case 'silicate': return silicateMode(D);
    case 'defect': return defectMode(D);
    case 'symmetry': return symmetryMode(D, LOOK);
  }
}
/** the parameters and conclusion of an item without a page (checks) */
export { makeMode };

const UP = new THREE.Vector3(0, 1, 0);

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const M = makeMode(item.data as X.CrystalData);
  const st = new Stage(host);
  (st as unknown as { renderer: THREE.WebGLRenderer }).renderer.localClippingEnabled = true;
  const coarse = (navigator.hardwareConcurrency ?? 4) <= 2;
  const sphere = new THREE.SphereGeometry(1, coarse ? 18 : 28, coarse ? 12 : 20);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 10);
  /** everything that belongs to the current picture */
  let own: { dispose(): void }[] = [];
  let v: ParamValues = {};
  let key = '';
  let drawn = { balls: 0, sticks: 0, polys: 0 };

  const drop = () => {
    for (const o of own) o.dispose();
    own = [];
    st.clear();
  };
  const keep = <Q extends { dispose(): void }>(o: Q): Q => { own.push(o); return o; };

  const balls = (list: X.Ball[], k: number, planes: THREE.Plane[]) => {
    const groups = new Map<number, X.Ball[]>();
    for (const b of list) { const o = b.o ?? 1; groups.set(o, [...(groups.get(o) ?? []), b]); }
    for (const [o, g] of groups) {
      const mats: THREE.Material[] = [new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 45, transparent: o < 1, opacity: o, depthWrite: o >= 1, clippingPlanes: planes })];
      // cut spheres: their inside is painted flat, which looks like the cut face
      if (planes.length) mats.push(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, clippingPlanes: planes }));
      for (const mat of mats) {
        const im = keep(new THREE.InstancedMesh(sphere, keep(mat), g.length));
        const m = new THREE.Matrix4();
        const c = new THREE.Color();
        g.forEach((b, i) => {
          im.setMatrixAt(i, m.makeScale(b.r * k, b.r * k, b.r * k).setPosition(b.p[0] * k, b.p[1] * k, b.p[2] * k));
          im.setColorAt(i, c.setHex(b.c).lerp(WHITE, mat instanceof THREE.MeshBasicMaterial ? 0.25 : 0));
        });
        im.frustumCulled = false;
        im.renderOrder = o < 1 ? 3 : 0;
        st.world.add(im);
      }
    }
  };
  const sticks = (list: { a: X.V3; b: X.V3; r: number; c: number }[], k: number, planes: THREE.Plane[]) => {
    if (!list.length) return;
    const im = keep(new THREE.InstancedMesh(cyl, keep(new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 30, clippingPlanes: planes })), list.length));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    list.forEach((s, i) => {
      const d = X.sub(s.b, s.a);
      const l = Math.max(1e-6, X.len(d));
      q.setFromUnitVectors(UP, new THREE.Vector3(d[0] / l, d[1] / l, d[2] / l));
      const p = X.mul(X.add(s.a, s.b), k / 2);
      im.setMatrixAt(i, m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(s.r, l * k, s.r)));
      im.setColorAt(i, c.setHex(s.c));
    });
    im.frustumCulled = false;
    st.world.add(im);
  };

  const draw = () => {
    drop();
    const P = M.picture(v);
    const ext = Math.max(0.5, ...P.balls.map((b) => X.len(b.p) + (P.clip ? 0 : b.r)), ...P.lines.map((l) => X.len(l.a)));
    const k = 4 / ext;
    st.world.updateMatrixWorld(true);
    const planes = (P.clip ?? []).map((c) => new THREE.Plane(new THREE.Vector3(...X.mul(c.n, -1)), c.d * k + 1e-3).applyMatrix4(st.world.matrixWorld));
    balls(P.balls, k, planes);
    sticks(P.sticks.map((s) => ({ a: s.a, b: s.b, r: (s.r ?? 0.09) * k, c: s.c ?? 0x9aa4ae })), k, planes);
    sticks(P.lines.map((s) => ({ a: s.a, b: s.b, r: s.c ? 0.022 : 0.014, c: s.c ?? 0x3d4853 })), k, []);
    for (const p of P.polys) {
      const g = keep(new ConvexGeometry(p.pts.map((q) => new THREE.Vector3(...X.mul(q, k)))));
      const face = new THREE.Mesh(g, keep(new THREE.MeshPhongMaterial({ color: p.c, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, flatShading: true })));
      face.renderOrder = 2;
      const rim = new THREE.LineSegments(keep(new THREE.EdgesGeometry(g, 8)), keep(new THREE.LineBasicMaterial({ color: new THREE.Color(p.c).multiplyScalar(0.45) })));
      st.world.add(face, rim);
    }
    for (const t of P.tags) st.label(t.text, X.mul(t.p, k), { size: 0.42 });
    const nk = M.viewKey(v);
    if (nk !== key) st.view(4.05, M.dir?.(v));
    key = nk;
    drawn = { balls: P.balls.length, sticks: P.sticks.length, polys: P.polys.length };
    const text = (s: string) => (s.startsWith('hole:') ? T(s.slice(5) as 'T') : s.startsWith('layer:') ? T('layer', { l: s.slice(6) }) : s === 'vc' || s === 'va' || s === 'chosen' || s === 'bridge' ? T(s) : s === 'inner' ? 'r₊' : s === 'outer' ? 'r₋' : s);
    const lg = host.parentElement?.querySelector('.cclg');
    if (lg) lg.innerHTML = P.key.map(([c, s]) => `<div><span class="sw" style="background:${css(c)}"></span>${esc(text(s))}</div>`).join('');
    st.cv.setAttribute('aria-label', T('aria', { t: M.title(v) }));
    st.invalidate();
  };

  return {
    params: (p) => M.params(p),
    constrain: (p) => M.constrain(p),
    async set(p) {
      v = M.constrain(p);
      draw();
      side.innerHTML = M.side(v).replaceAll('<tr><td>', '<tr><td style="white-space:nowrap">');
    },
    conclusion: () => M.conclusion(v).replace(/([。；])\s+/g, '$1'),
    canvas() {
      st.render();
      return st.cv;
    },
    hint: () => T('hint'),
    legend: () => '<div class="cclg"></div>',
    debug: () => ({ mode: (item.data as X.CrystalData).mode, ...M.debug(v), drawn }),
    destroy() {
      drop();
      sphere.dispose();
      cyl.dispose();
      st.destroy();
    },
  };
}
const WHITE = new THREE.Color(0xffffff);

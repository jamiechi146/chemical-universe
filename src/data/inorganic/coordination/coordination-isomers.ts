// IN-K44 配合物的异构现象（知识页，可视化类型 molecule-3d 的 coord-isomers 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { IsoData, LigandKind } from '../../../knowledge/complex.ts';

const rep = (n: number, k: LigandKind): LigandKind[] => Array<LigandKind>(n).fill(k);
const M = 'G. L. Miessler 等, Inorganic Chemistry, 5th ed.：';

const data: IsoData = {
  mode: 'coord-isomers',
  families: [
    { type: 'stereo', id: 'oct-42', name: '[CoCl₂(NH₃)₄]⁺', metal: 'Co', sites: 'octahedron', ligands: ['a', 'a', 'a', 'a', 'b', 'b'], letters: { a: 'NH3', b: 'Cl' }, ct: 'b', note: '15 种摆法中，两个 Cl⁻ 相邻的有 12 种，相对的有 3 种，分别是同一种结构的不同朝向。', source: `${M}9.3.4，表 9.6` },
    { type: 'stereo', id: 'oct-33', name: '[CoCl₃(NH₃)₃]', metal: 'Co', sites: 'octahedron', ligands: ['a', 'a', 'a', 'b', 'b', 'b'], letters: { a: 'NH3', b: 'Cl' }, fm: 'b', note: '面式的 3 个 Cl⁻ 占一个三角形面；经式的 3 个 Cl⁻ 与金属在同一平面上。', source: `${M}9.3.4，图 9.9` },
    { type: 'stereo', id: 'sq-22', name: '[PtCl₂(NH₃)₂]', metal: 'Pt', sites: 'square', ligands: ['a', 'a', 'b', 'b'], letters: { a: 'NH3', b: 'Cl' }, ct: 'b', note: '顺式就是抗癌药顺铂（cisplatin）。平面分子有对称面，所以两种都没有手性。', source: `${M}9.3.2` },
    { type: 'stereo', id: 'td-22', name: '[NiCl₂(PPh₃)₂]（四面体）', metal: 'Ni', sites: 'tetrahedron', ligands: ['a', 'a', 'b', 'b'], letters: { a: 'P', b: 'Cl' }, note: '四面体的任意两个顶点都相邻，所以 Ma₂b₂ 只有一种。PPh₃ 只画出 P。Werner 就是根据 [PtCl₂(NH₃)₂] 有两种异构体，推断它是平面四方形。', source: `${M}9.1、9.4.2` },
    { type: 'stereo', id: 'oct-en2', name: '[CoCl₂(en)₂]⁺', metal: 'Co', sites: 'octahedron', ligands: ['AA', 'AA', 'b', 'b'], letters: { A: 'en', b: 'Cl' }, ct: 'b', note: 'en（乙二胺）的两个 N 只能占相邻的位置。反式有对称面；顺式没有，所以有一对对映体。比较时不考虑 en 环的扭曲。', source: `${M}9.3.5，例 9.3` },
    { type: 'stereo', id: 'oct-222', name: 'Ma₂b₂c₂', metal: 'Co', sites: 'octahedron', ligands: ['a', 'a', 'b', 'b', 'c', 'c'], letters: { a: 'NH3', b: 'Cl', c: 'H2O' }, note: '这一组演示怎样数异构体，用 NH₃、Cl⁻、H₂O 代表 a、b、c，不对应某个具体的化合物。90 种摆法归为 6 种，与教材例 9.1 相同。', source: `${M}例 9.1，表 9.6` },
    {
      type: 'list', id: 'linkage', name: '键合异构：NO₂⁻', note: 'NO₂⁻ 可以用 N 配位，也可以用 O 配位。SCN⁻ 也有类似的情况，可以用 N 或 S 配位。', source: `${M}9.3.7`,
      compounds: [
        { id: 'nitro', name: '[Co(NH₃)₅(NO₂)]²⁺', units: [{ metal: 'Co', ligands: [...rep(5, 'NH3'), 'NO2'] }], free: [], note: '以 N 配位的叫硝基（nitro）配合物，黄色，较稳定。' },
        { id: 'nitrito', name: '[Co(NH₃)₅(ONO)]²⁺', units: [{ metal: 'Co', ligands: [...rep(5, 'NH3'), 'ONO'] }], free: [], note: '以 O 配位的叫亚硝酸根（nitrito）配合物，红色，容易变成黄色的异构体。' },
      ],
    },
    {
      type: 'list', id: 'hydrate', name: '水合异构：CrCl₃·6H₂O', note: '外界的 Cl⁻ 能立即与 Ag⁺ 沉淀，内界的不能，所以可以用 AgNO₃ 区分它们（这一句来自配合物的一般性质，出处待补）。', source: `${M}9.3.7`,
      compounds: [
        { id: 'cr6', name: '[Cr(H₂O)₆]Cl₃', units: [{ metal: 'Cr', ligands: rep(6, 'H2O') }], free: rep(3, 'Cl'), note: '[Cr(H₂O)₆]Cl₃ 是紫色。' },
        { id: 'cr5', name: '[CrCl(H₂O)₅]Cl₂·H₂O', units: [{ metal: 'Cr', ligands: [...rep(5, 'H2O'), 'Cl'] }], free: ['Cl', 'Cl', 'H2O'], note: '[CrCl(H₂O)₅]Cl₂·H₂O 是蓝绿色。' },
        { id: 'cr4', name: '反式-[CrCl₂(H₂O)₄]Cl·2H₂O', units: [{ metal: 'Cr', ligands: ['Cl', ...rep(4, 'H2O'), 'Cl'] }], free: ['Cl', 'H2O', 'H2O'], note: '[CrCl₂(H₂O)₄]Cl·2H₂O 是深绿色，市售试剂以它为主。' },
      ],
    },
    {
      type: 'list', id: 'ionization', name: '电离异构：[Co(NH₃)₅(SO₄)]NO₃', note: '两者溶于水时给出不同的离子：前者给出 NO₃⁻，后者给出 SO₄²⁻。', source: `${M}9.3.7`,
      compounds: [
        { id: 'so4', name: '[Co(NH₃)₅(SO₄)]NO₃', units: [{ metal: 'Co', ligands: [...rep(5, 'NH3'), 'SO4'] }], free: ['NO3'] },
        { id: 'no3', name: '[Co(NH₃)₅(NO₃)]SO₄', units: [{ metal: 'Co', ligands: [...rep(5, 'NH3'), 'NO3'] }], free: ['SO4'] },
      ],
    },
    {
      type: 'list', id: 'coordination', name: '配位异构：[Co(en)₃][Cr(CN)₆]', note: '阳离子和阴离子都是配离子时才会出现。', source: `${M}9.3.7`,
      compounds: [
        { id: 'co-cr', name: '[Co(en)₃][Cr(CN)₆]', units: [{ metal: 'Co', en: 3, ligands: [] }, { metal: 'Cr', ligands: rep(6, 'CN') }], free: [] },
        { id: 'cr-co', name: '[Cr(en)₃][Co(CN)₆]', units: [{ metal: 'Cr', en: 3, ligands: [] }, { metal: 'Co', ligands: rep(6, 'CN') }], free: [] },
      ],
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'coordination-isomers',
  title: '配合物的异构现象（Isomerism of complexes）',
  viz: 'molecule-3d',
  data,
  defaults: { fam: 'oct-42', a: 1, b: 2, la: '', lb: '', fit: false },
  formulas: [
    {
      tex: String.raw`N_{\text{摆法}}=\frac{6!}{n_a!\,n_b!\,n_c!\cdots}`,
      note: '6 个单齿配体放到八面体 6 个位置上的方法数，nₐ、n_b…… 是每种配体的个数。例如 Ma₄b₂ 为 6!/(4!·2!) = 15。有螯合配体时还要去掉跨在相对位置上的摆法，不能直接用这个式子。',
    },
    {
      tex: String.raw`N_{\text{朝向}}=\frac{24}{h}`,
      note: '八面体有 24 种旋转。一种异构体若有 h 种旋转（含不动）使自己不变，它就在全部摆法中出现 24/h 次。例如反式 Ma₄b₂ 的 h = 8，出现 3 次；顺式的 h = 2，出现 12 次，合计 15。',
    },
  ],
  conventions: [
    '只比较哪种配体在哪个位置，以及哪些位置由同一个螯合配体连接。配体绕键的转动和螯合环的扭曲不算不同的结构。',
    '立体异构体的种数把一对对映体算作 2 种，与教材表 9.6 相同。程序用同一方法重算了该表的 19 个通式，结果全部一致。',
    '方括号内是内界，与金属直接成键；方括号外是外界，图中画在下方，不连线。',
    '键长统一画，不按比例。',
  ],
  steps: [
    { title: '默认：两种摆法是不是同一种', text: '拖动“结构 A”和“结构 B”。A 和 B 看上去常常不同，但程序会试遍 24 种旋转，再判断它们是不是同一种。打开“把 B 转到与 A 重合”，可以直接看到结果。' },
    { title: '顺式与反式', text: '[CoCl₂(NH₃)₄]⁺ 有 15 种摆法，去掉重复后只剩两种：两个 Cl⁻ 相邻是顺式，相对是反式。' },
    { title: '面式与经式', text: '换成 [CoCl₃(NH₃)₃]。3 个 Cl⁻ 占一个面是面式；其中两个相对，就是经式。' },
    { title: '四面体没有顺反异构', text: '比较 [PtCl₂(NH₃)₂] 和四面体的 [NiCl₂(PPh₃)₂]。平面四方形有相邻和相对两种关系，四面体的 4 个位置却两两相邻，所以只有一种结构。' },
    { title: '螯合配体带来手性', text: '换成 [CoCl₂(en)₂]⁺。顺式有两种，互为镜像又不能重合，是一对对映体；反式只有一种。' },
    { title: '更多配体，更多异构体', text: '选 Ma₂b₂c₂：90 种摆法归为 6 种立体异构体，其中三对配体都是顺式的那一种有手性。' },
    { title: '构造异构', text: '选后面四组。它们的总组成相同，但与金属成键的原子不同：键合异构换了配位原子，水合异构和电离异构把内界与外界的成员互换，配位异构则在两个金属之间重新分配配体。' },
  ],
  crossLinks: ['inorganic/isomerization/linkage-isomerization'],
  prerequisites: ['inorganic/coordination/coordination-geometries'],
  sources: ['G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 9 章 9.1、9.3.1–9.3.5、9.3.7 Constitutional Isomers，表 9.6'],
};

export default item;

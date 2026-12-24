// IN-K55 角重叠模型（知识页，可视化类型 d-splitting）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SplitData } from '../../../knowledge/dsplit.ts';

const SRC = 'Miessler 第 5 版，表 10.12（八面体 CrX₆ 的角重叠参数）';
const data: SplitData = {
  geometries: ['octahedral', 'square-planar', 'square-pyramidal', 'trigonal-bipyramidal', 'tetrahedral', 'trigonal-planar', 'linear'],
  controls: ['set', 'geo', 'orb', 'lob', 'es', 'ep', 'n', 'zero'],
  side: 'ligands',
  presets: [
    { id: 'cn', label: '[Cr(CN)₆]³⁻（π 受体）', es: 7.53, ep: -0.93, n: 3, source: SRC },
    { id: 'nh3', label: '[Cr(NH₃)₆]³⁺（只有 σ）', es: 7.18, ep: 0, n: 3, source: SRC },
    { id: 'f', label: '[CrF₆]³⁻（π 给体）', es: 8.2, ep: 2, n: 3, source: SRC },
    { id: 'cl', label: '[CrCl₆]³⁻（π 给体）', es: 5.7, ep: 0.98, n: 3, source: SRC },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'angular-overlap',
  title: '角重叠模型（Angular overlap model, AOM）',
  viz: 'd-splitting',
  data,
  defaults: { set: 'nh3', geo: 'octahedral', orb: 'z²', lob: 'sigma', es: 7.18, ep: 0, n: 3, zero: 'ion', spin: 'auto', P: 18 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`E(d_i)=\sum_{L}\left[e_\sigma F_{\sigma,i}^2(L)+e_\pi\left(F_{\pi x,i}^2(L)+F_{\pi y,i}^2(L)\right)\right]`,
      note: '每个配体单独贡献，再相加。适用于本页的几何，这里不同 d 轨道之间没有交叉项；一般几何要对角化 5 × 5 矩阵，程序用的是同一个矩阵。',
    },
    {
      tex: String.raw`F_\sigma(z^2)=\tfrac12(3z^2-1),\quad F_\sigma(x^2-y^2)=\tfrac{\sqrt3}{2}(x^2-y^2),\quad F_\sigma(xy)=\sqrt3\,xy`,
      note: '(x, y, z) 是金属指向配体的单位向量，xz、yz 与 xy 同理。五个 d 轨道的 F_σ² 之和恒为 1，所以一个配体使五个能级合计升高 e_σ + 2e_π。',
    },
    {
      tex: String.raw`\Delta_o=3e_\sigma-4e_\pi,\qquad \Delta_t=\tfrac43 e_\sigma-\tfrac{16}{9}e_\pi=\tfrac49\Delta_o`,
      note: '配体相同、e_σ 与 e_π 不随几何变化时成立。',
    },
  ],
  conventions: [
    'e_π 的符号：π 给体为正，t₂g 升高，Δₒ 变小；π 受体为负，t₂g 降低，Δₒ 变大。Miessler 的正文对 π 受体另写成 Δₒ = 3e_σ + 4e_π（e_π 取正值），与表 10.12 和本页的写法是同一件事。',
    '零点是自由离子的 d 轨道，这是角重叠模型的写法；五个能级之和等于 Σ(e_σ + 2e_π)，不为零。切换到“平均”零点就是晶体场的写法，能级之间的差不变。',
    '右图配体上画的是给体轨道：大小正比于 |F|，相位取与 d 轨道同相重叠的一种，用来看重叠。图中的 d 能级本身对应反键组合，配体部分的相位应当相反。π 受体则画的是 π* 在配位原子上的那一瓣。',
    '“配体电子对共降低”按每个配体 2 个 σ 电子计算，π 给体再加 4 个 π 电子。这是模型的近似，没有计入金属的 s、p 轨道，也不能当作键能。',
    '四组 Cr(III) 参数来自八面体配合物的光谱，换到其他几何只作示意。自旋态按成对能 P = 18 × 10³ cm⁻¹（示意）取能量最低的一种。',
  ],
  steps: [
    { title: '默认：[Cr(NH₃)₆]³⁺ 的 d(z²)', text: '看右侧的表：z 轴上的配体 1、6 各贡献 1，赤道面的四个配体各贡献 1/4，合计 3，所以 E = 3e_σ。右图中轴向配体的给体轨道也画得大。' },
    { title: 'd(x²−y²) 为什么一样高', text: '切换轨道。轴向配体贡献 0，赤道面四个各贡献 3/4，合计也是 3。两个轨道简并，不是巧合，而是对称性的要求。' },
    { title: 'π 作用', text: '选 [CrF₆]³⁻，轨道选 xz，配体轨道选“π 轨道”。四个配体的 p 轨道与 d(xz) 肩并肩重叠，各贡献 1，合计 4e_π。F⁻ 是 π 给体，t₂g 升高，Δₒ 变小。' },
    { title: 'π 受体', text: '选 [Cr(CN)₆]³⁻：e_π 为负，t₂g 降到自由离子以下，Δₒ 增大。它与 NH₃ 的 e_σ 相近，Δₒ 却大得多，差别就在 π 作用。' },
    { title: '换几何', text: '改变几何构型，表格自动列出新的配体方向和系数。对四面体的 xy，每个配体贡献 1/3，合计 4/3 e_σ；e 轨道的 σ 系数为 0。' },
    { title: '自己调参数', text: '拖动 e_σ 和 e_π，实例变成“自定”。固定 e_σ，把 e_π 从负拖到正，就从 π 受体走到 π 给体，对应光谱化学序列从强场到弱场。' },
  ],
  crossLinks: ['inorganic/ligand-field/ligand-field-mo', 'inorganic/ligand-field/crystal-field'],
  prerequisites: ['inorganic/ligand-field/pi-effects', 'inorganic/ligand-field/crystal-field-shapes'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.4 Angular Overlap（表 10.10、10.11、10.12）',
  ],
};

export default item;

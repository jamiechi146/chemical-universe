// IN-K50 四面体、平面四方形与其他几何的分裂（知识页，可视化类型 d-splitting）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SplitData } from '../../../knowledge/dsplit.ts';

const data: SplitData = {
  geometries: ['octahedral', 'elongated', 'square-planar', 'square-pyramidal', 'trigonal-bipyramidal', 'tetrahedral', 'trigonal-planar', 'linear'],
  controls: ['geo', 'orb', 'D', 'q', 'n', 'spin'],
  side: 'geometry',
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'crystal-field-shapes',
  title: '四面体、平面四方形与其他几何的分裂（Splitting in tetrahedral, square planar and other fields）',
  viz: 'd-splitting',
  data,
  defaults: { geo: 'tetrahedral', orb: 'xy', D: 30, q: 1.2, n: 8, spin: 'auto', zero: 'ion', P: 18, lob: 'sigma' },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`E(d)=e_\sigma\sum_{L}F_\sigma^2(d,L)`,
      note: '每个配体使 d 轨道升高 e_σ·F_σ²，再对配体求和。F_σ 是 d 轨道在配体方向上的角度因子，沿 z 轴的配体对 d(z²) 的 F_σ 定为 1。这里只算 σ 作用，配体都相同。',
    },
    {
      tex: String.raw`\Delta_t=\tfrac{4}{9}\,\Delta_o`,
      note: '四面体场与八面体场之比。前提是金属、配体和金属–配体距离都相同。四面体只有 4 个配体，而且没有一个 d 轨道正对配体，所以分裂小。',
    },
    {
      tex: String.raw`e_\sigma(r)=e_\sigma(r_0)\left(\frac{r_0}{r}\right)^{5}`,
      note: '拉长八面体中轴向配体的 e_σ 随距离减小。五次方来自点电荷晶体场的距离关系，这里当作经验近似使用；变化范围只取 1 到 1.8 倍。',
    },
  ],
  conventions: [
    '零点是自由离子的 d 轨道。Δₒ 滑块表示“同样的配体组成八面体时的分裂能”，即 e_σ = Δₒ/3，各几何之间可以直接比较。数值为示意。',
    '坐标轴：八面体、平面四方形和四方锥的配体在 ±x、±y（和 z）轴上；三角双锥与平面三角形的主轴是 z；四面体的配体在立方体的四个相间顶点上。换一种坐标轴，轨道的名称会变，能级不变。',
    '四方锥取顶–底夹角 90°。真实分子常大于 90°，这时 xz、yz 会升高，z² 与 x²−y² 会降低。',
    '**平面四方形的 d(z²)**：只算 d 轨道时它升高 e_σ。真实分子中金属的 s 轨道会混进来，抵消大部分反键作用，使 d(z²) 降到接近非键的位置。所以平面四方形中 z² 与 xy、xz、yz 的先后次序不能由本图判断；可以确定的是 x²−y² 远高于其余四个。',
    '成对能固定为 P = 18 × 10³ cm⁻¹（示意），用来判断哪种自旋态能量最低。',
  ],
  steps: [
    { title: '默认：四面体', text: '次序与八面体相反：t₂（xy、xz、yz）在上，e（z²、x²−y²）在下。看右图，xy 的瓣指向立方体棱的中点，离配体较近；切换到 x²−y²，瓣指向面心，F_σ = 0。' },
    { title: '四面体几乎总是高自旋', text: '把 Δₒ 拖大：Δₜ 只有它的 4/9，通常小于成对能。低自旋四面体配合物很少见，Miessler 一书举出的例子是四(1-降冰片基)合钴。' },
    { title: '从八面体到平面四方形', text: '选“拉长八面体”，把轴向键长从 1 拖到 1.8。z²、xz、yz 逐步下降，x²−y² 与 xy 不动。轴向配体完全移走后就是“平面四方形”。' },
    { title: 'd⁸ 与平面四方形', text: '在平面四方形中取 d⁸，Δₒ 保持 30：8 个电子填满下面四个轨道，很高的 x²−y² 空着，没有未成对电子。Δₒ 小于 27 时本模型给出高自旋，但它低估了 z² 与 x²−y² 的间隔（见约定）。强场的 d⁸ 离子如 Pt(II) 因此偏爱这种几何。再换成四面体，d⁸ 必有 2 个未成对电子。' },
    { title: '五配位', text: '比较四方锥与三角双锥。四方锥最高的是 x²−y²；三角双锥最高的是 z²，因为它正对两个轴向配体，还与赤道面的三个配体有少量重叠。' },
    { title: '三配位与二配位', text: '平面三角形中 xy 与 x²−y² 在配体平面内，一起升高。直线形中只有 z² 升高。右侧小图把八种几何放在一起比较。' },
  ],
  crossLinks: ['inorganic/square-planar-substitution/associative-substitution', 'inorganic/ligand-field/angular-overlap'],
  prerequisites: ['inorganic/ligand-field/crystal-field'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.3.5 Tetrahedral Complexes、10.4.1 Sigma-Donor Interactions（表 10.10）、10.4.5 Magnitudes of e_σ, e_π, and Δ',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 16 章，16.2 The Square Planar ML₄ Molecule；第 17 章，17.2、17.3 Five Coordination',
  ],
};

export default item;

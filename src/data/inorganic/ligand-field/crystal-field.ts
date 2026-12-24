// IN-K49 八面体场中的 d 轨道分裂（知识页，可视化类型 d-splitting）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SplitData } from '../../../knowledge/dsplit.ts';

const data: SplitData = { geometries: ['octahedral'], controls: ['orb', 'D', 'n', 'spin', 'zero'], side: 'zero' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'crystal-field',
  title: '八面体场中的 d 轨道分裂（d-orbital splitting in an octahedral field）',
  viz: 'd-splitting',
  data,
  defaults: { geo: 'octahedral', orb: 'x²−y²', D: 20, n: 3, spin: 'auto', zero: 'mean', P: 18, lob: 'sigma' },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`2\times 0.6\,\Delta_o+3\times(-0.4\,\Delta_o)=0`,
      note: '重心规则（barycentre rule），属于晶体场理论。以五个 d 轨道的平均能量为零点时，两个 e_g 轨道各升高 0.6Δₒ，三个 t₂g 轨道各降低 0.4Δₒ，合计为零。',
    },
    {
      tex: String.raw`\mathrm{CFSE}=\left(-0.4\,n_{t_{2g}}+0.6\,n_{e_g}\right)\Delta_o`,
      note: '晶体场稳定化能（CFSE），配体场理论中叫 LFSE。零点是平均能级，不含电子成对能。n 是两组轨道中的电子数。',
    },
    {
      tex: String.raw`E(t_{2g})=0,\quad E(e_g)=3e_\sigma,\quad \Delta_o=3e_\sigma`,
      note: '同一个分裂在角重叠模型中的写法。零点是自由离子的 d 轨道，只算 σ 作用，六个配体相同。这时五个能级之和是 6e_σ，不是零。',
    },
  ],
  conventions: [
    '**晶体场理论**把配体看作点电荷或偶极。它只讲静电排斥：配体先让五个 d 轨道整体升高，再按方向分裂。它不描述金属–配体键，所以说不清配合物为什么稳定，也解释不了中性的 CO 为什么是强场配体。',
    '**配体场理论**用分子轨道讲同一件事：e_g 升高，是因为它与配体 σ 轨道组成了反键轨道；只有 σ 作用时 t₂g 是非键轨道，能量不变。配体的电子对进入成键轨道，这才是成键的来源。',
    '两种理论给出相同的分裂方式和相同的 Δₒ 符号，差别在零点和原因。“升高 0.6、降低 0.4”是相对平均能级说的，不能理解成 t₂g 电子比在自由离子中更稳定。',
    'Δₒ 也写作 10Dq。能量用 10³ cm⁻¹ 作单位；Δₒ 与成对能 P = 18 × 10³ cm⁻¹ 都是示意值。',
    '坐标轴指向六个配体。右图的轨道由类氢 3d 实函数算出；蓝色和橙色表示相反的相位，整体正负号没有物理意义。',
  ],
  steps: [
    { title: '默认：指向配体的 d(x²−y²)', text: '四个瓣正对 ±x、±y 方向的配体。静电图像说电子受排斥；轨道图像说重叠大、反键强。两种说法都得到能量升高。' },
    { title: 'd(z²)', text: '把轨道换成 z²。它对 ±z 的两个配体重叠很强，对赤道面的四个配体较弱，加起来正好与 x²−y² 相同，所以两者简并，合称 e_g。' },
    { title: 't₂g：避开配体', text: '换成 xz、yz 或 xy。瓣落在坐标轴之间，配体在它的节面上，σ 重叠为零，配体上也就没有画出给体轨道。这三个轨道简并，合称 t₂g。' },
    { title: '改变零点', text: '把零点从“平均”切换到“自由离子”。图中能级的间距完全不变，只是数值换了起点。右侧表格同时列出两种写法。' },
    { title: '改变 Δₒ 和电子数', text: '拖动 Δₒ，看 e_g 与 t₂g 的能量按 3 : 2 的比例移动。再把 d 电子数从 0 加到 10：d³ 填满一半 t₂g，d⁶ 低自旋填满 t₂g，稳定化能最大；d¹⁰ 时稳定化能回到零。' },
  ],
  crossLinks: ['inorganic/ligand-field/ligand-field-mo', 'inorganic/ligand-field/spin-states', 'inorganic/ligand-field/angular-overlap'],
  prerequisites: ['inorganic/atomic-structure/atomic-orbitals', 'inorganic/coordination/coordination-geometries'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.2.1 Crystal Field Theory、10.3.1 Molecular Orbitals for Octahedral Complexes、10.3.3 Ligand Field Stabilization Energy',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 1 章，1.6 The Crystal Field',
  ],
};

export default item;

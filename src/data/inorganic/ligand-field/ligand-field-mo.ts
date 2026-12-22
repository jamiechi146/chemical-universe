// IN-K53 八面体配合物的分子轨道（知识页，可视化类型 mo-diagram 的 molecule 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MoleculeData } from '../../../knowledge/octahedral.ts';

const data: MoleculeData = {
  mode: 'molecule',
  name: '[FeH₆]⁴⁻',
  metal: 'Fe',
  ligand: 'H',
  par: {
    Fe: [
      { n: 4, l: 0, H: -9.1, z: 1.9 },
      { n: 4, l: 1, H: -5.32, z: 1.9 },
      { n: 3, l: 2, H: -12.6, z: 5.35, z2: 2.0, c1: 0.5505, c2: 0.626 },
    ],
    H: [{ n: 1, l: 0, H: -13.6, z: 1.3 }],
  },
  d: [1.4, 2.2, 1.56],
  HL: [-15, -12.8, -13.6],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'ligand-field-mo',
  title: '八面体配合物的分子轨道（Molecular orbitals of octahedral complexes）',
  viz: 'mo-diagram',
  data,
  defaults: { mo: '2eg', k: 1, n: 6, d: 1.56, HL: -13.6, iso: 0.12 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\Gamma_\sigma=A_{1g}+E_g+T_{1u}`,
      note: '六个配体的 σ 轨道在 O_h 点群中的约化结果。只有对称性相同的轨道才能混合：a₁g 与金属 s，t₁u 与金属 p，e_g 与 d(z²)、d(x²−y²)。金属的 t₂g（d(xz)、d(yz)、d(xy)）没有对应的 σ 组合，所以是非键轨道。',
    },
    {
      tex: String.raw`\sum_j\left(H_{ij}-E\,S_{ij}\right)c_j=0,\qquad H_{ij}=K\,S_{ij}\,\frac{H_{ii}+H_{jj}}{2}`,
      note: '扩展 Hückel 法：重叠积分 S 由 Slater 轨道精确算出，H_ii 取原子轨道的电离能，K 以 1.75 为基础并按能级差加权。它给出轨道的对称性、形状和大致次序，不给出可靠的能量数值。',
    },
    {
      tex: String.raw`\Delta_o=E(2e_g^*)-E(t_{2g})\approx\frac{\left(H_{dL}-E_d S_{dL}\right)^2}{E_d-E_L}`,
      note: '二阶微扰近似，适用于 |H − E S| 远小于能级差 E_d − E_L 的情形，只考虑 σ 作用。重叠越大、配体能级离金属 d 能级越近，Δₒ 越大。',
    },
  ],
  conventions: [
    '模型配体只有一个 σ 轨道（H 的 1s），所以这里没有 π 作用；真实例子是 SrMg₂FeH₈ 等氢化物中的 [FeH₆]⁴⁻（Fe(II)，d⁶，18 电子）。距离默认取 1.56 Å（待核实）。',
    '电子按离子法计数：每个 H⁻ 给出 2 个电子，共 12 个，其余是金属的 d 电子。改变 d 电子数时，按低自旋填充，而且不重新计算能级。',
    '符号沿用常见写法：小写字母表示分子轨道，数字表示同一对称性中从低到高的次序，星号表示反键。Albright 一书把 2e_g* 写作 2e_g。',
    '轨道参数（H_ii 与 Slater 指数）：Fe 4s −9.10 eV、4p −5.32 eV、3d −12.60 eV；H 1s −13.60 eV。数值取自文献的检索摘要，没有看到原表（待核实）。',
    '等值面取网格上 |ψ| 最大值的一个比例；蓝色 ψ > 0，橙色 ψ < 0，整体的正负号没有物理意义。',
  ],
  steps: [
    { title: '默认：2e_g* 反键轨道', text: '金属的 d(z²) 与 ±z 方向的配体符号相反，中间出现节面。拖动“简并轨道中的第几个”，看另一个 d(x²−y²) 与四个配体的组合。这两个轨道能量完全相同。' },
    { title: '1e_g 成键轨道', text: '切换到 1e_g：同样的金属轨道与配体同相重叠。它和 2e_g* 是同一对相互作用的成键与反键两部分。' },
    { title: 't₂g 非键轨道', text: '切换到 t₂g：d(xy)、d(xz)、d(yz) 的四个瓣都朝向配体之间，正负重叠互相抵消。能级图中它的能量与金属 3d 相同。' },
    { title: 'a₁g 与 t₁u', text: '金属的 4s 和 4p 也参与成键：1a₁g 在六个方向上同号，1t₁u 有一个通过金属的节面。它们主要在配体上，对应的反键轨道很高。' },
    { title: 'Δₒ 从哪里来', text: '拖动距离：越短，2e_g* 越高，而 t₂g 不动，Δₒ 变大。拖动配体能级：越接近金属 3d，混合越强，Δₒ 也变大。晶体场理论只把 Δₒ 归因于静电排斥，这里可以看出它其实来自共价的 σ 反键作用。' },
    { title: '电子数', text: '改变 d 电子数：d⁶ 时共 18 个价电子，刚好填满全部成键和非键轨道。超过 d⁶ 的电子进入 2e_g*，削弱金属–配体键；少于 d⁶ 时 t₂g 没有填满。' },
  ],
  crossLinks: ['organic/organometallic-concepts/electron-counting', 'inorganic/electron-transfer/inner-sphere'],
  prerequisites: ['inorganic/ligand-field/crystal-field', 'inorganic/molecular-orbitals/polyatomic-mo'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 15 章，15.2 Octahedral ML₆',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.3.1 Molecular Orbitals for Octahedral Complexes',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 13 章，13.4 Organometallic Materials（[FeH₆]⁴⁻）',
    'Ľ. Benco, Ľ. Smrčok, Clays Clay Miner. 1995, 43, 8, doi:10.1346/CCMN.1995.0430102（Fe 与 H 的扩展 Hückel 参数，待核实）',
  ],
};

export default item;

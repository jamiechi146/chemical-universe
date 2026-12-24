// IN-K60 磁交换与超交换（知识页，可视化类型 magnetism 的 pair 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MagnetismData } from '../../../knowledge/magnetism.ts';

const data: MagnetismData = { mode: 'pair' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'exchange-coupling',
  title: '磁交换与超交换（Exchange coupling and superexchange）',
  viz: 'magnetism',
  data,
  defaults: { JF: 40, de: 0.3, U: 5, g: 2.1, T: 100, y: 'chi' },
  formulas: [
    {
      tex: String.raw`\hat H=-J\,\hat{\mathbf S}_1\cdot\hat{\mathbf S}_2,\qquad E(S{=}0)-E(S{=}1)=J`,
      note: 'Heisenberg 自旋哈密顿量，两个 S = 1/2。单重态能量 +3J/4，三重态 −J/4。J < 0 为反铁磁，J > 0 为铁磁。',
    },
    {
      tex: String.raw`J=J_F+J_{AF}=2K_{12}-\frac{(\Delta e)^2}{U_{\mathrm{eff}}}`,
      note: '一个电子在一个磁轨道上的两中心模型。K₁₂ 是两个磁轨道的交换积分，Δe 是它们同相与反相组合的能级差，U 是两个电子挤在同一中心的净排斥能。条件：Δe 远小于 U。',
    },
    {
      tex: String.raw`\chi=\frac{2N_Ag^2\mu_B^2}{k_BT}\,\frac{1}{3+e^{-J/k_BT}}`,
      note: 'Bleaney–Bowers 方程，按每摩尔二聚体计。把单重态（无磁性）和三重态（m_S = −1、0、1）代入 van Vleck 公式就得到它。不含零场分裂、二聚体之间的作用和顺磁杂质。',
    },
  ],
  conventions: [
    'J 的写法有三种：−J S₁·S₂（本页，与 Albright 一书相同）、−2J S₁·S₂ 和 +J S₁·S₂。同一个能隙，J 的数值会差一倍或反号。右侧的表给出换算；引用 J 时必须写明哈密顿量。',
    'J_F 用 cm⁻¹，Δe 与 U 用 eV，1 eV = 8065.5 cm⁻¹。数值为示意，不对应某个化合物；U 的真实大小难以确定。',
    '**磁轨道**（magnetic orbital）是填了一个电子的 d 轨道，它已经混入了配体 p 轨道的“尾巴”。',
    'χ 与 χT 都按每摩尔二聚体给出；有的文献按每摩尔金属离子，数值减半。',
  ],
  steps: [
    { title: '默认：反铁磁的一对', text: 'Δe 项超过 J_F，J < 0。降温时 χ 先升到最大，再下降到零：自旋两两配对，落入没有磁性的单重态。Bleaney 与 Bowers 用这个想法解释了乙酸铜的异常磁性。' },
    { title: '看 χT', text: '纵坐标换成 χT。反铁磁的曲线随降温下降；虚线是互不影响的两个自旋。升温到 k_BT ≫ |J| 时，曲线向虚线靠拢。' },
    { title: '关掉轨道相互作用', text: '把 Δe 拖到 0，只剩 J_F > 0。三重态成为基态，χT 随降温上升，趋向 S = 1 的值。再把 J_F 也拖到 0，曲线与虚线重合，回到 Curie 定律。' },
    { title: '超交换：通过配体', text: '两个金属离子常被氧隔开，直接重叠很小。作用通过桥联配体的 p 轨道传递：磁轨道在配体上的“尾巴”若能互相重叠，Δe 大，得到反铁磁。' },
    { title: '桥的几何决定符号', text: '若两个“尾巴”在桥原子上接近互相垂直，重叠积分约为 0，J_AF 消失，但重叠密度仍在，J_F 留下，成为铁磁。Albright 一书用 LiCuVO₄ 中共边的 CuO₄ 平面说明这一点。Goodenough–Kanamori 规则总结的就是这类规律。' },
    { title: '改变 U', text: '增大 U，J_AF 变小。反铁磁稳定化来自电子短暂跳到对方中心；U 越大，这种混合越难。' },
  ],
  crossLinks: ['inorganic/condensation/iron-olation'],
  prerequisites: ['inorganic/ligand-field/magnetic-moment', 'inorganic/molecular-orbitals/fragment-orbitals'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 24 章，24.4 Symmetric Spin Exchange；第 12 章，12.5 节的式 12.23–12.26',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.1.2（反铁磁性的定义）',
    'B. Bleaney, K. D. Bowers, Anomalous paramagnetism of copper acetate, Proc. R. Soc. London, Ser. A 1952, 214, 451–465, doi:10.1098/rspa.1952.0181（只读到摘要）',
  ],
};

export default item;

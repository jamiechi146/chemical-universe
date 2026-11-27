// OG-K02 σ 键与 π 键：轨道重叠（知识页，可视化类型 mo-diagram）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MoData } from '../../../knowledge/mo.ts';

const data: MoData = { mode: 'two-centre', kinds: ['pp-pi', 'pp-sigma', 'sp3-sigma', 'ss'] };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'sigma-pi',
  title: 'σ 键与 π 键：轨道重叠（σ and π bonds）',
  viz: 'mo-diagram',
  data,
  defaults: { kind: 'pp-pi', d: 1.34, mo: 'bonding', iso: 0.35 },
  formulas: [
    {
      tex: String.raw`\psi_\pm=\frac{\phi_A\pm\phi_B}{\sqrt{2(1\pm S)}},\qquad S=\int\phi_A\phi_B\,d\tau`,
      note: '两个相同原子轨道的线性组合（LCAO）：同相叠加得到成键轨道 ψ₊，反相叠加得到反键轨道 ψ₋。重叠积分 S 由本页按原子轨道函数数值积分算出。',
    },
    {
      tex: String.raw`E_\pm=\frac{\alpha\pm\beta}{1\pm S},\qquad \beta\approx K\,S\,\alpha\quad(K=1.75)`,
      note: '考虑重叠时的两个能级。β 用 Wolfsberg–Helmholz 近似与 S 成正比，所以重叠越大，分裂越大。因为分母 1 ± S，反键轨道升高的幅度大于成键轨道降低的幅度。',
    },
    {
      tex: String.raw`\sigma:\ \text{绕键轴旋转对称}\qquad \pi:\ \text{有一个包含键轴的节面}`,
      note: 'σ 键由沿键轴方向的重叠形成（s–s、头碰头的 p–p、杂化轨道–杂化轨道）；π 键由两个平行的 p 轨道肩并肩重叠形成，电子密度在键轴的上下两侧。',
    },
  ],
  conventions: [
    '原子轨道用类氢函数：碳 2s、2p 的有效核电荷取 Slater 值 Z = 3.25，氢 1s 取 Z = 1。类氢 2p 与 ζ = Z/2 的 Slater 2p 函数相同，校验脚本用 Mulliken 的解析式核对了本页的数值重叠积分。',
    '键轴为 x 轴，原子 A 在左、B 在右；“头碰头”时两个 p 轨道都指向对方（B 上取 −p_x），sp³ 杂化轨道也互相指向对方。',
    '能级图只表示定性的相对高低（以 |α| 为单位，示意），不代表真实的键能；K = 1.75 是扩展 Hückel 法的常用取值。',
    '等值面取网格上 |ψ| 最大值的一个比例（示意）；蓝色 ψ > 0，橙色 ψ < 0。',
  ],
  steps: [
    { title: 'π 键', text: '默认显示两个碳 2p 轨道在 1.34 Å（C=C 键长）处肩并肩重叠：成键 π 轨道在键轴上下各有一团电子密度，键轴所在的平面是节面。' },
    { title: '头碰头的 p–p 重叠', text: '切换到 σ(p–p)：同样 1.34 Å 时 S ≈ 0.33，比 π 的 0.27 略大；但距离很近时（约 1.26 Å 以下）σ(p–p) 反而小于 π，因为 p 轨道的背瓣也进入了重叠区域、符号相反。' },
    { title: '杂化轨道的 σ 重叠', text: '切换到 σ(sp³–sp³)：两个杂化轨道的大瓣对准，S ≈ 0.70（1.34 Å）、0.66（1.54 Å），远大于 p–p 的 π 重叠。这是 σ 键通常比 π 键更强的原因。' },
    { title: '距离', text: '拖动距离：π 重叠随距离衰减得比 σ 快（1.54 Å 时 π 约 0.19，2.0 Å 时只有 0.08）。所以 π 键只在原子靠得很近（双键、三键）时才重要，也不能绕键轴自由旋转。' },
    { title: '反键轨道', text: '切换到“反键”：两个原子之间多了一个垂直于键轴的节面。右栏能级图中，反键轨道升高的幅度大于成键轨道降低的幅度，所以两个原子各带两个电子（共四个）时不成键（例如 He₂）。' },
    { title: 'H₂ 的 σ 键', text: '切换到 σ(1s–1s)，距离调到 0.74 Å（H₂ 的键长）：S ≈ 0.75，与解析式 e^{−R}(1 + R + R²/3) 一致。' },
  ],
  crossLinks: ['organic/addition/halogen-addition', 'organic/pericyclic/diels-alder', 'organic/structure-bonding/hyperconjugation'],
  prerequisites: ['organic/structure-bonding/hybrid-orbitals'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：分子结构与分子轨道相关章节（章节号待核实）',
    'R. S. Mulliken, C. A. Rieke, D. Orloff, H. Orloff, J. Chem. Phys. 1949, 17, 1248（Slater 轨道重叠积分的解析式）',
    'M. Wolfsberg, L. Helmholz, J. Chem. Phys. 1952, 20, 837（β 与 S 成正比的近似）',
  ],
};

export default item;

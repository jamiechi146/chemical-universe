// OG-K03 超共轭（碳正离子与自由基的稳定性）（知识页，可视化类型 mo-diagram）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MoData } from '../../../knowledge/mo.ts';

const data: MoData = { mode: 'hyperconjugation' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'hyperconjugation',
  title: '超共轭：碳正离子与自由基的稳定性（Hyperconjugation）',
  viz: 'mo-diagram',
  data,
  qualitative: true,
  defaults: { species: 'cation', groups: 1, theta: 0, single: false },
  formulas: [
    {
      tex: String.raw`\beta_i=\beta_0\cos\theta_i`,
      note: '相邻 C–H 键的 σ 轨道与空 p 轨道的相互作用正比于两者的重叠，重叠随二面角 θ（C–H 键与 p 轨道轴之间的夹角，在 Newman 投影中量取）按 cos θ 变化：平行时最大，C–H 键落在 p 轨道的节面内时为零。',
    },
    {
      tex: String.raw`\sum_{i=1}^{3}\cos^2\!\left(\theta+\tfrac{2\pi(i-1)}{3}\right)=\tfrac32`,
      note: '一个甲基的三根 C–H 键相隔 120°：无论甲基怎样转动，三者的 cos² 之和都是 3/2，所以整个甲基的超共轭稳定化与转动无关。',
    },
    {
      tex: String.raw`E=\frac{\varepsilon_\sigma+\varepsilon_p}{2}\mp\sqrt{\frac{\Delta^2}{4}+\beta_{\text{eff}}^2},\qquad \beta_{\text{eff}}^2=\sum_i\beta_i^2`,
      note: '几根能量相同的 C–H 键只有一种组合与 p 轨道相互作用，问题化为 2 × 2 的久期方程（忽略重叠）。Δ = ε_p − ε_σ。',
    },
    {
      tex: String.raw`\Delta E\approx\frac{2\beta_{\text{eff}}^2}{\Delta}\ (\text{正离子}),\qquad \frac{\beta_{\text{eff}}^2}{\Delta}\ (\text{自由基})`,
      note: '二阶微扰近似：正离子中两个电子都降低；自由基多出的一个电子进入升高的反键组合，净稳定化约为一半。',
    },
  ],
  conventions: [
    'Δ、β₀ 取示意值（以 |β₀| 的量级为单位），图中能量只表示定性的相对高低，不代表真实的稳定化能数值。',
    '只考虑 C–H 键的超共轭；C–C 键同样可以作为给体（叔碳正离子中邻位的 C–C 键也有贡献），本页不单独画出。',
    '不考虑重叠积分，所以成键、反键组合的移动幅度相等；超共轭之外的诱导效应等也会影响碳正离子的稳定性，本页不涉及。',
    'Newman 投影沿 C⁺–C 键观看：前面是带空 p 轨道（竖直）的 C⁺，后面的圆是甲基碳；p 轨道两个瓣的颜色表示相位。',
  ],
  steps: [
    { title: '乙基正离子', text: '空的 2p 轨道与相邻甲基的 C–H σ 键重叠：σ 电子部分离域到 p 轨道上，正电荷分散，体系能量降低。右栏能级图中，σ(C–H) 与 p 组合成一个更低的成键组合（两个电子）和一个更高的空组合。' },
    { title: '转动甲基', text: '拖动二面角 θ：每根 C–H 键的 cos²θ 在变，但三根之和始终是 3/2，总稳定化不变。所以超共轭不会让甲基有明显的转动能垒。' },
    { title: '只看一根 C–H 键', text: '打开“只看一根 C–H 键”：θ = 0°（C–H 键与 p 轨道平行）时稳定化最大，θ = 90°（C–H 键在 p 轨道的节面内）时为零。在构象被固定的体系中，这决定了哪根键能参与超共轭。' },
    { title: '取代基越多越稳定', text: '把甲基数从 0 增加到 3（甲基、乙基、异丙基、叔丁基正离子）：参与超共轭的 C–H 键从 0 根增加到 9 根，稳定化依次增大，这与碳正离子稳定性“叔 > 仲 > 伯 > 甲基”的次序一致。' },
    { title: '自由基', text: '换成自由基：p 轨道中有一个电子，它进入升高的反键组合，抵消了一部分稳定化，净效果约为正离子的一半。所以烷基对自由基的稳定作用比对碳正离子弱，但次序相同。' },
  ],
  crossLinks: ['organic/substitution/sn1', 'organic/rearrangement/wagner-meerwein', 'organic/substitution/radical-halogenation'],
  prerequisites: ['organic/structure-bonding/sigma-pi'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：碳正离子稳定性与超共轭相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：超共轭与分子轨道相关章节（章节号待核实）',
  ],
};

export default item;

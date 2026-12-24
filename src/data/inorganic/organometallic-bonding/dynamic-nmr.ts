// IN-K86 流变分子的变温 NMR（知识页，可视化类型 nmr-spectrum 的 exchange 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { ExchangeData } from '../../../knowledge/exchange.ts';

const C = 273.15;
const data: ExchangeData = {
  mode: 'exchange',
  ring: {
    name: '[Fe(η⁵-C₅H₅)(η¹-C₅H₅)(CO)₂]',
    A: 3.5, B: 6.3, C: 6.05,
    temps: [-80, -64, -52, -40, -19, 30].map((t) => Math.round(t + C)),
    source: '化学位移由 Miessler 5e 图 13.54 读出（约 ±0.05 ppm），归属按 Crabtree 7e 图 10.5',
  },
  coupled: { dd: 10, JA: 150, JB: 110, note: '示意值：³¹P 核在两个位置之间交换，并与自旋 ½ 的金属核（如 ¹⁰³Rh）偶合' },
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'dynamic-nmr',
  title: '流变分子的变温 NMR（Variable-temperature NMR of fluxional molecules）',
  viz: 'nmr-spectrum',
  data,
  defaults: { view: 'two', T2: 298, G2: 60, F2: 400, dd: 0.5, pA: 0.5, Tr: 209, Gr: 45, Fr: 60, mech: '12', Tc: 250, Gc: 55, Fc: 400, way: 'intra' },
  formulas: [
    {
      tex: String.raw`\begin{aligned}\frac{\mathrm dM_j}{\mathrm dt}={}&\left(2\pi i\nu_j-\pi w_0\right)M_j\\ &-\sum_{l}k_{jl}M_j+\sum_{l}k_{lj}M_l\end{aligned}`,
      note: 'Bloch–McConnell 方程（横向磁化）。每个位置 j 有自己的频率 ν，交换把磁化从一个位置带到另一个位置。适用条件：射频场很弱，交换的核之间没有强偶合。谱线由它的稳态解算出。',
    },
    {
      tex: String.raw`k_c=\frac{\pi\,\Delta\nu}{\sqrt2}\approx2.22\,\Delta\nu`,
      note: '两个峰恰好合并时的速率常数（s⁻¹），Δν 以 Hz 为单位。适用条件：两个位置布居相等、彼此没有偶合、自然线宽远小于 Δν。',
    },
    {
      tex: String.raw`\begin{gathered}k=\frac{k_\mathrm BT}{h}\,e^{-\Delta G^\ddagger/RT}\\ \Delta G^\ddagger=RT_c\ln\frac{\sqrt2\,k_\mathrm BT_c}{\pi h\,\Delta\nu}\end{gathered}`,
      note: 'Eyring 方程，传输系数取 1。第二式把合并温度换成该温度下的 ΔG‡。图中设 ΔG‡ 不随温度改变，也就是取 ΔS‡ = 0；分子内重排的 ΔS‡ 通常很小。',
    },
    {
      tex: String.raw`\begin{gathered}k=\pi\left(W_{1/2}-w_0\right)\ (\text{慢交换})\\ k=\frac{\pi(\Delta\nu)^2}{2\left(W_{1/2}-w_0\right)}\ (\text{快交换})\end{gathered}`,
      note: 'W 是半高宽（Hz），w₀ 是没有交换时的线宽。第一式只用于两个峰还分得很开时，第二式只用于合并后已经变窄、两个位置布居相等时。',
    },
    {
      tex: String.raw`\delta_\text{平均}=\frac{n_1\delta_1+n_2\delta_2}{n_1+n_2}`,
      note: '快交换极限的峰位，是各位置化学位移按布居的加权平均。前提是布居和化学位移本身不随温度变化。',
    },
  ],
  conventions: [
    '两位点模型中，k 是 A → B 的速率常数；反方向由平衡布居得到：k(B→A) = k ×（A 的布居 ÷ B 的布居）。',
    'η¹-环模型中，k 是金属离开所在碳的总速率常数，向左、向右各占一半。',
    'Δν（Hz）= Δδ（ppm）× 观测核的共振频率（MHz）。“磁场”以 ¹H 的频率表示；³¹P 的频率按它的 0.405 倍计算。',
    '自然线宽 w₀ 一律取 2 Hz。叠放的各条谱线分别按自己的最高峰缩放，不能比较高低；H–H 偶合没有画出。',
    'η¹-环的 ΔG‡ 默认值 45 kJ/mol 是示意值：取它是为了让算出的谱图与教材图中的温度大致对应，不是文献报道的数值。教材原图的仪器频率没有写明，按 60 MHz 计算（待核实）。',
  ],
  steps: [
    { title: '慢交换：两个峰', text: '把温度调到最低：交换很慢，A 和 B 各有一个尖峰。稍微升温，两个峰先变宽，因为核在每个位置停留的时间变短了。' },
    { title: '合并', text: '按“到合并温度”：两峰之间的凹陷刚好消失，此时 k = πΔν/√2。读出这个温度，就能算出 ΔG‡。' },
    { title: '快交换：一个平均峰', text: '继续升温，合并后的峰越来越窄，停在两个位移的加权平均处。改变 A 的布居，平均峰向布居多的一侧移动。' },
    { title: '磁场的影响', text: '只提高磁场，ΔG‡ 不变，但以 Hz 计的 Δν 变大，要更快的交换才能合并，所以合并温度升高。右图中的水平线随之上移。' },
    { title: '实例：金属沿环迁移', text: '切换到“η¹-C₅H₅ 环上的迁移”。升温时 H(B) 比 H(C) 先变宽：1,2-迁移每走一步，H(B) 都会换位置，H(C) 只有一半机会换位置。改成 1,3-迁移，次序反过来，与实验不符。η⁵-环的单峰（约 4.5 ppm）始终不变，图中没有画。' },
    { title: '实例：羰基的桥–端交换', text: '[CpFe(CO)₂]₂ 的 ¹H 谱在约 −50 °C 以下，顺式和反式异构体的 Cp 各出一个峰，室温下只有一个峰。¹³C 谱测得羰基交换的活化能为 49.0 ± 4 kJ/mol。可以在两位点模型中把 ΔG‡ 调到 49 附近，看变化发生在什么温度。' },
    { title: '分子内还是解离', text: '切换到“偶合是否保留”，把温度升到最高。分子内交换时，P 始终与同一个 Rh 相连，平均峰仍是双峰；先解离再结合时，P 会换到别的 Rh 上，偶合被平均掉，只剩单峰。[RhH₂Cl(PPh₃)₃] 中，H 反位的 PPh₃ 在 30 °C 失去与 Rh 的偶合，降到 −25 °C 又恢复，说明它在可逆地解离。' },
  ],
  crossLinks: ['inorganic/isomerization/ring-whizzing', 'inorganic/isomerization/carbonyl-scrambling'],
  prerequisites: ['organic/structure-determination/proton-nmr'],
  sources: [
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 10 章，10.4 ³¹P NMR Spectroscopy、10.5 Dynamic NMR',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 13 章，13.8.2 NMR Spectra（图 13.54）',
    'M. J. Bennett, F. A. Cotton, A. Davison, J. W. Faller, S. J. Lippard, S. M. Morehouse, J. Am. Chem. Soc. 1966, 88, 4371, doi:10.1021/ja00971a012（只核对了题录）',
    'D. C. Harris, E. Rosenberg, J. D. Roberts, J. Chem. Soc., Dalton Trans. 1974, 2398, doi:10.1039/DT9740002398（只读了摘要）',
  ],
};

export default item;

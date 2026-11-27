// OG-K26 质谱：分子离子与碎裂（知识页，可视化类型 ms-fragmentation）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MsData } from '../../../knowledge/ms.ts';

// m/z and isotope patterns are computed from the formulas; relative intensities are illustrative.
const data: MsData = {
  molecules: [
    {
      id: '2-hexanone',
      name: '2-己酮 CH₃CO(CH₂)₃CH₃',
      formula: 'C6H12O',
      fragments: [
        { id: 'M', ion: 'C6H12O', loss: '', process: '分子离子 M•⁺：失去一个电子（通常是羰基氧上的孤对电子）。', rel: 12 },
        { id: '85', ion: 'C5H9O', loss: 'CH3', process: 'α-断裂：羰基另一侧失去甲基自由基，得到酰基正离子。', rel: 6 },
        { id: '58', ion: 'C3H6O', loss: 'C3H6', process: 'McLafferty 重排：羰基氧通过六元环过渡态夺取 γ-H，β–γ 键断裂，失去丙烯（中性分子），留下烯醇自由基正离子 CH₂=C(OH)CH₃•⁺。', rel: 60 },
        { id: '57', ion: 'C4H9', loss: 'C2H3O', process: '丁基正离子（羰基碳与 C3 之间断裂，电荷留在烷基一侧）。', rel: 20 },
        { id: '43', ion: 'C2H3O', loss: 'C4H9', process: 'α-断裂：失去丁基自由基，得到乙酰基正离子 CH₃C≡O⁺（共振稳定），为基峰。', rel: 100 },
      ],
    },
    {
      id: 'ethylbenzene',
      name: '乙苯 C₆H₅CH₂CH₃',
      formula: 'C8H10',
      fragments: [
        { id: 'M', ion: 'C8H10', loss: '', process: '分子离子 M•⁺：芳香 π 体系失去一个电子，比较稳定，峰较强。', rel: 30 },
        { id: '91', ion: 'C7H7', loss: 'CH3', process: '苄位断裂：失去甲基自由基，生成苄基正离子，它可重排为芳香性的草鎓离子（C₇H₇⁺），为基峰。', rel: 100 },
        { id: '65', ion: 'C5H5', loss: 'C3H5', process: 'C₇H₇⁺ 再失去乙炔（C₂H₂）生成 C₅H₅⁺；这里列出的是相对分子离子的总丢失（CH₃ + C₂H₂）。', rel: 10 },
      ],
    },
    {
      id: 'chlorobenzene',
      name: '氯苯 C₆H₅Cl',
      formula: 'C6H5Cl',
      fragments: [
        { id: 'M', ion: 'C6H5Cl', loss: '', process: '分子离子 M•⁺，为基峰；含一个 Cl，所以 M + 2 峰约为 M 的三分之一。', rel: 100 },
        { id: '77', ion: 'C6H5', loss: 'Cl', process: '失去氯原子（自由基），得到苯基正离子。', rel: 45 },
        { id: '51', ion: 'C4H3', loss: 'C2H2Cl', process: '苯基正离子再失去乙炔（C₂H₂）；这里列出的是相对分子离子的总丢失（Cl + C₂H₂）。', rel: 15 },
      ],
    },
    {
      id: '1-bromopropane',
      name: '1-溴丙烷 CH₃CH₂CH₂Br',
      formula: 'C3H7Br',
      fragments: [
        { id: 'M', ion: 'C3H7Br', loss: '', process: '分子离子 M•⁺；含一个 Br，M 与 M + 2 两个峰几乎等高（⁷⁹Br : ⁸¹Br ≈ 1 : 1）。', rel: 25 },
        { id: '43', ion: 'C3H7', loss: 'Br', process: 'C–Br 键断裂，失去溴原子，得到丙基正离子，为基峰。', rel: 100 },
      ],
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'mass-spec',
  title: '质谱：分子离子与碎裂（Mass spectrometry）',
  viz: 'ms-fragmentation',
  data,
  qualitative: true,
  defaults: { mol: '2-hexanone', pick: 3, iso: true },
  formulas: [
    {
      tex: String.raw`\mathrm{M}+e^-\longrightarrow\mathrm{M}^{\bullet+}+2e^-,\qquad \mathrm{M}^{\bullet+}\longrightarrow\mathrm{F}^++\mathrm{R}^\bullet\ \ \text{或}\ \ \mathrm{F}^{\bullet+}+\text{中性分子}`,
      note: '电子轰击（EI，通常 70 eV）：分子失去一个电子成为自由基正离子 M•⁺，再碎裂。只有带电的碎片被检测；奇电子离子失去自由基得到偶电子离子，失去中性分子（如 McLafferty 重排）得到奇电子离子。',
    },
    {
      tex: String.raw`\frac{I(\mathrm{M}+1)}{I(\mathrm{M})}\approx1.1\%\times n_\mathrm{C},\qquad \frac{I(\mathrm{M}+2)}{I(\mathrm{M})}\approx\frac13\ (\mathrm{Cl}),\ \approx1\ (\mathrm{Br})`,
      note: '同位素峰：¹³C 天然丰度约 1.07%，所以 M + 1 峰的相对强度约为碳原子数 × 1.1%；³⁷Cl/³⁵Cl ≈ 0.32，⁸¹Br/⁷⁹Br ≈ 0.97。本页按天然丰度逐个元素卷积计算完整的同位素峰簇。',
    },
  ],
  conventions: [
    'm/z 按各元素最丰同位素的整数质量计算（单电荷离子）；侧栏给出分子的单同位素精确质量。',
    '碎片的相对强度只是示意，用来表示哪个峰强、哪个峰弱，不是某台仪器的实测谱；各碎片的生成途径按教材的常见写法。',
    '校验脚本检查每个碎片的分子式加上中性丢失等于分子式。',
  ],
  steps: [
    { title: '分子离子', text: 'm/z 最大的主要峰通常是分子离子 M•⁺，它给出分子量。2-己酮 C₆H₁₂O 的 M = 100。' },
    { title: 'α-断裂', text: '与羰基相邻的键断裂，生成共振稳定的酰基正离子：2-己酮失去丁基自由基得到 m/z 43（CH₃CO⁺，基峰），失去甲基得到 m/z 85。' },
    { title: 'McLafferty 重排', text: '有 γ-H 的羰基化合物：经六元环过渡态，γ-H 转移到氧上，β–γ 键断裂，失去一个烯烃。2-己酮失去丙烯，得到 m/z 58 的奇电子离子——注意它的质量是偶数。' },
    { title: '同位素峰', text: '切换到氯苯和 1-溴丙烷：含一个 Cl 的离子有约 3 : 1 的 M、M + 2 峰；含一个 Br 的离子 M、M + 2 几乎等高。看到这样的峰簇，就能判断分子中有 Cl 或 Br。' },
    { title: '稳定的碎片离子', text: '乙苯的基峰 m/z 91（C₇H₇⁺）：苄基正离子可以重排为芳香性的草鎓离子，非常稳定。' },
  ],
  crossLinks: ['organic/structure-determination/ir-modes'],
  prerequisites: [],
  sources: [
    'F. W. McLafferty, F. Tureček, Interpretation of Mass Spectra, 4th ed., University Science Books, 1993',
    'R. M. Silverstein, F. X. Webster, D. J. Kiemle, Spectrometric Identification of Organic Compounds, 7th ed., Wiley, 2005',
    'IUPAC 同位素丰度（Isotopic compositions of the elements）',
  ],
};

export default item;

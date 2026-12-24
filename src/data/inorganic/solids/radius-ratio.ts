// IN-K34 半径比规则及其局限（知识页，可视化类型 crystal-cell 的 ratio 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { RatioData } from '../../../knowledge/crystal.ts';

const data: RatioData = {
  mode: 'ratio',
  source: 'Miessler 5e，表 2.9 与表 2.12（Shannon 的六配位晶体半径，pm）；实际结构：Miessler 5e 7.1.2 与 7.1.4，MgO 见 Wyckoff 1963（COD 9008671）',
  // [ion, charge, crystal radius / pm]; cn = real coordination number of the cation
  pairs: [
    { id: 'LiF', cation: ['Li', 1, 90], anion: ['F', -1, 119], cn: 6, structure: 'NaCl 型' },
    { id: 'LiCl', cation: ['Li', 1, 90], anion: ['Cl', -1, 167], cn: 6, structure: 'NaCl 型' },
    { id: 'LiBr', cation: ['Li', 1, 90], anion: ['Br', -1, 182], cn: 6, structure: 'NaCl 型' },
    { id: 'LiI', cation: ['Li', 1, 90], anion: ['I', -1, 206], cn: 6, structure: 'NaCl 型' },
    { id: 'NaF', cation: ['Na', 1, 116], anion: ['F', -1, 119], cn: 6, structure: 'NaCl 型' },
    { id: 'NaCl', cation: ['Na', 1, 116], anion: ['Cl', -1, 167], cn: 6, structure: 'NaCl 型' },
    { id: 'NaBr', cation: ['Na', 1, 116], anion: ['Br', -1, 182], cn: 6, structure: 'NaCl 型' },
    { id: 'NaI', cation: ['Na', 1, 116], anion: ['I', -1, 206], cn: 6, structure: 'NaCl 型' },
    { id: 'KF', cation: ['K', 1, 152], anion: ['F', -1, 119], cn: 6, structure: 'NaCl 型' },
    { id: 'KCl', cation: ['K', 1, 152], anion: ['Cl', -1, 167], cn: 6, structure: 'NaCl 型' },
    { id: 'KBr', cation: ['K', 1, 152], anion: ['Br', -1, 182], cn: 6, structure: 'NaCl 型' },
    { id: 'KI', cation: ['K', 1, 152], anion: ['I', -1, 206], cn: 6, structure: 'NaCl 型' },
    { id: 'RbF', cation: ['Rb', 1, 166], anion: ['F', -1, 119], cn: 6, structure: 'NaCl 型' },
    { id: 'RbCl', cation: ['Rb', 1, 166], anion: ['Cl', -1, 167], cn: 6, structure: 'NaCl 型' },
    { id: 'RbBr', cation: ['Rb', 1, 166], anion: ['Br', -1, 182], cn: 6, structure: 'NaCl 型' },
    { id: 'RbI', cation: ['Rb', 1, 166], anion: ['I', -1, 206], cn: 6, structure: 'NaCl 型' },
    { id: 'CsF', cation: ['Cs', 1, 181], anion: ['F', -1, 119], cn: 6, structure: 'NaCl 型' },
    { id: 'CsCl', cation: ['Cs', 1, 181], anion: ['Cl', -1, 167], cn: 8, structure: 'CsCl 型' },
    { id: 'CsBr', cation: ['Cs', 1, 181], anion: ['Br', -1, 182], cn: 8, structure: 'CsCl 型' },
    { id: 'CsI', cation: ['Cs', 1, 181], anion: ['I', -1, 206], cn: 8, structure: 'CsCl 型' },
    { id: 'MgO', cation: ['Mg', 2, 86], anion: ['O', -2, 126], cn: 6, structure: 'NaCl 型' },
    { id: 'ZnS', cation: ['Zn', 2, 88], anion: ['S', -2, 170], cn: 4, structure: '闪锌矿型或纤锌矿型' },
    { id: 'CaF₂', cation: ['Ca', 2, 114], anion: ['F', -1, 119], cn: 8, structure: '萤石型' },
    { id: 'TiO₂', cation: ['Ti', 4, 75], anion: ['O', -2, 126], cn: 6, structure: '金红石型' },
    { id: 'Li₂O', cation: ['Li', 1, 90], anion: ['O', -2, 126], cn: 4, structure: '反萤石型' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'radius-ratio',
  title: '半径比规则及其局限（The radius ratio rule and its limits）',
  viz: 'crystal-cell',
  data,
  defaults: { pair: 'NaCl', cn: '6', ratio: 0.5, old: false, clear: true },
  formulas: [
    {
      tex: String.raw`\begin{gathered}r_++r_-=d,\quad 2r_-=e\\ \left(\frac{r_+}{r_-}\right)_{\min}=\frac{2d}{e}-1\end{gathered}`,
      note: '临界条件：中心离子刚好接触外围离子，外围离子也刚好互相接触。d 是中心到顶点的距离，e 是多面体的棱长。前提是离子为硬球。',
    },
    {
      tex: String.raw`\begin{aligned}\text{四面体}&:\ \tfrac{\sqrt6}{2}-1=0.225\\ \text{八面体}&:\ \sqrt2-1=0.414\\ \text{立方体}&:\ \sqrt3-1=0.732\end{aligned}`,
      note: '由多面体的几何直接算出的下限，三角形是 0.155，立方八面体是 1。半径比超过下限时，外围离子被撑开，结构仍可以稳定；低于下限时，中心离子接触不到外围离子。',
    },
  ],
  conventions: [
    '半径比取小离子与大离子的半径之比。通常是 r₊/r₋；阳离子较大时用 r₋/r₊，把阴离子放在中心。',
    '默认用 Shannon 的六配位晶体半径（crystal radius）。“传统离子半径”按 Miessler 的说明换算：阳离子减 14 pm，阴离子加 14 pm；这是近似的一般关系。',
    '规则默认取“能稳定的最高配位数”，因为异号近邻越多，静电吸引越强。',
    'TiO₂ 与 Li₂O 比较的是阳离子的配位数。配位数不是 6 的离子也用六配位半径，这会带来误差。',
  ],
  steps: [
    { title: '规则从哪里来', text: '化合物选“自己调半径比”，摆成 6 配位，把半径比从 0.6 往下拖：低于 0.414 时，外围离子互相顶住，中心离子四周出现空隙。' },
    { title: '换几种配位数', text: '半径比停在 0.5，依次摆成 4、6、8 配位：8 配位时中心离子悬空，4 和 6 都能接触，规则选配位数较高的 6。' },
    { title: '预测成功的例子', text: '选 NaCl：半径比 0.695，落在 0.414 到 0.732 之间，预测 6 配位，与实际相符。CsCl、CaF₂ 也预测正确。' },
    { title: '预测失败的例子', text: '选 KCl 或 RbCl：半径比超过 0.732，规则预测 8 配位，实际却是 NaCl 型的 6 配位。ZnS 预测 6，实际是 4。' },
    { title: '换一套半径', text: '勾选“用传统离子半径”：不少点越过了分界线，预测正确的个数也变了。同一个规则，结论却取决于用哪套半径，说明它并不可靠。' },
    { title: '为什么会失败', text: '离子不是硬球，半径随配位数和对方离子变化；ZnS 等有明显的共价成分，偏爱四面体方向。NaCl 型与 CsCl 型的晶格能又很接近，几何上的小差别不足以决定结构。' },
    { title: '存在争议：规则还有没有用', text: '存在争议。一种看法是，它能粗略说明大离子配位数高、小离子配位数低，适合入门；另一种看法是，它失败太多，不应当用来预测。Miessler 引用的一项研究中，约三分之二的预测正确。' },
  ],
  crossLinks: ['inorganic/solids/lattice-energy'],
  prerequisites: ['inorganic/solids/ionic-structures', 'inorganic/solids/close-packing'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.1.4 Radius Ratio；第 2 章，2.3.3（表 2.9、2.12）',
    'L. C. Nathan, J. Chem. Educ. 1985, 62, 215, doi:10.1021/ed062p215（预测的可靠程度，转引自 Miessler）',
    'R. D. Shannon, Acta Crystallogr. A 1976, 32, 751, doi:10.1107/S0567739476001551（半径的原始出处，转引自 Miessler）',
  ],
};

export default item;

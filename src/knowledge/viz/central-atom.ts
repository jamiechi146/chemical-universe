// Two modes of the visualization type "molecule-3d" for molecules round a central atom:
//   vsepr    choose bonding pairs and lone pairs; positions from the model (src/knowledge/vsepr.ts) or bond angles
//            measured for a real molecule; angles are read off the drawn coordinates
//   dipoles  bond dipole vectors from electronegativity differences and their vector sum (src/knowledge/dipole.ts);
//            whether symmetry allows a moment is decided by the point group found from the coordinates
import { esc } from '../../dom.ts';
import { t } from '../../i18n/index.ts';
import { dict } from '../../i18n/local.ts';
import { bondVectors, length, loneDirections, total, type DipoleData } from '../dipole.ts';
import { shapeById } from '../shape-molecules.ts';
import { allowsDipole, analyse, groupText, type Vec } from '../symmetry.ts';
import { formalCharge, groupAngles, idealShape, measuredShape, placements, shapesOf, type VseprData } from '../vsepr.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { clearView, Stage, toData } from './ball-stick.ts';

const LONE = 0x8a80d8;
const BLUE = 0x155e7a;
const RED = 0xc8372d;
const mul = (v: Vec, s: number): Vec => [v[0] * s, v[1] * s, v[2] * s];
const plus = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const T = dict({
  zh: {
    x: '成键方向数', e: '孤对电子数', ex: '实例', site: '孤对的位置', geo: '键角', lone: '显示孤对电子', best: '排斥最小', other: '另一种（{n}）', ideal: '理想值（各方向等同）', real: '实测值',
    s20: '直线形', s30: '平面三角形', s21: ' V 形', s40: '四面体', s31: '三角锥形', s22: ' V 形', s50: '三角双锥', s41: '跷跷板形', s32: ' T 形', s23: '直线形', s60: '八面体', s51: '四方锥', s42: '平面四边形',
    d2: '直线形', d3: '平面三角形', d4: '四面体', d5: '三角双锥', d6: '八面体',
    sum: '{name}：{x} 个成键方向，{e} 对孤对电子，共 {sn} 个电子域。电子域按{d}排列；只看原子，分子是{s}。', sumE0: '{name}：{x} 个成键方向，没有孤对电子。{s}。',
    alt: '现在把孤对放在另一种位置：90° 的孤对–孤对接触 {ll} 个，孤对–键 {lb} 个；排斥最小的放法是 {bl} 个和 {bb} 个。所以真实分子不取这种形状。',
    bestWhy: '孤对放在这里，90° 的孤对–孤对接触有 {ll} 个，孤对–键接触有 {lb} 个，是各种放法中最少的。',
    angReal: '实测键角 {a}；理想值 {b}。', angIdeal: '理想键角 {a}。', smaller: '孤对更占空间，把键角压小了。', same: '对称性固定了键角，实测与理想相同。',
    count: '孤对数 = (价电子数 − 电荷 − 外围原子需要的电子数) / 2', fc: '中心原子的形式电荷', ang: '键角', times: '个数', idealC: '理想', realC: '实测', src: '角度出处', symFixed: '由对称性决定',
    legLone: '孤对电子（示意）', legCpk: '原子颜色按 CPK 惯例', legLen: '键长统一画，不按比例', aria: '{name} 的三维模型，{s}，键角 {a}',
    mol: '分子', bonds: '键的偶极', total: '矢量和', chain: '首尾相接', lp: '孤对的贡献（示意）',
    zero: '{name}（点群 {g}）：各键偶极的矢量和为零，是非极性分子。', zeroWhy: '键本身有极性，但对称性让它们互相抵消。',
    polar: '{name}（点群 {g}）：矢量和不为零，是极性分子。', noBond: '两种原子的电负性相同，键没有极性。', mu: '实测偶极矩 {m} D。', muNone: '没有查到带出处的实测偶极矩。',
    lpUp: '孤对的贡献与键的矢量和同向，总和变大。', lpDown: '孤对的贡献与键的矢量和反向，互相抵消。', lpWin: '孤对的贡献已经超过各键之和，总方向反了过来。', lpOff: '现在没有计入孤对。拖动滑块看它的影响。',
    bond: '键', diff: '电负性差', cnt: '数目', sumV: '矢量和的长度（电负性差单位，示意）', legBond: '键的偶极：指向负端', legSum: '矢量和', legLp: '孤对的贡献', ariaD: '{name} 的键偶极，矢量和长度 {m}',
  },
  en: {
    x: 'Bonded directions', e: 'Lone pairs', ex: 'Example', site: 'Lone-pair positions', geo: 'Bond angles', lone: 'Show lone pairs', best: 'least repulsion', other: 'alternative ({n})', ideal: 'ideal (all domains equal)', real: 'measured',
    s20: 'linear', s30: 'trigonal planar', s21: 'bent', s40: 'tetrahedral', s31: 'trigonal pyramidal', s22: 'bent', s50: 'trigonal bipyramidal', s41: 'seesaw', s32: 'T-shaped', s23: 'linear', s60: 'octahedral', s51: 'square pyramidal', s42: 'square planar',
    d2: 'linear', d3: 'trigonal planar', d4: 'tetrahedral', d5: 'trigonal bipyramidal', d6: 'octahedral',
    sum: '{name}: {x} bonded directions and {e} lone pair(s), {sn} electron domains in all. Domain arrangement: {d}. Shape of the atoms alone: {s}.', sumE0: '{name}: {x} bonded directions, no lone pair. Shape: {s}.',
    alt: 'The lone pairs are now in other positions: {ll} lone pair–lone pair and {lb} lone pair–bond contacts at 90°, against {bl} and {bb} in the best arrangement. The real molecule does not take this shape.',
    bestWhy: 'Here there are {ll} lone pair–lone pair and {lb} lone pair–bond contacts at 90°, the fewest of all placements.',
    angReal: 'Measured bond angles {a}; ideal {b}.', angIdeal: 'Ideal bond angles {a}.', smaller: 'Lone pairs take more room and close the bond angles.', same: 'Symmetry fixes the angles: measured and ideal agree.',
    count: 'lone pairs = (valence electrons − charge − electrons needed by the outer atoms) / 2', fc: 'formal charge of the central atom', ang: 'Angle', times: 'Count', idealC: 'ideal', realC: 'measured', src: 'source of the angles', symFixed: 'fixed by symmetry',
    legLone: 'lone pair (sketch)', legCpk: 'CPK atom colours', legLen: 'all bonds drawn equally long', aria: '3D model of {name}, {s}, bond angles {a}',
    mol: 'Molecule', bonds: 'Bond dipoles', total: 'Vector sum', chain: 'Head to tail', lp: 'Lone-pair part (illustrative)',
    zero: '{name} (point group {g}): the bond dipoles add up to zero; the molecule is nonpolar.', zeroWhy: 'The bonds are polar, but symmetry makes them cancel.',
    polar: '{name} (point group {g}): the vector sum is not zero; the molecule is polar.', noBond: 'Both atoms are equally electronegative; the bond is not polar.', mu: 'Measured dipole moment {m} D.', muNone: 'No measured value with a source was found.',
    lpUp: 'The lone-pair part points the same way as the bond sum and adds to it.', lpDown: 'The lone-pair part points against the bond sum and cancels some of it.', lpWin: 'The lone-pair part now exceeds the bond sum, so the total has turned round.', lpOff: 'Lone pairs are not counted yet. Move the slider to see their effect.',
    bond: 'Bond', diff: 'Electronegativity difference', cnt: 'Count', sumV: 'length of the vector sum (electronegativity units, illustrative)', legBond: 'bond dipole: points to the negative end', legSum: 'vector sum', legLp: 'lone-pair part', ariaD: 'Bond dipoles of {name}, length of the vector sum {m}',
  },
  ja: {
    x: '結合方向の数', e: '孤立電子対の数', ex: '例', site: '孤立電子対の位置', geo: '結合角', lone: '孤立電子対を表示', best: '反発が最小', other: '別の配置（{n}）', ideal: '理想値（すべて等価）', real: '実測値',
    s20: '直線形', s30: '平面三角形', s21: '折れ線形', s40: '四面体形', s31: '三角錐形', s22: '折れ線形', s50: '三方両錐形', s41: 'シーソー形', s32: 'T 字形', s23: '直線形', s60: '八面体形', s51: '四角錐形', s42: '平面四角形',
    d2: '直線形', d3: '平面三角形', d4: '四面体形', d5: '三方両錐形', d6: '八面体形',
    sum: '{name}：結合方向 {x}、孤立電子対 {e}、電子ドメインは合計 {sn}。ドメインの配置は{d}、原子だけを見た形は{s}。', sumE0: '{name}：結合方向 {x}、孤立電子対なし。{s}。',
    alt: '孤立電子対を別の位置に置いています。90° の接触は孤立電子対どうし {ll}、孤立電子対と結合 {lb}。最良の配置では {bl} と {bb} です。実際の分子はこの形をとりません。',
    bestWhy: 'この配置では 90° の接触は孤立電子対どうし {ll}、孤立電子対と結合 {lb} で、最も少なくなります。',
    angReal: '実測の結合角 {a}、理想値 {b}。', angIdeal: '理想の結合角 {a}。', smaller: '孤立電子対は広い空間を占め、結合角を狭めます。', same: '対称性で角度が決まるため、実測と理想は一致します。',
    count: '孤立電子対の数 =（価電子数 − 電荷 − 外側の原子が必要とする電子数）/ 2', fc: '中心原子の形式電荷', ang: '結合角', times: '個数', idealC: '理想', realC: '実測', src: '角度の出典', symFixed: '対称性で決まる',
    legLone: '孤立電子対（模式図）', legCpk: '原子の色は CPK', legLen: '結合の長さは一律', aria: '{name} の 3D モデル、{s}、結合角 {a}',
    mol: '分子', bonds: '結合の双極子', total: 'ベクトル和', chain: '矢印をつなぐ', lp: '孤立電子対の寄与（目安）',
    zero: '{name}（点群 {g}）：結合双極子のベクトル和はゼロで、無極性分子です。', zeroWhy: '結合には極性がありますが、対称性により打ち消し合います。',
    polar: '{name}（点群 {g}）：ベクトル和はゼロでなく、極性分子です。', noBond: '電気陰性度が等しく、結合に極性はありません。', mu: '双極子モーメントの実測値 {m} D。', muNone: '出典のある実測値は見つかっていません。',
    lpUp: '孤立電子対の寄与は結合の和と同じ向きで、合計が大きくなります。', lpDown: '孤立電子対の寄与は結合の和と逆向きで、一部を打ち消します。', lpWin: '孤立電子対の寄与が結合の和を上回り、合計の向きが逆になりました。', lpOff: '孤立電子対はまだ含まれていません。スライダーで影響を見てください。',
    bond: '結合', diff: '電気陰性度の差', cnt: '数', sumV: 'ベクトル和の長さ（電気陰性度の単位、目安）', legBond: '結合双極子：負の端を向く', legSum: 'ベクトル和', legLp: '孤立電子対の寄与', ariaD: '{name} の結合双極子、ベクトル和の長さ {m}',
  },
  fi: {
    x: 'Sidossuuntia', e: 'Vapaita elektronipareja', ex: 'Esimerkki', site: 'Vapaiden parien paikat', geo: 'Sidoskulmat', lone: 'Näytä vapaat elektroniparit', best: 'pienin hylkiminen', other: 'toinen vaihtoehto ({n})', ideal: 'ihanteelliset (samanarvoiset)', real: 'mitatut',
    s20: 'lineaarinen', s30: 'tasokolmio', s21: 'taipunut', s40: 'tetraedri', s31: 'kolmiopyramidi', s22: 'taipunut', s50: 'trigonaalinen bipyramidi', s41: 'keinulauta', s32: 'T-muoto', s23: 'lineaarinen', s60: 'oktaedri', s51: 'neliöpyramidi', s42: 'tasoneliö',
    d2: 'lineaarinen', d3: 'tasokolmio', d4: 'tetraedri', d5: 'trigonaalinen bipyramidi', d6: 'oktaedri',
    sum: '{name}: {x} sidossuuntaa ja {e} vapaata elektroniparia, yhteensä {sn} elektronialuetta. Alueiden järjestys: {d}. Pelkkien atomien muoto: {s}.', sumE0: '{name}: {x} sidossuuntaa, ei vapaita elektronipareja. Muoto: {s}.',
    alt: 'Vapaat parit ovat nyt muissa paikoissa: 90° kontakteja vapaiden parien välillä {ll} ja vapaan parin ja sidoksen välillä {lb}; parhaassa järjestyksessä {bl} ja {bb}. Todellinen molekyyli ei ole tämän muotoinen.',
    bestWhy: 'Tässä 90° kontakteja on vapaiden parien välillä {ll} ja vapaan parin ja sidoksen välillä {lb}, vähiten kaikista vaihtoehdoista.',
    angReal: 'Mitatut sidoskulmat {a}; ihanteelliset {b}.', angIdeal: 'Ihanteelliset sidoskulmat {a}.', smaller: 'Vapaat parit vievät enemmän tilaa ja pienentävät sidoskulmia.', same: 'Symmetria määrää kulmat: mitatut ja ihanteelliset ovat samat.',
    count: 'vapaat parit = (valenssielektronit − varaus − ulkoatomien tarvitsemat elektronit) / 2', fc: 'keskusatomin muodollinen varaus', ang: 'Kulma', times: 'Määrä', idealC: 'ihanne', realC: 'mitattu', src: 'kulmien lähde', symFixed: 'symmetrian määräämä',
    legLone: 'vapaa elektronipari (luonnos)', legCpk: 'atomien CPK-värit', legLen: 'sidokset piirretty yhtä pitkiksi', aria: '{name}, 3D-malli, {s}, sidoskulmat {a}',
    mol: 'Molekyyli', bonds: 'Sidosdipolit', total: 'Vektorisumma', chain: 'Peräkkäin', lp: 'Vapaan parin osuus (viitteellinen)',
    zero: '{name} (pisteryhmä {g}): sidosdipolien summa on nolla; molekyyli on pooliton.', zeroWhy: 'Sidokset ovat poolisia, mutta symmetrian vuoksi ne kumoutuvat.',
    polar: '{name} (pisteryhmä {g}): vektorisumma ei ole nolla; molekyyli on poolinen.', noBond: 'Atomit ovat yhtä elektronegatiivisia; sidos ei ole poolinen.', mu: 'Mitattu dipolimomentti {m} D.', muNone: 'Lähteellistä mittausarvoa ei löytynyt.',
    lpUp: 'Vapaan parin osuus on samansuuntainen kuin sidosten summa ja kasvattaa sitä.', lpDown: 'Vapaan parin osuus on vastakkainen ja kumoaa osan sidosten summasta.', lpWin: 'Vapaan parin osuus ylittää sidosten summan, joten kokonaissuunta on kääntynyt.', lpOff: 'Vapaita pareja ei ole vielä laskettu mukaan. Siirrä liukusäädintä.',
    bond: 'Sidos', diff: 'Elektronegatiivisuusero', cnt: 'Määrä', sumV: 'vektorisumman pituus (elektronegatiivisuusyksiköissä, viitteellinen)', legBond: 'sidosdipoli: osoittaa negatiiviseen päähän', legSum: 'vektorisumma', legLp: 'vapaan parin osuus', ariaD: '{name}: sidosdipolit, vektorisumman pituus {m}',
  },
});
type K = Parameters<typeof T>[0];
const deg = (a: number) => `${a.toFixed(1)}°`;
const swatch = (color: number, text: string) => `<div><span class="sw" style="background:#${color.toString(16).padStart(6, '0')}"></span>${esc(text)}</div>`;
const num = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d);

/* ---------- VSEPR ---------- */
export function mountVsepr(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as VseprData;
  const shapes = shapesOf(data);
  const xs = shapes.map((s) => s[0]);
  const st = new Stage(host);
  const L = 1.75;
  let viewKey = '';
  let v = { x: 3, e: 1, ex: '', site: '0', geo: 'real', lone: true };
  const maxE = (x: number) => Math.max(...shapes.filter((s) => s[0] === x).map((s) => s[1]));
  const examples = (x: number, e: number) => data.examples.filter((m) => m.x === x && m.e === e);

  const constrain = (p: ParamValues): ParamValues => {
    const x = Math.round(num(p.x, Math.min(...xs), Math.max(...xs), 3));
    const e = Math.round(num(p.e, 0, maxE(x), 0));
    const list = examples(x, e);
    const site = Number(p.site) < placements(x + e, e).length ? String(p.site) : '0';
    return { x, e, ex: list.some((m) => m.id === p.ex) ? (p.ex as string) : list[0].id, site, geo: p.geo === 'ideal' ? 'ideal' : 'real', lone: p.lone !== false };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    const pl = placements(c.x + c.e, c.e);
    return [
      { id: 'x', label: T('x'), type: 'int', min: Math.min(...xs), max: Math.max(...xs), step: 1 },
      { id: 'e', label: T('e'), type: 'int', min: 0, max: maxE(c.x), step: 1 },
      { id: 'ex', label: T('ex'), type: 'select', options: examples(c.x, c.e).map((m) => ({ value: m.id, label: m.name })) },
      ...(pl.length > 1 ? [{ id: 'site', label: T('site'), type: 'select' as const, options: pl.map((_, i) => ({ value: String(i), label: i ? T('other', { n: i }) : T('best') })) }] : []),
      // measured angles belong to the observed placement only
      ...(c.site === '0' ? [{ id: 'geo', label: T('geo'), type: 'select' as const, options: ['real', 'ideal'].map((g) => ({ value: g, label: T(g as K) })) }] : []),
      { id: 'lone', label: T('lone'), type: 'toggle' },
    ];
  };
  const ex = () => data.examples.find((m) => m.id === v.ex)!;
  const now = () => {
    const pls = placements(v.x + v.e, v.e);
    const i = Number(v.site);
    const ideal = idealShape(v.x + v.e, pls[i]);
    // measured angles belong to the observed shape only
    const real = i === 0 ? measuredShape(v.x, v.e, pls[0], ex().angles) : null;
    return { pls, i, ideal, real, shown: v.geo === 'real' && real ? real : ideal };
  };
  const list = (b: Vec[]) => groupAngles(b).map((a) => deg(a.value)).join(t('listSep'));

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const m = ex();
    const { shown: s0, ideal, real } = now();
    // bent molecules are turned so that the lone pairs point up and the bond angle is seen nearly face on
    const bent = v.x === 2 && v.e > 0 && v.e < 3;
    const [b1, b2] = ideal.bonds;
    const unit = (w: Vec) => mul(w, 1 / length(w));
    const ez = bent ? unit(mul(plus(b1, b2), -1)) : ([0, 0, 1] as Vec);
    const ex1 = bent ? unit(plus(b1, mul(b2, -1))) : ([1, 0, 0] as Vec);
    const ey: Vec = [ez[1] * ex1[2] - ez[2] * ex1[1], ez[2] * ex1[0] - ez[0] * ex1[2], ez[0] * ex1[1] - ez[1] * ex1[0]];
    const turn = (w: Vec): Vec => [ex1, ey, ez].map((a) => a[0] * w[0] + a[1] * w[1] + a[2] * w[2]) as Vec;
    const shown = { bonds: s0.bonds.map(turn), lone: s0.lone.map(turn) };
    st.clear();
    st.atom(m.centre, [0, 0, 0], 1, 1);
    for (const b of shown.bonds) {
      const q = mul(b, L);
      st.atom(m.outer, q);
      st.bond([0, 0, 0], q, m.order);
    }
    if (v.lone) for (const u of shown.lone) st.lobe(u, 1.25, LONE);
    // the view depends on the shape only, so that switching measured / ideal does not turn the picture
    const dir: Vec = bent ? [0.42, 0.2, 0.88] : clearView([[0, 0, 0], ...ideal.bonds, ...ideal.lone]);
    const eye = toData(dir);
    const all = groupAngles(shown.bonds);
    // nearly straight angles are left to the table when there are others; of equal angles the most open one is marked
    all.filter((a) => a.value < 165 || all.length === 1).forEach((a, i) => {
      const flat = ([p, q]: [number, number]) => {
        const m = plus(shown.bonds[p], shown.bonds[q]);
        const h = m[0] * eye[0] + m[1] * eye[1] + m[2] * eye[2];
        return Math.hypot(...m) - Math.abs(h) + 0.3 * h;
      };
      const [p, q] = [...a.pairs].sort((x, y) => flat(y) - flat(x))[0];
      const at = st.arc(shown.bonds[p], shown.bonds[q], 0.78 + 0.14 * i, RED);
      st.label(deg(a.value), at, { color: '#b02a22', size: 0.26 });
    });
    const key = `${v.x},${v.e},${v.site}`;
    if (key !== viewKey) st.view(L + 0.55, dir);
    viewKey = key;
    const gi = groupAngles(ideal.bonds);
    const gr = real ? groupAngles(real.bonds) : null;
    const cells = (g: typeof gi) => g.map((a) => `${a.count} × ${deg(a.value)}`).join('<br>');
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('ang'))}</th><th>${esc(T('times'))} × ${esc(T('ang'))}</th></tr></thead><tbody>
      <tr${s0 === ideal ? ' class="cur"' : ''}><td>${esc(T('idealC'))}</td><td>${cells(gi)}</td></tr>
      ${gr ? `<tr${s0 === real ? ' class="cur"' : ''}><td>${esc(T('realC'))}</td><td>${cells(gr)}</td></tr>` : ''}</tbody></table>
      <p class="kfig">${esc(T('count'))} = (${m.valence} − ${m.charge < 0 ? `(${m.charge})`.replace('-', '−') : m.charge} − ${m.x} × ${m.need}) / 2 = ${m.e}</p>
      <p class="kfig">${esc(T('fc'))}: ${formalCharge(m) > 0 ? '+' : ''}${formalCharge(m)}</p>
      <p class="kfig">${esc(T('src'))}: ${esc(m.source || T('symFixed'))}</p>`;
    st.cv.setAttribute('aria-label', T('aria', { name: m.name, s: T(`s${v.x}${v.e}` as K), a: list(shown.bonds) }));
    st.invalidate();
  };

  return {
    params, constrain, set,
    conclusion() {
      const { pls, i, ideal, real, shown } = now();
      const vars = { name: ex().name, x: v.x, e: v.e, sn: v.x + v.e, d: T(`d${v.x + v.e}` as K), s: T(`s${v.x}${v.e}` as K) };
      if (i) return `${T('alt', { ll: pls[i].lplp90, lb: pls[i].lpbp90, bl: pls[0].lplp90, bb: pls[0].lpbp90 })} ${T('angIdeal', { a: list(ideal.bonds) })}`;
      const out = [T(v.e ? 'sum' : 'sumE0', vars)];
      if (pls.length > 1) out.push(T('bestWhy', { ll: pls[0].lplp90, lb: pls[0].lpbp90 }));
      if (shown === real) out.push(T('angReal', { a: list(real.bonds), b: list(ideal.bonds) }), T(ex().angles.length && v.e ? 'smaller' : 'same'));
      else out.push(T('angIdeal', { a: list(ideal.bonds) }));
      return out.join(' ');
    },
    legend: () => swatch(LONE, T('legLone')) + `<div>${esc(T('legCpk'))}</div><div>${esc(T('legLen'))}</div>`,
    canvas: () => (st.render(), st.cv),
    debug: () => {
      const { pls, i, shown } = now();
      return { mode: 'vsepr', example: v.ex, x: v.x, e: v.e, site: i, placements: pls.length, angles: groupAngles(shown.bonds).map((a) => [a.count, Number(a.value.toFixed(2))]), lplp90: pls[i].lplp90, lpbp90: pls[i].lpbp90 };
    },
    destroy() {
      st.destroy();
      side.innerHTML = '';
    },
  };
}

/* ---------- bond dipoles ---------- */
export function mountDipoles(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as DipoleData;
  const st = new Stage(host);
  /** scene length of one unit of electronegativity difference */
  const S = 0.75;
  let viewKey = '';
  let v = { mol: data.molecules[0].id, bonds: true, total: true, chain: false, lp: 0 };
  const entry = () => data.molecules.find((m) => m.id === v.mol)!;
  const mol = () => shapeById(v.mol)!;
  const groups = new Map(data.molecules.map((m) => [m.id, analyse(shapeById(m.id)!.atoms)]));

  const constrain = (p: ParamValues): ParamValues => ({
    mol: data.molecules.some((m) => m.id === p.mol) ? (p.mol as string) : data.molecules[0].id,
    bonds: p.bonds !== false,
    total: p.total !== false,
    chain: p.chain === true,
    lp: num(p.lp, 0, 2, 0),
  });
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    return [
      { id: 'mol', label: T('mol'), type: 'select', options: data.molecules.map((m) => ({ value: m.id, label: shapeById(m.id)!.name })) },
      { id: 'bonds', label: T('bonds'), type: 'toggle' },
      { id: 'total', label: T('total'), type: 'toggle' },
      { id: 'chain', label: T('chain'), type: 'toggle' },
      ...(data.molecules.find((m) => m.id === c.mol)!.lone ? [{ id: 'lp', label: T('lp'), type: 'range' as const, min: 0, max: 2, step: 0.1 }] : []),
    ];
  };
  const vectors = () => {
    const bonds = bondVectors(mol());
    const lone = loneDirections(mol(), entry().lone ?? 0).map((u) => mul(u, v.lp));
    const sb = total(bonds.map((b) => b.v));
    const sl = total(lone);
    return { bonds, lone, sb, sl, sum: plus(sb, sl) };
  };
  const isZero = (x: Vec) => length(x) < 1e-6;

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const m = mol();
    const { bonds, lone, sum } = vectors();
    const c = groups.get(v.mol)!.centre;
    const pos = m.atoms.map((a) => [a.x - c[0], a.y - c[1], a.z - c[2]] as Vec);
    st.clear();
    let dir = clearView(pos);
    const eye = toData(dir);
    if (!v.chain) {
      m.atoms.forEach((a, i) => {
        st.atom(a.el, pos[i], 0.55);
        st.label(a.el, pos[i], { size: 0.3, background: false });
      });
      for (const [a, b, order] of m.bonds) st.bond(pos[a], pos[b], order, 0.45);
    }
    const list = [
      ...bonds.map((b) => ({ v: b.v, at: pos[b.from], to: pos[b.to], color: BLUE, text: `${m.atoms[b.from].el} → ${m.atoms[b.to].el}` })),
      ...(v.lp ? lone.map((u) => ({ v: u, at: pos[0], to: null, color: 0x6a5fc0, text: '' })) : []),
    ];
    let ext = v.chain ? 0.6 : Math.max(...pos.map((q) => Math.hypot(...q)));
    if (v.chain) {
      // only the vectors, head to tail and enlarged: the gap that is left is the vector sum
      const k = 1.5 / Math.max(...list.map((x) => length(x.v)));
      const joints: Vec[] = [[0, 0, 0]];
      for (const x of list) joints.push(plus(joints.at(-1)!, mul(x.v, k)));
      const mid = mul(total(joints), -1 / joints.length);
      dir = clearView(joints.filter((q, i) => joints.findIndex((r) => length(plus(q, mul(r, -1))) < 1e-6) === i));
      const e = toData(dir);
      // vectors on one line are drawn side by side
      const u = list[0].v;
      const w: Vec = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
      const line = list.every((x) => Math.abs(x.v[0] * u[0] + x.v[1] * u[1] + x.v[2] * u[2]) > 0.999 * length(x.v) * length(u));
      const shift = (i: number): Vec => plus(mid, line ? mul(w, (0.6 * i) / length(w)) : [0, 0, 0]);
      list.forEach((x, i) => {
        const [q, s] = [plus(joints[i], shift(i)), mul(x.v, k)];
        if (v.bonds) {
          st.arrow(q, s, x.color, 0.06);
          if (x.text) st.label(x.text, plus(q, mul(s, 0.45)), { size: 0.22, color: '#155e7a' });
        }
        ext = Math.max(ext, length(q), length(plus(q, s)));
      });
      if (v.total) {
        const q = shift(-1);
        if (!isZero(sum)) st.arrow(q, mul(sum, k), RED, 0.075);
        else st.label('0', q, { color: '#b02a22', size: 0.5 });
        ext = Math.max(ext, length(q), length(plus(q, mul(sum, k))));
      }
    } else {
      if (v.bonds)
        for (const x of list) {
          // bond vectors are drawn on the bond, centred on its middle; lone-pair parts start at the central atom
          const a = mul(x.v, S);
          const from = x.to ? plus(mul(plus(x.at, x.to), 0.5), mul(a, -0.5)) : x.at;
          st.arrow(from, a, x.color, 0.075);
          ext = Math.max(ext, Math.hypot(...plus(from, a)));
        }
      if (v.total) {
        // beside the molecule, on the right (or below) as seen from the home direction
        const a = mul(sum, S);
        const w: Vec = [eye[1] * a[2] - eye[2] * a[1], eye[2] * a[0] - eye[0] * a[2], eye[0] * a[1] - eye[1] * a[0]];
        const l = length(w);
        if (l > 1e-6) {
          const right = -eye[1] * w[0] + eye[0] * w[1];
          const u = mul(w, (Math.abs(right) > 0.2 * l ? Math.sign(right) : -Math.sign(w[2]) || 1) / l);
          const far = Math.max(...pos.map((q) => q[0] * u[0] + q[1] * u[1] + q[2] * u[2])) + 0.75;
          const from = plus(mul(u, far), mul(a, -0.5));
          st.arrow(from, a, RED, 0.095);
          ext = Math.max(ext, Math.hypot(...from), Math.hypot(...plus(from, a)));
        }
      }
    }
    if (isZero(sum) && v.total && !v.chain) {
      const h = Math.hypot(eye[0], eye[1]) || 1;
      const at: Vec = [(-eye[1] / h) * (ext + 0.5), (eye[0] / h) * (ext + 0.5), 0];
      st.label('0', at, { color: '#b02a22', size: 0.5 });
      ext += 0.35;
    }
    // turned views are kept while a slider moves; a new molecule or a larger picture starts at the home view
    const vk = `${v.mol}|${v.chain}|${ext.toFixed(1)}`;
    if (vk !== viewKey) st.view(ext + 0.55, dir);
    viewKey = vk;
    const kinds = new Map<string, { d: number; n: number }>();
    for (const b of bonds) {
      const k = `${m.atoms[b.from].el} → ${m.atoms[b.to].el}`;
      kinds.set(k, { d: b.size, n: (kinds.get(k)?.n ?? 0) + 1 });
    }
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('bond'))}</th><th>${esc(T('diff'))}</th><th>${esc(T('cnt'))}</th></tr></thead><tbody>${[...kinds].map(([k, x]) => `<tr><td>${esc(k)}</td><td>${x.d.toFixed(3)}</td><td>${x.n}</td></tr>`).join('')}</tbody></table>
      <p class="kfig">${esc(T('sumV'))}: ${length(sum).toFixed(2)}</p>${entry().source ? `<p class="kfig">${esc(entry().source!)}</p>` : ''}`;
    st.cv.setAttribute('aria-label', T('ariaD', { name: m.name, m: length(sum).toFixed(2) }));
    st.invalidate();
  };

  return {
    params, constrain, set,
    conclusion() {
      const { sb, sl } = vectors();
      const g = groups.get(v.mol)!;
      const e = entry();
      const vars = { name: mol().name, g: groupText(g.name) };
      const out: string[] = [];
      if (!allowsDipole(g)) out.push(T('zero', vars), T('zeroWhy'));
      else {
        out.push(T('polar', vars), e.mu === undefined ? T('muNone') : T('mu', { m: e.mu.toFixed(2) }));
        if (e.lone) {
          const d = sb[0] * sl[0] + sb[1] * sl[1] + sb[2] * sl[2];
          out.push(T(!v.lp ? 'lpOff' : d > 0 ? 'lpUp' : length(sl) > length(sb) ? 'lpWin' : 'lpDown'));
        }
      }
      if (e.note) out.push(e.note);
      return out.join(' ');
    },
    legend: () => swatch(BLUE, T('legBond')) + swatch(RED, T('legSum')) + swatch(0x6a5fc0, T('legLp')),
    canvas: () => (st.render(), st.cv),
    debug: () => {
      const { sum, bonds } = vectors();
      return { mode: 'dipoles', mol: v.mol, group: groups.get(v.mol)!.name, bonds: bonds.length, sum: Number(length(sum).toFixed(4)), sumZ: Number(sum[2].toFixed(4)), polar: allowsDipole(groups.get(v.mol)!) };
    },
    destroy() {
      st.destroy();
      side.innerHTML = '';
    },
  };
}

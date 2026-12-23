// Sources of the inorganic reactions. A reference is "checked" only after the section was read in the book itself.
import type { BookRef, PaperRef, ReactionSources } from '../sources/types.ts';

const M = (chapter: number, section: string): BookRef => ({ book: 'miessler-5e', chapter, section, status: 'checked' });
const B = (chapter: number, section: string): BookRef => ({ book: 'brown-12e', chapter, section, status: 'checked' });
const L = (chapter: number, section: string): BookRef => ({ book: 'lehninger-8e', chapter, section, status: 'checked' });
const C = (chapter: number, section: string): BookRef => ({ book: 'clayden-2e', chapter, section, status: 'checked' });
const A = (chapter: number, section: string): BookRef => ({ book: 'albright-2e', chapter, section, status: 'checked' });
const K = (chapter: number, section: string): BookRef => ({ book: 'crabtree-7e', chapter, section, status: 'checked' });
const V = (chapter: number, section: string): BookRef => ({ book: 'levine-6e', chapter, section, status: 'checked' });
/** papers: the DOI record (authors, journal, volume, pages) was read; the full text was not */
const paper = (doi: string, authors: string, journal: string, year: number, volume: string, pages: string): PaperRef => ({ doi, authors, journal, year, volume, pages, status: 'checked' });

export const SOURCES: ReactionSources = {
  // acid–base and adduct formation
  'acid-base/proton-transfer': [B(16, '16.2 Brønsted–Lowry Acids and Bases'), M(6, '6.3 Brønsted–Lowry Concept')],
  'acid-base/grotthuss': [L(2, 'Pure Water Is Slightly Ionized (proton hopping)')],
  'acid-base/lewis-adduct': [M(6, '6.4 Lewis Acid–Base Concept and Frontier Orbitals')],
  'acid-base/aqua-hydrolysis': [M(6, '6.3.9 Brønsted–Lowry Acidity of Aqueous Cations')],
  'acid-base/aluminium-amphoterism': [B(17, '17.5 Factors That Affect Solubility (Amphoterism)')],
  'acid-base/co2-hydration': [B(22, '22.9 Carbon'), L(5, 'Hemoglobin Also Transports H⁺ and CO₂')],
  'acid-base/superacid': [M(6, '6.3.2 Brønsted–Lowry Superacids')],
  'acid-base/flp-hydrogen': [M(6, '6.4.8 Frustrated Lewis Pairs')],
  // substitution and hydrolysis at main-group centres
  'main-group-substitution/boron-hydrolysis': [B(6, 'Sample Integrative Exercise: Putting Concepts Together (BCl₃ + H₂O)'), M(8, '8.5.2 Other Chemistry of the Group 13 Elements')],
  'main-group-substitution/diborane-cleavage': [
    M(8, '8.5.1 The Elements (Bonding in Diborane)'),
    paper('10.1021/ja203648w', 'X. Chen, X. Bao, J.-C. Zhao, S. G. Shore', 'J. Am. Chem. Soc.', 2011, '133', '14172–14175'),
  ],
  'main-group-substitution/silicon-hydrolysis': [
    C(27, 'Silicon and carbon compared'),
    paper('10.1021/jp034618h', 'S. K. Ignatov, P. G. Sennikov, A. G. Razuvaev, L. A. Chuprov, O. Schrems, B. S. Ault', 'J. Phys. Chem. A', 2003, '107', '8705–8713'),
  ],
  'main-group-substitution/pcl3-hydrolysis': [B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi')],
  'main-group-substitution/ncl3-hydrolysis': [paper('10.1021/ic00268a005', 'K. Kumar, R. W. Shinness, D. W. Margerum', 'Inorg. Chem.', 1987, '26', '3430–3434')],
  'main-group-substitution/pcl5-hydrolysis': [B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi')],
  'main-group-substitution/so3-hydration': [M(8, '8.8.1 The Elements'), paper('10.1073/pnas.97.16.8874', 'T. Loerting, K. R. Liedl', 'Proc. Natl. Acad. Sci. U.S.A.', 2000, '97', '8874–8878')],
  'main-group-substitution/sulfur-sulfite': [B(22, '22.6 The Other Group 6A Elements: S, Se, Te, and Po')],
  'main-group-substitution/xenon-fluoride-cation': [M(8, '8.10.2 Chemistry of Group 18 Elements')],
  // redox reactions of the main-group elements
  'main-group-redox/sodium-water': [M(8, '8.3.2 Chemical Properties'), paper('10.1038/nchem.2161', 'P. E. Mason, F. Uhlig, V. Vaněk, T. Buttersack, S. Bauerecker, P. Jungwirth', 'Nat. Chem.', 2015, '7', '250–254')],
  'main-group-redox/solvated-electron': [M(8, '8.3.2 Chemical Properties')],
  'main-group-redox/halogen-displacement': [B(4, 'Exercises: Oxidation–Reduction Reactions (Cl₂ + NaBr)')],
  'main-group-redox/triiodide': [M(6, '6.4.2 Spectroscopic Support for Frontier Orbital Interactions')],
  'main-group-redox/chlorine-hydrolysis': [B(7, '7.8 Trends for Selected Nonmetals'), M(8, '8.9.1 The Elements'), paper('10.1021/ic00084a014', 'T. X. Wang, D. W. Margerum', 'Inorg. Chem.', 1994, '33', '1050–1055')],
  'main-group-redox/hypochlorite-iodide': [paper('10.1021/ic00244a012', 'K. Kumar, R. A. Day, D. W. Margerum', 'Inorg. Chem.', 1986, '25', '4344–4350')],
  'main-group-redox/chloramine': [
    B(22, '22.7 Nitrogen'), paper('10.1021/es0347484', 'Z. Qiang, C. D. Adams', 'Environ. Sci. Technol.', 2004, '38', '1435–1444'),
    paper('10.1021/jp9088657', 'M. S. Rayson, M. Altarawneh, J. C. Mackie, E. M. Kennedy, B. Z. Dlugogorski', 'J. Phys. Chem. A', 2010, '114', '2597–2606'),
  ],
  'main-group-redox/peroxide-iodide': [B(14, '14.7 Catalysis'), paper('10.1039/dt9850002525', 'D. F. Evans, M. W. Upton', 'J. Chem. Soc., Dalton Trans.', 1985, '', '2525–2529')],
  'main-group-redox/iodine-thiosulfate': [M(8, '8.8 Group 16'), paper('10.1021/ic00052a023', 'W. M. Scheper, D. W. Margerum', 'Inorg. Chem.', 1992, '31', '5466–5473')],
  'main-group-redox/nitrite-ammonia': [
    C(22, 'The SN1 mechanism for nucleophilic aromatic substitution: diazonium compounds'), B(10, '10.6 Gas Mixtures and Partial Pressures'),
    paper('10.1007/bf00972995', 'C. C. Harrison, M. A. Malati, N. B. Smetham', 'J. Solution Chem.', 1996, '25', '505–514'),
  ],
  'main-group-redox/no-oxidation': [B(22, '22.7 Nitrogen'), B(14, '14.6 Reaction Mechanisms'), M(8, '8.7.2 Compounds'), paper('10.1063/1.1749747', 'O. K. Rice', 'J. Chem. Phys.', 1936, '4', '53–59')],
  'main-group-redox/no2-dimer': [
    M(8, '8.7.2 Compounds'), B(15, '15.1 The Concept of Equilibrium'), paper('10.1063/1.1677901', 'B. W. McClelland, G. Gundersen, K. Hedberg', 'J. Chem. Phys.', 1972, '56', '4541–4545'),
    paper('10.1021/j100326a027', 'P. Borrell, C. J. Cobos, K. Luther', 'J. Phys. Chem.', 1988, '92', '4377–4384'),
  ],
  'main-group-redox/no2-water': [
    M(8, '8.7.2 Compounds'), B(22, '22.7 Nitrogen'), paper('10.1039/b208564j', 'B. J. Finlayson-Pitts, L. M. Wingen, A. L. Sumner, D. Syomin, K. A. Ramazan', 'Phys. Chem. Chem. Phys.', 2003, '5', '223–242'),
    paper('10.1021/ja00110a020', 'M. L. McKee', 'J. Am. Chem. Soc.', 1995, '117', '1629–1637'),
  ],
  'main-group-redox/ozone-no': [M(8, '8.8.1 The Elements'), paper('10.1039/tf9676300915', 'P. N. Clough, B. A. Thrush', 'Trans. Faraday Soc.', 1967, '63', '915')],
  'main-group-redox/hydrogen-chlorine': [V(16, '16.13 Chain Reactions and Free-Radical Polymerizations'), V(20, '20.15 Photochemistry'), paper('10.1016/s0009-2614(99)00998-7', 'U. Manthe, W. Bian, H.-J. Werner', 'Chem. Phys. Lett.', 1999, '313', '647–654')],
  'main-group-redox/ozone-chlorine': [
    M(8, '8.8.1 The Elements'), B(18, '18.2 Human Activities and Earth’s Atmosphere'), V(16, '16.16 Catalysis'),
    paper('10.1038/249810a0', 'M. J. Molina, F. S. Rowland', 'Nature', 1974, '249', '810–812'), paper('10.1016/0009-2614(76)80203-5', 'M. S. Zahniser, F. Kaufman, J. G. Anderson', 'Chem. Phys. Lett.', 1976, '37', '226–231'),
  ],
  // condensation
  'condensation/iron-olation': [M(6, '6.3.9 Brønsted–Lowry Acidity of Aqueous Cations')],
  'condensation/chromate-dichromate': [paper('10.1021/ic50012a033', 'J. H. Swinehart, G. W. Castellan', 'Inorg. Chem.', 1964, '3', '278–280')],
  'condensation/silicate-condensation': [
    paper('10.1021/jp063670l', 'T. T. Trinh, A. P. J. Jansen, R. A. van Santen', 'J. Phys. Chem. B', 2006, '110', '23099–23106'), paper('10.1021/cr00099a003', 'L. L. Hench, J. K. West', 'Chem. Rev.', 1990, '90', '33–72'),
  ],
  'condensation/phosphate-condensation': [
    B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi'), L(13, 'Group Transfer Reactions'), paper('10.1021/ja065470t', 'M. Klähn, E. Rosta, A. Warshel', 'J. Am. Chem. Soc.', 2006, '128', '15310–15323'),
  ],
  // substitution in square-planar complexes
  'square-planar-substitution/associative-substitution': [
    M(12, '12.6.1 Kinetics and Stereochemistry of Square-Planar Substitutions'), M(12, '12.6.2 Evidence for Associative Reactions'),
    paper('10.1021/ja01080a019', 'U. Belluco, L. Cattalini, F. Basolo, R. G. Pearson, A. Turco', 'J. Am. Chem. Soc.', 1965, '87', '241–246'),
  ],
  'square-planar-substitution/cisplatin-synthesis': [M(12, '12.7 The trans Effect'), M(12, '12.7.1 Explanations of the trans Effect'), paper('10.1021/cr60156a001', 'J. V. Quagliano, L. Schubert', 'Chem. Rev.', 1952, '50', '201–260')],
  'square-planar-substitution/transplatin-synthesis': [M(12, '12.7 The trans Effect')],
  'square-planar-substitution/cisplatin-aquation': [
    M(12, '12.6.1 Kinetics and Stereochemistry of Square-Planar Substitutions'), paper('10.1021/ja0023938', 'Y. Zhang, Z. Guo, X.-Z. You', 'J. Am. Chem. Soc.', 2001, '123', '9378–9387'),
  ],
  'square-planar-substitution/platinum-cis-trans': [A(16, '16.4 The Square Planar–Tetrahedral ML₄ Interconversion'), M(12, '12.7 The trans Effect')],
  'square-planar-substitution/dissociative-platinum': [paper('10.1021/ic00270a027', 'D. Minniti, G. Alibrandi, M. L. Tobe, R. Romeo', 'Inorg. Chem.', 1987, '26', '3956–3958')],
  // electron transfer
  'electron-transfer/inner-sphere': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions')],
  'electron-transfer/two-electron-platinum': [
    paper('10.1039/df9602900080', 'F. Basolo, M. L. Morris, R. G. Pearson', 'Discuss. Faraday Soc.', 1960, '29', '80'), paper('10.1016/s0010-8545(00)80022-3', 'W. R. Mason', 'Coord. Chem. Rev.', 1972, '7', '241–255'),
  ],
  'electron-transfer/iron-iodide': [B(20, '20.4 Cell Potentials Under Standard Conditions'), paper('10.1039/jr9520000119', 'A. J. Fudge, K. W. Sykes', 'J. Chem. Soc.', 1952, '', '119')],
  'electron-transfer/permanganate-iron': [B(4, '4.6 Solution Stoichiometry and Chemical Analysis'), paper('10.1021/j150648a032', 'J. R. Sutter, K. B. Park', 'J. Phys. Chem.', 1984, '88', '770–772')],
  'electron-transfer/permanganate-oxalate': [
    paper('10.1016/s0003-2670(01)85314-9', 'M. A. Koupparis, M. I. Karayannis', 'Anal. Chim. Acta', 1982, '138', '303–310'), paper('10.1246/bcsj.30.748', 'S. Sakuraba, S. Ikeya', 'Bull. Chem. Soc. Jpn.', 1957, '30', '748–752'),
  ],
  'electron-transfer/fenton': [paper('10.1098/rspa.1934.0221', 'F. Haber, J. Weiss', 'Proc. R. Soc. London, Ser. A', 1934, '147', '332–351')],
  'electron-transfer/pcet': [paper('10.1021/ja00400a083', 'R. A. Binstead, B. A. Moyer, G. J. Samuels, T. J. Meyer', 'J. Am. Chem. Soc.', 1981, '103', '2897–2899')],
  'condensation/vanadate-oligomers': [paper('10.1021/ja00164a009', 'D. C. Crans, C. D. Rithner, L. A. Theisen', 'J. Am. Chem. Soc.', 1990, '112', '2901–2908')],
  'condensation/keggin-assembly': [
    paper('10.1039/d4sc03282a', 'J. Buils, D. Garay-Ruiz, M. Segado-Centellas, E. Petrus, C. Bo', 'Chem. Sci.', 2024, '15', '14218–14227'), paper('10.1038/131908b0', 'J. F. Keggin', 'Nature', 1933, '131', '908–909'),
  ],
  'condensation/carborane-synthesis': [
    M(15, '15.4.2 Heteroboranes'),
    paper('10.1021/ic50010a002', 'T. L. Heying, J. W. Ager, S. L. Clark, D. J. Mangold, H. L. Goldstein, M. Hillman, R. J. Polak, J. W. Szymanski', 'Inorg. Chem.', 1963, '2', '1089–1092'),
    paper('10.1021/ic50148a008', 'W. E. Hill, F. A. Johnson, R. W. Novak', 'Inorg. Chem.', 1975, '14', '1244–1249'),
  ],
  // reactions of coordinated ligands
  'coordinated-ligands/nitrile-hydration': [M(12, '12.9 Reactions of Coordinated Ligands'), paper('10.1021/ja00798a032', 'D. A. Buckingham, F. R. Keene, A. M. Sargeson', 'J. Am. Chem. Soc.', 1973, '95', '5649–5652')],
  'coordinated-ligands/metal-ester-hydrolysis': [
    M(12, '12.9.1 Hydrolysis of Esters, Amides, and Peptides'), paper('10.1021/ja01024a017', 'D. A. Buckingham, D. M. Foster, A. M. Sargeson', 'J. Am. Chem. Soc.', 1968, '90', '6032–6040'),
  ],
  'coordinated-ligands/acac-bromination': [M(12, '12.9.3 Electrophilic Substitution'), paper('10.1021/ic50007a037', 'J. P. Collman, R. P. Blair, R. L. Marshall, L. Slade', 'Inorg. Chem.', 1963, '2', '576–580')],
  // substitution in octahedral complexes
  'octahedral-substitution/water-exchange': [M(12, '12.2.1 Inert and Labile Compounds'), M(12, '12.2.2 Mechanisms of Substitution'), paper('10.1021/ic50214a025', 'Y. Ducommun, K. E. Newman, A. E. Merbach', 'Inorg. Chem.', 1980, '19', '3696–3703')],
  'octahedral-substitution/eigen-wilkins': [M(12, '12.3.4 Preassociation Complexes'), paper('10.1021/ba-1965-0049.ch003', 'M. Eigen, R. G. Wilkins', 'Adv. Chem.', 1965, '49', '55–80')],
  'octahedral-substitution/copper-ammine': [M(10, '10.1.1 Thermodynamic Data'), M(12, '12.2.1 Inert and Labile Compounds'), M(10, '10.5 The Jahn–Teller Effect')],
  'octahedral-substitution/iron-thiocyanate': [
    M(12, '12.2.1 Inert and Labile Compounds'), M(10, '10.1.1 Thermodynamic Data'), B(23, '23.2 Transition-Metal Complexes'), paper('10.1021/ja01545a015', 'J. F. Below, R. E. Connick, C. P. Coppel', 'J. Am. Chem. Soc.', 1958, '80', '2961–2967'),
  ],
  'octahedral-substitution/cobalt-chloride': [B(15, '15.7 Le Châtelier’s Principle'), paper('10.1333/s00897092213a', 'N. Koga, T. Kimizu, M. Sakamoto, Y. Furukawa', 'Chem. Educator', 2009, '14', '225–228')],
  'octahedral-substitution/silver-ammine': [B(17, '17.5 Factors That Affect Solubility (Formation of Complex Ions)')],
  'octahedral-substitution/aquation': [M(12, '12.4.1 Dissociation'), M(12, '12.4.2 Linear Free-Energy Relationships')],
  'octahedral-substitution/associative-chromium': [M(12, '12.4.3 Associative Mechanisms'), paper('10.1021/ja00740a035', 'T. W. Swaddle, D. R. Stranks', 'J. Am. Chem. Soc.', 1971, '93', '2783–2784')],
  'electron-transfer/outer-self-exchange': [
    M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1021/j150499a007', 'J. Silverman, R. W. Dodson', 'J. Phys. Chem.', 1952, '56', '846–852'),
    paper('10.1039/dc9827400113', 'B. S. Brunschwig, C. Creutz, D. H. Macartney, T.-K. Sham, N. Sutin', 'Faraday Discuss. Chem. Soc.', 1982, '74', '113'),
  ],
  'electron-transfer/outer-cross': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1002/anie.199311113', 'R. A. Marcus', 'Angew. Chem. Int. Ed. Engl.', 1993, '32', '1111–1121')],
  'electron-transfer/cobalt-ammine-exchange': [
    M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1021/ic00175a036', 'A. Hammershoi, D. Geselowitz, H. Taube', 'Inorg. Chem.', 1984, '23', '979–982'),
    paper('10.1016/s0020-1693(00)90140-3', 'D. A. Geselowitz', 'Inorg. Chim. Acta', 1988, '154', '225–228'),
  ],
  'electron-transfer/bridging-ligand': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1021/ja01007a012', 'F. R. Nordmeyer, H. Taube', 'J. Am. Chem. Soc.', 1968, '90', '1162–1173')],
  'octahedral-substitution/conjugate-base': [M(12, '12.4.4 The Conjugate Base Mechanism'), paper('10.1039/c19680000156', 'C. K. Poon, M. L. Tobe', 'Chem. Commun. (London)', 1968, '', '156')],
  'octahedral-substitution/octahedral-stereochemistry': [M(12, '12.5 Stereochemistry of Reactions'), M(12, '12.5.1 Substitution in trans Complexes')],
  'octahedral-substitution/carbonato-acidolysis': [paper('10.1021/ja01025a020', 'T. P. Dasgupta, G. M. Harris', 'J. Am. Chem. Soc.', 1968, '90', '6360–6363')],
  'octahedral-substitution/chelation': [
    M(12, '12.4.5 The Kinetic Chelate Effect'), B(23, 'A Closer Look: Entropy and the Chelate Effect'), paper('10.1021/ic50136a006', 'R. W. Taylor, H. K. Stepien, D. B. Rorabacher', 'Inorg. Chem.', 1974, '13', '1282–1289'),
  ],
  // isomerization and fluxional molecules
  'isomerization/ammonia-inversion': [A(9, '9.3 Shapes of AH₃ Systems'), paper('10.1063/1.1730820', 'R. S. Berry', 'J. Chem. Phys.', 1960, '32', '933–938')],
  'isomerization/berry': [A(14, '14.3 Geometries of Hypervalent Molecules'), K(10, '10.5 Dynamic NMR'), paper('10.1063/1.1730820', 'R. S. Berry', 'J. Chem. Phys.', 1960, '32', '933–938')],
  'isomerization/linkage-isomerization': [
    M(9, '9.3.7 Constitutional Isomers'), B(23, '23.4 Nomenclature and Isomerism in Coordination Chemistry'), paper('10.1021/ja01600a020', 'R. K. Murmann, H. Taube', 'J. Am. Chem. Soc.', 1956, '78', '4886–4890'),
    paper('10.1039/c39820000070', 'W. G. Jackson, G. A. Lawrance, P. A. Lay, A. M. Sargeson', 'J. Chem. Soc., Chem. Commun.', 1982, '', '70'),
  ],
  'isomerization/trigonal-twist': [
    M(12, '12.5.3 Isomerization of Chelate Rings'), paper('10.1021/ja00795a013', 'M. C. Palazzotto, D. J. Duffy, B. L. Edgar, L. Que, L. H. Pignolet', 'J. Am. Chem. Soc.', 1973, '95', '4537–4545'),
  ],
  'isomerization/dissociative-racemization': [
    M(12, '12.5.3 Isomerization of Chelate Rings'), paper('10.1021/ja01116a057', 'F. Basolo, J. C. Hayes, H. M. Neumann', 'J. Am. Chem. Soc.', 1953, '75', '5102–5106'),
    paper('10.1021/ja01643a065', 'F. Basolo, J. C. Hayes, H. M. Neumann', 'J. Am. Chem. Soc.', 1954, '76', '3807–3809'),
  ],
  'isomerization/planar-tetrahedral-isomerization': [M(9, '9.4.2 Coordination Number 4'), paper('10.1021/ja00710a011', 'L. H. Pignolet, W. D. Horrocks, R. H. Holm', 'J. Am. Chem. Soc.', 1970, '92', '1855–1863')],
  'isomerization/carbonyl-scrambling': [K(10, '10.5 Dynamic NMR'), paper('10.1021/ic50047a005', 'F. A. Cotton, G. Yagupsky', 'Inorg. Chem.', 1967, '6', '15–20')],
  'isomerization/ring-whizzing': [M(13, '13.8.2 NMR Spectra'), K(10, '10.5 Dynamic NMR')],
  'isomerization/alkene-rotation': [
    M(13, '13.5.1 Linear Pi Systems'), paper('10.1021/ja01056a022', 'R. Cramer', 'J. Am. Chem. Soc.', 1964, '86', '217–222'), paper('10.1021/ja01038a021', 'R. Cramer, J. B. Kline, J. D. Roberts', 'J. Am. Chem. Soc.', 1969, '91', '2519–2524'),
  ],
  'coordinated-ligands/nitroprusside-hydroxide': [M(13, '13.4.2 Ligands Similar to CO'), paper('10.1021/ic50038a017', 'J. H. Swinehart, P. A. Rock', 'Inorg. Chem.', 1966, '5', '573–576')],
  'coordinated-ligands/thiolate-alkylation': [paper('10.1021/ba-1963-0037.ch008', 'D. H. Busch, J. A. Burke, D. C. Jicha, M. C. Thompson, M. L. Morris', 'Adv. Chem.', 1963, '37', '125–142')],
  'coordinated-ligands/template-macrocycle': [
    M(12, '12.9.2 Template Reactions'), paper('10.1016/s0010-8545(00)80104-6', 'N. F. Curtis', 'Coord. Chem. Rev.', 1968, '3', '3–47'), paper('10.1039/jr9600004409', 'N. F. Curtis', 'J. Chem. Soc.', 1960, '', '4409'),
  ],
  // organometallic elementary steps
  'organometallic-steps/mond': [K(4, '4.1 Metal Carbonyls'), B(22, '22.9 Carbon'), paper('10.1016/0039-6028(83)90567-8', 'K. Lascelles, L. V. Renny', 'Surf. Sci.', 1983, '125', 'L67–L72')],
  'organometallic-steps/carbonyl-substitution': [
    M(14, '14.1.1 Ligand Dissociation and Substitution'), K(4, '4.4 Dissociative Substitution'), paper('10.1021/ja01027a006', 'J. P. Day, F. Basolo, R. G. Pearson', 'J. Am. Chem. Soc.', 1968, '90', '6927–6933'),
  ],
  'organometallic-steps/ferrocene-synthesis': [
    M(13, '13.5.2 Cyclic Pi Systems'), K(5, '5.4 Cyclopentadienyl Complexes'), paper('10.1038/1681039b0', 'T. J. Kealy, P. L. Pauson', 'Nature', 1951, '168', '1039–1040'),
    paper('10.1021/ja01128a527', 'G. Wilkinson, M. Rosenblum, M. C. Whiting, R. B. Woodward', 'J. Am. Chem. Soc.', 1952, '74', '2125–2126'),
  ],
  'organometallic-steps/vaska-hydrogen': [
    K(6, '6.2 Concerted Additions'), M(14, '14.1.2 Oxidative Addition and C–H Bond Activation'), A(19, '19.6 Reductive Elimination and Oxidative Addition'),
    paper('10.1021/ja00863a040', 'L. Vaska, J. W. DiLuzio', 'J. Am. Chem. Soc.', 1962, '84', '679–680'), paper('10.1021/ja00967a009', 'P. B. Chock, J. Halpern', 'J. Am. Chem. Soc.', 1966, '88', '3511–3514'),
    paper('10.1021/j100124a019', 'F. Abu-Hasanayn, A. S. Goldman, K. Krogh-Jespersen', 'J. Phys. Chem.', 1993, '97', '5890–5896'),
  ],
  'organometallic-steps/vaska-methyl-iodide': [
    K(6, '6.3 SN2 Pathways'), M(14, '14.1.2 Oxidative Addition and C–H Bond Activation'), paper('10.1021/ja00967a009', 'P. B. Chock, J. Halpern', 'J. Am. Chem. Soc.', 1966, '88', '3511–3514'),
  ],
  'organometallic-steps/carbonyl-insertion': [M(14, '14.2.2 Carbonyl Insertion (Alkyl Migration)'), K(7, '7.2 1,1-Insertion'), paper('10.1016/s0022-328x(00)81721-0', 'K. Noack, F. Calderazzo', 'J. Organomet. Chem.', 1967, '10', '101–104')],
  'organometallic-steps/alkene-insertion': [K(7, '7.3 1,2-Insertion'), M(14, '14.2.3 Examples of 1,2 Insertions'), paper('10.1021/ja00833a048', 'D. W. Hart, J. Schwartz', 'J. Am. Chem. Soc.', 1974, '96', '8115–8116')],
  'organometallic-steps/beta-hydride': [
    K(3, '3.1 Alkyls and Aryls'), K(7, '7.5 α-, β-, γ-, and δ-Elimination'), M(14, '14.2.4 Hydride Elimination'), paper('10.1021/ja00770a021', 'G. M. Whitesides, J. F. Gaasch, E. R. Stedronsky', 'J. Am. Chem. Soc.', 1972, '94', '5258–5270'),
  ],
  'organometallic-steps/hieber-base': [
    K(8, '8.2 Nucleophilic Addition to CO'), K(3, '3.3 Metal Hydrides'), paper('10.1002/zaac.19322040115', 'W. Hieber, F. Leutert', 'Z. Anorg. Allg. Chem.', 1932, '204', '145–164'),
    paper('10.1021/ja00366a020', 'R. G. Pearson, H. Mauermann', 'J. Am. Chem. Soc.', 1982, '104', '500–504'),
  ],
  'organometallic-steps/fischer-carbene-synthesis': [M(13, '13.6.2 Carbene Complexes'), K(11, '11.1 Carbenes'), paper('10.1002/anie.196405801', 'E. O. Fischer, A. Maasböl', 'Angew. Chem. Int. Ed. Engl.', 1964, '3', '580–581')],
  'organometallic-steps/ring-slip': [
    K(4, '4.5 Associative Substitution'), paper('10.1021/ja00332a026', 'M. E. Rerek, F. Basolo', 'J. Am. Chem. Soc.', 1984, '106', '5908–5912'),
    paper('10.1039/c39830001208', 'M. E. Rerek, L.-N. Ji, F. Basolo', 'J. Chem. Soc., Chem. Commun.', 1983, '', '1208–1209'),
  ],
  'organometallic-steps/seventeen-electron': [
    K(4, '4.6 Redox Effects and Interchange Substitution'), paper('10.1021/ja00378a055', 'Q. Shi, T. G. Richmond, W. C. Trogler, F. Basolo', 'J. Am. Chem. Soc.', 1982, '104', '4032–4034'),
    paper('10.1021/ja00313a016', 'Q. Z. Shi, T. G. Richmond, W. C. Trogler, F. Basolo', 'J. Am. Chem. Soc.', 1984, '106', '71–76'),
  ],
  'organometallic-steps/radical-oxidative-addition': [
    K(6, '6.4 Radical Mechanisms'), paper('10.1021/ja00951a018', 'J. Halpern, J. P. Maher', 'J. Am. Chem. Soc.', 1965, '87', '5361–5366'), paper('10.1021/ja01031a010', 'P. B. Chock, J. Halpern', 'J. Am. Chem. Soc.', 1969, '91', '582–588'),
  ],
  'organometallic-steps/reductive-elimination': [
    K(6, '6.6 Reductive Elimination'), A(19, '19.6 Reductive Elimination and Oxidative Addition'), M(14, '14.1.3 Reductive Elimination and Pd-Catalyzed Cross-Coupling'),
    paper('10.1021/ja00131a010', 'K. I. Goldberg, J. Yan, E. M. Breitung', 'J. Am. Chem. Soc.', 1995, '117', '6889–6896'),
  ],
  'organometallic-steps/schrock-carbene': [
    K(11, '11.2 Schrock Carbenes'), M(13, '13.6.2 Carbene Complexes'), paper('10.1021/ja00828a061', 'R. R. Schrock', 'J. Am. Chem. Soc.', 1974, '96', '6796–6797'),
    paper('10.1021/ja00479a019', 'R. R. Schrock, J. D. Fellmann', 'J. Am. Chem. Soc.', 1978, '100', '3359–3370'),
  ],
  'organometallic-steps/sigma-metathesis': [M(14, '14.1.4 Sigma Bond Metathesis'), K(6, '6.7 Sigma Bond Metathesis'), paper('10.1021/ja00359a023', 'P. L. Watson', 'J. Am. Chem. Soc.', 1983, '105', '6491–6493')],
  'organometallic-steps/dihydrogen-complex': [
    M(13, '13.4.3 Hydride and Dihydrogen Complexes'), K(3, '3.4 Sigma Complexes'), A(15, '15.3 π-Effects in an Octahedron'),
    paper('10.1021/ja00314a049', 'G. J. Kubas, R. R. Ryan, B. I. Swanson, P. J. Vergamini, H. J. Wasserman', 'J. Am. Chem. Soc.', 1984, '106', '451–452'),
  ],
  'organometallic-steps/ch-activation': [
    M(14, '14.1.2 Oxidative Addition and C–H Bond Activation'), K(12, '12.4 C–H Activation'), A(19, '19.6 Reductive Elimination and Oxidative Addition'),
    paper('10.1021/ja00365a091', 'A. H. Janowicz, R. G. Bergman', 'J. Am. Chem. Soc.', 1982, '104', '352–354'), paper('10.1021/ja00267a025', 'J. M. Buchanan, J. M. Stryker, R. G. Bergman', 'J. Am. Chem. Soc.', 1986, '108', '1537–1550'),
  ],
  'organometallic-steps/arene-nucleophile': [
    K(5, '5.5 Arenes and Other Alicyclic Ligands'), K(8, '8.3 Nucleophilic Addition to Polyenes and Polyenyls'), paper('10.1039/jr9590000551', 'B. Nicholls, M. C. Whiting', 'J. Chem. Soc.', 1959, '', '551'),
    paper('10.1021/ja00829a044', 'M. F. Semmelhack, H. T. Hall', 'J. Am. Chem. Soc.', 1974, '96', '7092–7094'),
  ],
  'organometallic-steps/oxidative-coupling': [K(6, '6.9 Oxidative Coupling'), paper('10.1021/ja00345a039', 'Y. Wakatsuki, O. Nomura, K. Kitaura, K. Morokuma, H. Yamazaki', 'J. Am. Chem. Soc.', 1983, '105', '1907–1912')],
  'photochemistry/carbonyl-photosubstitution': [
    A(17, '17.3 Five Coordination'), K(4, '4.7 Photochemical Substitution'), M(14, '14.1.1 Ligand Dissociation and Substitution'),
    paper('10.1021/ja01023a011', 'N. A. Beach, H. B. Gray', 'J. Am. Chem. Soc.', 1968, '90', '5713–5721'),
    paper('10.1021/ja990747t', 'A. Rosa, E. J. Baerends, S. J. A. van Gisbergen, E. van Lenthe, J. A. Groeneveld, J. G. Snijders', 'J. Am. Chem. Soc.', 1999, '121', '10356–10365'),
    paper('10.1021/jp973133o', 'S. A. Trushin, W. Fuss, W. E. Schmid, K. L. Kompa', 'J. Phys. Chem. A', 1998, '102', '4129–4137'),
  ],
  'photochemistry/manganese-homolysis': [
    K(4, '4.7 Photochemical Substitution'), A(16, '16.3 Electron Counting'), M(13, '13.3.1 Counting Electrons'),
    paper('10.1021/ja00410a017', 'R. W. Wegman, R. J. Olsen, D. R. Gard, L. R. Faulkner, T. L. Brown', 'J. Am. Chem. Soc.', 1981, '103', '6089–6092'),
    paper('10.1016/s0009-2614(00)00394-8', 'O. Kühn, M. R. D. Hachey, M. M. Rohmer, C. Daniel', 'Chem. Phys. Lett.', 2000, '322', '199–206'),
  ],
  'photochemistry/silver-halide': [
    paper('10.1098/rspa.1938.0011', 'R. W. Gurney, N. F. Mott', 'Proc. R. Soc. Lond. A', 1938, '164', '151–167'), paper('10.1080/14786435708242745', 'J. W. Mitchell, N. F. Mott', 'Philos. Mag.', 1957, '2', '1149–1170'),
    paper('10.1080/00018738800101399', 'J. F. Hamilton', 'Adv. Phys.', 1988, '37', '359–441'),
  ],
  'photochemistry/photoaquation': [
    paper('10.1080/02603598108078078', 'A. W. Adamson', 'Comments Inorg. Chem.', 1981, '1', '33–45'), paper('10.1021/ic9715207', 'K. Doclo, D. De Corte, C. Daul, H.-U. Güdel', 'Inorg. Chem.', 1998, '37', '3842–3847'),
    paper('10.1021/cr960111+', 'A. D. Kirk', 'Chem. Rev.', 1999, '99', '1607–1640'),
  ],
  'photochemistry/ferrioxalate': [
    M(11, '11.3.7 Charge-Transfer Spectra'), paper('10.1098/rspa.1956.0102', 'C. G. Hatchard, C. A. Parker', 'Proc. R. Soc. Lond. A', 1956, '235', '518–536'),
    paper('10.1021/ic7016566', 'J. Chen, H. Zhang, I. V. Tomov, P. M. Rentzepis', 'Inorg. Chem.', 2008, '47', '2024–2032'),
    paper('10.1021/jp8040583', 'I. P. Pozdnyakov, O. V. Kel, V. F. Plyusnin, V. P. Grivin, N. M. Bazhin', 'J. Phys. Chem. A', 2008, '112', '8316–8322'),
    paper('10.1039/d1cp02872c', 'L. Longetti, T. R. Barillot, M. Puppin, J. Ojeda, L. Poletto, F. van Mourik, C. A. Arrell, M. Chergui', 'Phys. Chem. Chem. Phys.', 2021, '23', '25308–25316'),
    paper('10.1016/j.watres.2004.05.016', 'J. Jeong, J. Yoon', 'Water Res.', 2004, '38', '3531–3540'),
  ],
  'photochemistry/rubpy-quenching': [
    M(11, '11.3.8 Charge-Transfer and Energy Applications'), paper('10.1021/ja00821a078', 'C. R. Bock, T. J. Meyer, D. G. Whitten', 'J. Am. Chem. Soc.', 1974, '96', '4710–4712'),
    paper('10.1126/science.275.5296.54', 'N. H. Damrauer, G. Cerullo, A. Yeh, T. R. Boussie, C. V. Shank, J. K. McCusker', 'Science', 1997, '275', '54–57'),
  ],
  'small-molecule-catalysis/haber-bosch': [
    A(23, '23.3 General Considerations of Adsorption on Surfaces'), A(23, '23.4 Diatomics on a Surface'), K(16, '16.3 Nitrogen Fixation'), B(15, '15.2 The Equilibrium Constant'),
    paper('10.1116/1.572299', 'G. Ertl', 'J. Vac. Sci. Technol. A', 1983, '1', '1247–1253'), paper('10.1007/bf00617888', 'M. Grunze, G. Strasser, M. Golze', 'Appl. Phys. A', 1987, '44', '19–29'),
    paper('10.1038/s41586-023-06844-5', 'C. M. Goodwin et al.', 'Nature', 2024, '625', '282–286'),
  ],
  'small-molecule-catalysis/contact-process': [
    M(8, '8.8.1 The Elements'), paper('10.1021/jp0126715', 'S. Boghosian, A. Chrissanthopoulos, R. Fehrmann', 'J. Phys. Chem. B', 2002, '106', '49–56'),
    paper('10.1039/dc9898700133', 'B. S. Balzhinimaev, A. A. Ivanov, O. B. Lapina, V. M. Mastikhin, K. I. Zamaraev', 'Faraday Discuss. Chem. Soc.', 1989, '87', '133'),
  ],
  'small-molecule-catalysis/ammonia-oxidation': [
    B(22, '22.7 Nitrogen'), A(23, '23.4 Diatomics on a Surface'), paper('10.1039/b700866j', 'R. Imbihl et al.', 'Phys. Chem. Chem. Phys.', 2007, '9', '3522–3540'),
    paper('10.1021/jp802489y', 'G. Novell-Leruth, J. M. Ricart, J. Pérez-Ramírez', 'J. Phys. Chem. C', 2008, '112', '13554–13562'),
  ],
  'small-molecule-catalysis/dioxygen-binding': [
    M(8, '8.8.1 The Elements'), paper('10.1021/ja00704a010', 'B. M. Hoffman, D. L. Diemente, F. Basolo', 'J. Am. Chem. Soc.', 1970, '92', '61–65'),
    paper('10.1021/ar50154a003', 'R. S. Drago, B. B. Corden', 'Acc. Chem. Res.', 1980, '13', '353–360'), paper('10.1021/cr60318a002', 'R. D. Jones, D. A. Summerville, F. Basolo', 'Chem. Rev.', 1979, '79', '139–179'),
  ],
  'small-molecule-catalysis/hydrocyanation': [K(9, '9.5 Alkene Hydrocyanation'), paper('10.1021/ja00277a022', 'R. J. McKinney, D. C. Roe', 'J. Am. Chem. Soc.', 1986, '108', '5167–5173')],
  'small-molecule-catalysis/alkene-isomerization': [
    K(9, '9.2 Alkene Isomerization'), paper('10.1021/ja00788a025', 'C. P. Casey, C. R. Cyr', 'J. Am. Chem. Soc.', 1973, '95', '2248–2253'), paper('10.1021/ja00764a016', 'C. A. Tolman', 'J. Am. Chem. Soc.', 1972, '94', '2994–2999'),
  ],
  'small-molecule-catalysis/co2-hydrogenation': [
    K(12, '12.3 Activation of CO and CO2'), K(7, '7.4 Outer Sphere Insertions'), paper('10.1021/ja903574e', 'R. Tanaka, M. Yamashita, K. Nozaki', 'J. Am. Chem. Soc.', 2009, '131', '14168–14169'),
    paper('10.1021/om2010172', 'R. Tanaka, M. Yamashita, L. W. Chung, K. Morokuma, K. Nozaki', 'Organometallics', 2011, '30', '6742–6750'),
  ],
  'small-molecule-catalysis/hydrogen-evolution': [
    paper('10.1021/ar900253e', 'J. L. Dempsey, B. S. Brunschwig, J. R. Winkler, H. B. Gray', 'Acc. Chem. Res.', 2009, '42', '1995–2004'),
    paper('10.1021/ja109351h', 'J. L. Dempsey, J. R. Winkler, H. B. Gray', 'J. Am. Chem. Soc.', 2010, '132', '16774–16776'), paper('10.1021/ja067876b', 'X. Hu, B. S. Brunschwig, J. C. Peters', 'J. Am. Chem. Soc.', 2007, '129', '8988–8998'),
  ],
  'small-molecule-catalysis/water-oxidation': [
    paper('10.1021/ja904906v', 'J. J. Concepcion, M.-K. Tsai, J. T. Muckerman, T. J. Meyer', 'J. Am. Chem. Soc.', 2010, '132', '1545–1557'),
    paper('10.1021/ja8059649', 'J. J. Concepcion, J. W. Jurss, J. L. Templeton, T. J. Meyer', 'J. Am. Chem. Soc.', 2008, '130', '16462–16463'),
    paper('10.1038/nchem.1301', 'L. Duan, F. Bozoglian, S. Mandal, B. Stewart, T. Privalov, A. Llobet, L. Sun', 'Nat. Chem.', 2012, '4', '418–423'),
  ],
  'small-molecule-catalysis/water-gas-shift': [
    K(12, '12.3 Activation of CO and CO2'), M(14, '14.4.2 Water Gas Reaction'), paper('10.1021/ja00523a020', 'A. D. King, R. B. King, D. B. Yang', 'J. Am. Chem. Soc.', 1980, '102', '1028–1032'),
    paper('10.1021/ic8001866', 'X. Rozanska, R. Vuilleumier', 'Inorg. Chem.', 2008, '47', '8635–8640'),
  ],
  'small-molecule-catalysis/n2-cleavage': [
    paper('10.1126/science.268.5212.861', 'C. E. Laplaza, C. C. Cummins', 'Science', 1995, '268', '861–863'), paper('10.1021/ja8002638', 'J. J. Curley, T. R. Cook, S. Y. Reece, P. Müller, C. C. Cummins', 'J. Am. Chem. Soc.', 2008, '130', '9394–9405'),
    paper('10.1021/ja00154a052', 'Q. Cui, D. G. Musaev, M. Svensson, S. Sieber, K. Morokuma', 'J. Am. Chem. Soc.', 1995, '117', '12366–12367'),
  ],
  'small-molecule-catalysis/schrock-nitrogen': [
    K(16, '16.3 Nitrogen Fixation'), paper('10.1126/science.1085326', 'D. V. Yandulov, R. R. Schrock', 'Science', 2003, '301', '76–78'), paper('10.1021/ar0501121', 'R. R. Schrock', 'Acc. Chem. Res.', 2005, '38', '955–962'),
    paper('10.1073/pnas.0602778103', 'W. W. Weare, X. Dai, M. J. Byrnes, J. M. Chin, R. R. Schrock, P. Müller', 'Proc. Natl. Acad. Sci. U.S.A.', 2006, '103', '17099–17106'),
  ],
  'small-molecule-catalysis/fischer-tropsch': [
    A(23, '23.3 General Considerations of Adsorption on Surfaces'), M(14, '14.4.2 Water Gas Reaction'), paper('10.1021/ja00395a081', 'R. C. Brady, R. Pettit', 'J. Am. Chem. Soc.', 1981, '103', '1287–1289'),
    paper('10.1002/cctc.201300173', 'R. A. van Santen, A. J. Markvoort', 'ChemCatChem', 2013, '5', '3384–3397'), paper('10.1021/jp900281h', 'M. Zhuo, K. F. Tan, A. Borgna, M. Saeys', 'J. Phys. Chem. C', 2009, '113', '8357–8365'),
  ],
  'small-molecule-catalysis/hydrosilylation': [
    K(9, '9.6 Alkene Hydrosilylation'), paper('10.1021/ja01079a004', 'A. J. Chalk, J. F. Harrod', 'J. Am. Chem. Soc.', 1965, '87', '16–21'), paper('10.1021/om980190a', 'S. Sakaki, N. Mizoe, M. Sugimoto', 'Organometallics', 1998, '17', '2510–2523'),
    paper('10.1021/om020239j', 'S. Sakaki, M. Sumimoto, M. Fukuhara, M. Sugimoto, H. Fujimoto, S. Matsuzaki', 'Organometallics', 2002, '21', '3788–3802'),
  ],
};

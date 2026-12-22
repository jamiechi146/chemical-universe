// Sources of the organic reaction pages, keyed "<module>/<reaction id>" (docs/proposals/reaction-sources.md).
// Filled on 2026-12-22 from the books themselves: every chapter and heading was found in the book, and the text of
// that section was checked to deal with the reaction. Page numbers are left out: they change with the printing.
import type { BookRef, ReactionSources } from '../sources/types.ts';

const C = (chapter: number, section: string): BookRef => ({ book: 'clayden-2e', chapter, section, status: 'checked' });
const M = (chapter: number, section: string): BookRef => ({ book: 'march-8e', chapter, section, status: 'checked' });
const A = (chapter: number, section: string): BookRef => ({ book: 'anslyn-dougherty', chapter, section, status: 'checked' });
const H = (chapter: number, section: string): BookRef => ({ book: 'hartwig-otmc', chapter, section, status: 'checked' });
/** Kürti and Czakó is arranged by named reaction and has no chapters */
const K = (section: string): BookRef => ({ book: 'kurti-czako', section, status: 'checked' });

export const SOURCES: ReactionSources = {
  // S01
  'substitution/sn2': [
    C(15, 'A closer look at the SN2 reaction'),
    A(11, '11.5 Nucleophilic Aliphatic Substitution Reactions'),
    M(10, '10.A.i The SN2 Mechanism'),
  ],
  // S02
  'substitution/sn1': [
    C(15, 'A closer look at the SN1 reaction'),
    A(11, '11.5 Nucleophilic Aliphatic Substitution Reactions'),
    M(10, '10.A.ii The SN1 Mechanism'),
  ],
  // S03
  'substitution/sni': [
    M(10, '10.D The SNi Mechanism'),
  ],
  // S04
  'substitution/sn2-prime': [
    C(24, 'Nucleophilic attack on allylic compounds'),
    M(10, '10.E Nucleophilic Substitution at an Allylic Carbon: Allylic Rearrangements'),
  ],
  // S05
  'substitution/sn1-prime': [
    C(24, 'Nucleophilic attack on allylic compounds'),
    M(10, '10.E Nucleophilic Substitution at an Allylic Carbon: Allylic Rearrangements'),
  ],
  // S06
  'substitution/ngp': [
    C(36, 'Neighbouring groups can accelerate substitution reactions'),
    A(11, '11.5.13 Anchimeric Assistance in SN1 Reactions'),
    M(10, '10.C The Neighboring-Group Mechanism'),
  ],
  // S07
  'substitution/nitration': [
    C(21, 'Benzene and its reactions with electrophiles'),
    A(10, '10.18 Electrophilic Aromatic Substitution'),
    M(11, '11-2 Nitration'),
  ],
  // S08
  'substitution/halogenation': [
    C(21, 'Benzene and its reactions with electrophiles'),
    A(10, '10.18 Electrophilic Aromatic Substitution'),
    M(11, '11-10 Halogenation'),
  ],
  // S09
  'substitution/sulfonation': [
    C(21, 'Benzene and its reactions with electrophiles'),
    A(10, '10.18 Electrophilic Aromatic Substitution'),
    M(11, '11-7 Sulfonation'),
  ],
  // S10
  'substitution/fc-alkylation': [
    C(21, 'Benzene and its reactions with electrophiles'),
    A(10, '10.18 Electrophilic Aromatic Substitution'),
    M(11, '11-11 Friedel-Crafts Alkylation'),
    K('Friedel-Crafts Alkylation'),
  ],
  // S11
  'substitution/fc-acylation': [
    C(21, 'Benzene and its reactions with electrophiles'),
    M(11, '11-17 Aryl Ketone Formation: Friedel-Crafts Acylation'),
    K('Friedel-Crafts Acylation'),
  ],
  // S12
  'substitution/ipso': [
    C(27, 'Silicon and carbon compared'),
    M(11, '11.B.iii Ipso Attack'),
  ],
  // S13
  'substitution/snar': [
    C(22, 'The addition–elimination mechanism'),
    A(10, '10.19 Nucleophilic Aromatic Substitution'),
    M(13, '13.A.i The SNAr Mechanism'),
  ],
  // S14
  'substitution/benzyne': [
    C(22, 'The benzyne mechanism'),
    A(10, '10.20 Reactions Involving Benzyne'),
    M(13, '13.A.iii The Benzyne Mechanism'),
  ],
  // S15
  'substitution/srn1': [
    A(10, '10.21 The SRN1 Reaction on Aromatic Rings'),
    M(13, '13.A.iv The SRN1 Mechanism'),
  ],
  // S16
  'substitution/sn1-ar': [
    C(22, 'The SN1 mechanism for nucleophilic aromatic substitution: diazonium compounds'),
    M(13, '13.A.ii The SN1 Mechanism'),
  ],
  // S17
  'substitution/sandmeyer': [
    M(13, '13-22 Replacement by Halogen'),
    K('Sandmeyer Reaction'),
  ],
  // S18
  'substitution/vns': [
    M(13, '13-15 Arylation at a Carbon Containing an Active Hydrogen'),
  ],
  // S19
  'substitution/radical-halogenation': [
    C(37, 'Chlorination of alkanes'),
    A(11, '11.7 Radical Aliphatic Substitutions'),
    M(14, '14-1 Halogenation at an Alkyl Carbon'),
  ],
  // S20
  'substitution/nbs': [
    C(37, 'Allylic bromination'),
    M(14, '14-3 Allylic and Benzylic Halogenation'),
    K('Wohl-Ziegler Bromination'),
  ],
  // S21
  'substitution/acyl-substitution': [
    C(10, 'Why are the tetrahedral intermediates unstable?'),
    A(10, '10.17 Acyl Transfers'),
    M(16, '16.A.i Nucleophilic Substitution at an Aliphatic Trigonal Carbon: The Tetrahedral Mechanism'),
  ],
  // S22
  'substitution/alpha-halogenation': [
    C(20, 'Reaction with enols or enolates as intermediates'),
    A(11, '11.2 α-Halogenation'),
    M(12, '12-4 Halogenation of Aldehydes and Ketones'),
  ],
  // S23
  'substitution/se2': [
    M(12, '12.A.i Bimolecular Mechanisms. SE2 and SEi'),
    H(12, '12.2 Electrophilic Cleavage of Metal-Carbon and Metal-Hydride σ-Bonds'),
  ],
  // S24
  'substitution/se1': [
    M(12, '12.A.ii The SE1 Mechanism'),
  ],
  // S25
  'substitution/si-substitution': [
    C(27, 'Silicon and carbon compared'),
  ],
  // A01
  'addition/hx-addition': [
    C(19, 'Electrophilic addition to unsymmetrical alkenes is regioselective'),
    A(10, '10.4 Electrophilic Addition of Hydrogen Halides to Alkenes and Alkynes'),
    M(15, '15-2 Addition of Hydrogen Halides'),
  ],
  // A02
  'addition/acid-hydration': [
    C(19, 'Adding one hydroxyl group: how to add water across a double bond'),
    A(10, '10.3 Electrophilic Addition of Water to Alkenes and Alkynes: Hydration'),
    M(15, '15-3 Hydration of Double Bonds'),
  ],
  // A03
  'addition/halogen-addition': [
    C(19, 'Alkenes react with bromine'),
    A(10, '10.5 Electrophilic Addition of Halogens to Alkenes'),
    M(15, '15-35 Halogenation of Double and Triple Bonds (Addition of Halogen, Halogen)'),
  ],
  // A04
  'addition/halohydrin': [
    C(19, 'Unsymmetrical bromonium ions open regioselectively'),
    M(15, '15-36 Addition of Hypohalous Acids and Hypohalites (Addition of Halogen, Oxygen)'),
  ],
  // A05
  'addition/oxymercuration': [
    C(19, 'Adding one hydroxyl group: how to add water across a double bond'),
    M(15, '15-3 Hydration of Double Bonds'),
  ],
  // A06
  'addition/hydroboration': [
    C(19, 'Adding one hydroxyl group: how to add water across a double bond'),
    A(10, '10.6 Hydroboration'),
    M(15, '15-11 Hydroboration'),
    K('Brown Hydroboration Reaction'),
  ],
  // A07
  'addition/diene-hx': [
    C(19, 'Electrophilic addition to dienes'),
    M(15, '15.A.v Addition to Conjugated Systems'),
  ],
  // A08
  'addition/radical-hbr': [
    C(24, 'Regioselectivity in radical reactions'),
    A(10, '10.10 Radical Additions to Unsaturated Systems'),
    M(15, '15-2 Addition of Hydrogen Halides'),
  ],
  // A09
  'addition/alkyne-hx': [
    A(10, '10.4 Electrophilic Addition of Hydrogen Halides to Alkenes and Alkynes'),
    M(15, '15-2 Addition of Hydrogen Halides'),
  ],
  // A10
  'addition/alkyne-hydration': [
    C(19, 'Adding one hydroxyl group: how to add water across a double bond'),
    A(10, '10.3 Electrophilic Addition of Water to Alkenes and Alkynes: Hydration'),
    M(15, '15-4 Hydration of Triple Bonds'),
  ],
  // A11
  'addition/alkyne-hydroboration': [
    M(15, '15-11 Hydroboration'),
  ],
  // A12
  'addition/cyanohydrin': [
    C(6, 'Attack of cyanide on aldehydes and ketones'),
    A(10, '10.8 Nucleophilic Additions to Carbonyl Compounds'),
    M(16, '16-51 The Formation of Cyanohydrins'),
  ],
  // A13
  'addition/acetal': [
    C(11, 'Acetals are formed from aldehydes or ketones plus alcohols in the presence of acid'),
    M(16, '16-5 The Addition of Alcohols to Aldehydes and Ketones'),
  ],
  // A14
  'addition/imine': [
    C(11, 'Imines are the nitrogen analogues of carbonyl compounds'),
    A(10, '10.15 The Addition of Nitrogen Nucleophiles to Carbonyl Structures, Followed by Elimination'),
    M(16, '16-12 The Addition of Amines to Aldehydes and Ketones'),
  ],
  // A15
  'addition/felkin-anh': [
    C(33, 'Additions to carbonyl groups can be diastereoselective even without rings'),
    A(10, '10.8.7 Stereochemistry of Nucleophilic Additions'),
  ],
  // A16
  'addition/michael': [
    C(25, 'Using Michael acceptors as electrophiles'),
    M(15, '15-20 The Michael Reaction'),
    K('Michael Addition/Reaction'),
  ],
  // A17
  'addition/corey-chaykovsky': [
    C(27, 'Sulfonium ylids'),
    M(16, '16-46 The Formation of Epoxides from Aldehydes and Ketones'),
    K('Corey-Chaykovsky Epoxidation and Cyclopropanation'),
  ],
  // A18
  'addition/simmons-smith': [
    C(38, 'How do carbenes react?'),
    M(15, '15-60 The Addition of Carbenes and Carbenoids to Double and Triple Bonds'),
    K('Simmons-Smith Cyclopropanation'),
  ],
  // A19
  'addition/dichlorocarbene': [
    C(38, 'Ways to make carbenes'),
    A(10, '10.11 Carbene Additions and Insertions'),
    M(15, '15-60 The Addition of Carbenes and Carbenoids to Double and Triple Bonds'),
  ],
  // A20
  'addition/carbene-spin': [
    C(38, 'Carbenes can be divided into two types'),
    A(10, '10.11 Carbene Additions and Insertions'),
    M(15, '15-60 The Addition of Carbenes and Carbenoids to Double and Triple Bonds'),
  ],
  // E01
  'elimination/e2': [
    C(17, 'E2 eliminations have anti-periplanar transition states'),
    A(10, '10.13 Elimination Reactions for Aliphatic Systems—Formation of Alkenes'),
    M(17, '17.A.i The E2 Mechanism'),
  ],
  // E02
  'elimination/e1': [
    C(17, 'E1 reactions can be stereoselective'),
    A(10, '10.13 Elimination Reactions for Aliphatic Systems—Formation of Alkenes'),
    M(17, '17.A.ii The E1 Mechanism'),
  ],
  // E03
  'elimination/e1cb': [
    C(17, 'Anion-stabilizing groups allow another mechanism—E1cB'),
    A(10, '10.13 Elimination Reactions for Aliphatic Systems—Formation of Alkenes'),
    M(17, '17.A.iii The E1cB Mechanism'),
  ],
  // E04
  'elimination/zaitsev-hofmann': [
    C(17, 'The regioselectivity of E2 eliminations'),
    A(10, '10.13.7 Regiochemistry of Eliminations'),
    M(17, '17.B Regiochemistry of the Double Bond'),
  ],
  // E05
  'elimination/hofmann-elimination': [
    A(10, '10.13.7 Regiochemistry of Eliminations'),
    M(17, '17-6 Elimination of Quaternary Ammonium Hydroxides'),
    K('Hofmann Elimination'),
  ],
  // E06
  'elimination/cope-elimination': [
    A(10, '10.13.10 Thermal Eliminations'),
    M(17, '17-7 Cleavage of Amine Oxides'),
    K('Cope Elimination / Cope Reaction'),
  ],
  // E07
  'elimination/ester-pyrolysis': [
    A(10, '10.13.10 Thermal Eliminations'),
    M(17, '17-4 Pyrolysis of Carboxylic Acids and Esters of Carboxylic Acids To Form Alkenes'),
  ],
  // E08
  'elimination/chugaev': [
    A(10, '10.13.10 Thermal Eliminations'),
    M(17, '17-5 Decomposition of Other Esters: The Chugaev Reaction'),
    K('Chugaev Elimination Reaction (Xanthate Ester Pyrolysis)'),
  ],
  // E09
  'elimination/selenoxide': [
    A(10, '10.13.10 Thermal Eliminations'),
    M(17, '17-10 Cleavage of Sulfoxides, Selenoxides, and Sulfones'),
  ],
  // E10
  'elimination/alpha-elimination': [
    C(38, 'Ways to make carbenes'),
    A(10, '10.11 Carbene Additions and Insertions'),
  ],
  // E11
  'elimination/dehalogenation': [
    M(17, '17-20 Elimination of Vicinal Dihalides'),
  ],
  // E12
  'elimination/alkyne-formation': [
    C(17, 'The regioselectivity of E2 eliminations'),
    M(17, '17-11 Dehydrohalogenation of Alkyl Halides'),
  ],
  // R01
  'rearrangement/wagner-meerwein': [
    C(36, 'Carbocations readily rearrange'),
    A(11, '11.5.12 Carbocation Rearrangements'),
    M(18, '18-1 Alkyl Shifts, Aryl Shifts: Wagner-Meerwein and Related Reactions'),
    K('Wagner-Meerwein Rearrangement'),
  ],
  // R02
  'rearrangement/pinacol': [
    C(36, 'The pinacol rearrangement'),
    A(11, '11.8 Migrations to Electrophilic Carbons'),
    M(18, '18-2 The Pinacol Rearrangement'),
    K('Pinacol and Semipinacol Rearrangement'),
  ],
  // R03
  'rearrangement/tiffeneau-demjanov': [
    C(36, 'The pinacol rearrangement'),
    M(18, '18-3 Modification of Ring Size'),
    K('Demjanov and Tiffeneau-Demjanov Rearrangement'),
  ],
  // R04
  'rearrangement/benzilic-acid': [
    C(36, 'The benzilic acid rearrangement'),
    M(18, '18-6 The Benzil-Benzilic Acid Rearrangement'),
    K('Benzilic Acid Rearrangement'),
  ],
  // R05
  'rearrangement/favorskii': [
    C(36, 'The Favorskii rearrangement'),
    A(11, '11.10 The Favorskii Rearrangement and Other Carbanion Rearrangements'),
    M(18, '18-7 The Favorskii Rearrangement'),
    K('Favorskii and Homo-Favorskii Rearrangement'),
  ],
  // R06
  'rearrangement/wolff': [
    C(38, 'Rearrangement reactions'),
    M(18, '18-8 The Arndt-Eistert Synthesis'),
    K('Wolff Rearrangement'),
  ],
  // R07
  'rearrangement/beckmann': [
    C(36, 'The Beckmann rearrangement'),
    A(11, '11.9 Migrations to Electrophilic Heteroatoms'),
    M(18, '18-17 The Beckmann Rearrangement'),
    K('Beckmann Rearrangement'),
  ],
  // R08
  'rearrangement/hofmann-rearrangement': [
    C(38, 'Nitrenes are the nitrogen analogues of carbenes'),
    A(11, '11.9 Migrations to Electrophilic Heteroatoms'),
    M(18, '18-13 The Hofmann Rearrangement'),
    K('Hofmann Rearrangement'),
  ],
  // R09
  'rearrangement/curtius': [
    C(38, 'Nitrenes are the nitrogen analogues of carbenes'),
    M(18, '18-14 The Curtius Rearrangement'),
    K('Curtius Rearrangement'),
  ],
  // R10
  'rearrangement/schmidt': [
    M(18, '18-16 The Schmidt Reaction'),
    K('Schmidt Reaction'),
  ],
  // R11
  'rearrangement/baeyer-villiger': [
    C(36, 'Migration to oxygen: the Baeyer–Villiger reaction'),
    A(11, '11.9 Migrations to Electrophilic Heteroatoms'),
    M(18, '18-19 The Baeyer-Villiger Rearrangement'),
    K('Baeyer-Villiger Oxidation/Rearrangement'),
  ],
  // R12
  'rearrangement/hock': [
    M(18, '18-20 Rearrangement of Hydroperoxides'),
  ],
  // R13
  'rearrangement/fries': [
    M(11, '11-27 The Fries Rearrangement'),
    K('Fries-, Photo-Fries, and Anionic Ortho-Fries Rearrangement'),
  ],
  // R14
  'rearrangement/stevens': [
    M(18, '18-21 The Stevens Rearrangement'),
    K('Stevens Rearrangement'),
  ],
  // R15
  'rearrangement/wittig-12': [
    M(18, '18-22 The Wittig Rearrangement'),
    K('Wittig-[1,2]- and [2,3]-Rearrangement'),
  ],
  // P01
  'pericyclic/diels-alder': [
    C(34, 'General description of the Diels–Alder reaction'),
    A(15, '15.3 Cycloadditions'),
    M(15, '15-56 The Diels-Alder Reaction'),
    K('Diels-Alder Cycloaddition'),
  ],
  // P02
  'pericyclic/diels-alder-regio': [
    C(34, 'Regioselectivity in Diels–Alder reactions'),
    A(15, '15.3 Cycloadditions'),
    M(15, '15-56 The Diels-Alder Reaction'),
  ],
  // P03
  'pericyclic/electrocyclic-4pi': [
    C(35, 'Electrocyclic reactions'),
    A(15, '15.4 Electrocyclic Reactions'),
    M(18, '18-27 Electrocyclic Rearrangements of Cyclobutenes and 1,3-Cyclohexadienes'),
  ],
  // P04
  'pericyclic/electrocyclic-6pi': [
    C(35, 'Electrocyclic reactions'),
    A(15, '15.4 Electrocyclic Reactions'),
    M(18, '18-27 Electrocyclic Rearrangements of Cyclobutenes and 1,3-Cyclohexadienes'),
  ],
  // P05
  'pericyclic/nazarov': [
    C(35, 'Electrocyclic reactions'),
    M(15, '15-20 The Michael Reaction'),
    K('Nazarov Cyclization'),
  ],
  // P06
  'pericyclic/photo-2plus2': [
    C(34, 'Photochemical [2 + 2] cycloadditions'),
    A(16, '16.3.5 Photocycloaddition Reactions'),
    M(15, '15-59 [2 + 2] Cycloadditions'),
  ],
  // P07
  'pericyclic/ketene-2plus2': [
    C(34, 'Thermal [2 + 2] cycloadditions'),
    A(15, '15.3 Cycloadditions'),
    M(15, '15-59 [2 + 2] Cycloadditions'),
  ],
  // P08
  'pericyclic/dipolar-cycloaddition': [
    C(34, 'Making five-membered rings: 1,3-dipolar cycloadditions'),
    A(15, '15.3 Cycloadditions'),
  ],
  // P09
  'pericyclic/cope': [
    C(35, 'The direction of [3,3]-sigmatropic rearrangements'),
    A(15, '15.5 Sigmatropic Rearrangements'),
    M(18, '18-32 The Cope Rearrangement'),
    K('Cope Rearrangement'),
  ],
  // P10
  'pericyclic/claisen': [
    C(35, 'Sigmatropic rearrangements'),
    A(15, '15.5 Sigmatropic Rearrangements'),
    M(18, '18-33 The Claisen Rearrangement'),
    K('Claisen Rearrangement'),
  ],
  // P11
  'pericyclic/sigmatropic-15h': [
    C(35, '[1,5]-Sigmatropic hydrogen shifts'),
    A(15, '15.5 Sigmatropic Rearrangements'),
    M(18, '18-29 [1,j]-Sigmatropic Migrations of Hydrogen'),
  ],
  // P12
  'pericyclic/wittig-23': [
    C(35, '[2,3]-Sigmatropic rearrangements'),
    M(18, '18-35 [2,3]-Sigmatropic Rearrangements'),
    K('Wittig-[1,2]- and [2,3]-Rearrangement'),
  ],
  // P13
  'pericyclic/ene': [
    C(34, 'Other thermal cycloadditions'),
    M(15, '15-19 The Ene Reaction'),
    K('Alder (Ene) Reaction (Hydro-Allyl Addition)'),
  ],
  // P14
  'pericyclic/cheletropic': [
    A(15, '15.6 Cheletropic Reactions'),
  ],
  // O01
  'oxidation/chromium-oxidation': [
    C(9, 'Oxidation of alcohols'),
    A(10, '10.12.5 CrO3 Oxidation—The Jones Reagent'),
    M(19, '19-3 Oxidation of Alcohols to Aldehydes and Ketones'),
    K('Jones Oxidation / Oxidation of Alcohols by Chromium Reagents'),
  ],
  // O02
  'oxidation/swern': [
    C(23, 'Selectivity in oxidation reactions'),
    M(19, '19-3 Oxidation of Alcohols to Aldehydes and Ketones'),
    K('Swern Oxidation'),
  ],
  // O03
  'oxidation/dess-martin': [
    C(23, 'Selectivity in oxidation reactions'),
    M(19, '19-3 Oxidation of Alcohols to Aldehydes and Ketones'),
    K('Dess-Martin Oxidation'),
  ],
  // O04
  'oxidation/epoxidation': [
    C(19, 'Oxidation of alkenes to form epoxides'),
    A(10, '10.7 Epoxidation'),
    M(15, '15-46 Epoxidation (Addition of Oxygen, Oxygen)'),
    K('Prilezhaev Reaction'),
  ],
  // O05
  'oxidation/sharpless-epoxidation': [
    C(41, 'Asymmetric catalysis'),
    M(15, '15-46 Epoxidation (Addition of Oxygen, Oxygen)'),
    K('Sharpless Asymmetric Epoxidation'),
  ],
  // O06
  'oxidation/osmium-dihydroxylation': [
    C(19, 'Adding two hydroxyl groups: dihydroxylation'),
    M(15, '15-44 Dihydroxylation and Dialkoxylation (Addition of Oxygen, Oxygen)'),
  ],
  // O07
  'oxidation/permanganate': [
    M(15, '15-44 Dihydroxylation and Dialkoxylation (Addition of Oxygen, Oxygen)'),
  ],
  // O08
  'oxidation/ozonolysis': [
    C(19, 'Breaking a double bond completely: periodate cleavage and ozonolysis'),
    M(19, '19-9 Ozonolysis'),
  ],
  // O09
  'oxidation/wacker': [
    C(40, 'Alkenes coordinated to palladium(II) are attacked by nucleophiles'),
    A(12, '12.3.5 Olefin Oxidation—The Wacker Process'),
    H(16, '16.6 Oxidative Functionalization of Olefins'),
    M(19, '19-25 Oxidation of Alkenes to Aldehydes and Ketones'),
    K('Wacker Oxidation'),
  ],
  // O10
  'oxidation/periodate': [
    C(19, 'Breaking a double bond completely: periodate cleavage and ozonolysis'),
    M(19, '19-7 Oxidative Cleavage of Glycols and Related Compounds'),
  ],
  // O11
  'oxidation/riley': [
    C(35, '[1,5]-Sigmatropic hydrogen shifts'),
    M(19, '19-14 Hydroxylation at an Aliphatic Carbon'),
    K('Riley Selenium Dioxide Oxidation'),
  ],
  // O12
  'oxidation/benzylic-oxidation': [
    M(19, '19-11 Oxidation of Aromatic Side Chains'),
  ],
  // D01
  'reduction/nabh4': [
    C(23, 'Reduction of carbonyl groups'),
    M(19, '19-40 Reduction of Aldehydes and Ketones to Alcohols'),
    K('Luche Reduction'),
  ],
  // D02
  'reduction/lialh4': [
    C(23, 'Reduction of carbonyl groups'),
    M(19, '19-42 Reduction of Carboxylic Acid Derivatives'),
  ],
  // D03
  'reduction/dibal': [
    C(23, 'Reduction of carbonyl groups'),
    M(19, '19-44 Reduction of Carboxylic Acids, Esters, and Anhydrides to Aldehydes'),
  ],
  // D04
  'reduction/stereoselective-hydride': [
    C(32, 'Stereochemical control in six-membered rings'),
  ],
  // D05
  'reduction/catalytic-hydrogenation': [
    C(23, 'Hydrogen as a reducing agent: catalytic hydrogenation'),
    M(19, '19-34 Hydrogenation of Double and Triple Bonds'),
  ],
  // D06
  'reduction/lindlar': [
    C(23, 'Hydrogen as a reducing agent: catalytic hydrogenation'),
    M(19, '19-34 Hydrogenation of Double and Triple Bonds'),
  ],
  // D07
  'reduction/dissolving-metal-alkyne': [
    C(23, 'Dissolving metal reductions'),
    M(19, '19-35 Other Reductions of Double and Triple Bonds'),
  ],
  // D08
  'reduction/birch': [
    C(23, 'Dissolving metal reductions'),
    M(19, '19-36 Reduction of Aromatic Rings'),
    K('Birch Reduction'),
  ],
  // D09
  'reduction/clemmensen': [
    C(23, 'Getting rid of functional groups'),
    M(19, '19-66 Reduction of Carbonyl to Methylene in Aldehydes and Ketones: Hydrogenolysis'),
    K('Clemmensen Reduction'),
  ],
  // D10
  'reduction/wolff-kishner': [
    C(23, 'Getting rid of functional groups'),
    M(19, '19-66 Reduction of Carbonyl to Methylene in Aldehydes and Ketones: Hydrogenolysis'),
    K('Wolff-Kishner Reduction'),
  ],
  // D11
  'reduction/mpv-oppenauer': [
    M(19, '19-40 Reduction of Aldehydes and Ketones to Alcohols'),
    K('Meerwein-Ponndorf-Verley Reduction'),
  ],
  // D12
  'reduction/cbs': [
    C(41, 'Asymmetric catalysis'),
    M(19, '19-40 Reduction of Aldehydes and Ketones to Alcohols'),
    K('Corey-Bakshi-Shibata Reduction (CBS Reduction)'),
  ],
  // D13
  'reduction/reductive-amination': [
    C(11, 'Imines are the nitrogen analogues of carbonyl compounds'),
    M(16, '16-15 Reductive Alkylation of Ammonia or Amines: Reductive Amination or Reductive Amidation'),
  ],
  // C01
  'carbonyl/enolate-control': [
    C(25, 'Ketone alkylation poses a problem in regioselectivity'),
    A(11, '11.1.4 Kinetic vs. Thermodynamic Control in Enolate and Enol Formation'),
  ],
  // C02
  'carbonyl/enolate-c-o-alkylation': [
    C(25, 'Alkylations of lithium enolates'),
    A(11, '11.3 α-Alkylations'),
    M(10, '10.G.vii Ambident (Bidentant) Nucleophiles: Regioselectivity'),
  ],
  // C03
  'carbonyl/aldol': [
    C(26, 'The aldol reaction'),
    A(11, '11.4 The Aldol Reaction'),
    M(16, '16-34 The Aldol Condensation'),
    K('Aldol Reaction'),
  ],
  // C04
  'carbonyl/claisen-schmidt': [
    C(26, 'Cross-condensations'),
    M(16, '16-34 The Aldol Condensation'),
  ],
  // C05
  'carbonyl/zimmerman-traxler': [
    C(33, 'Aldol reactions can be stereoselective'),
    A(11, '11.4 The Aldol Reaction'),
    M(16, '16-34 The Aldol Condensation'),
  ],
  // C06
  'carbonyl/claisen-condensation': [
    C(26, 'Acylation at carbon'),
    M(16, '16-81 Acylation of Carboxylic Esters by Carboxylic Esters: The Claisen and Dieckmann Condensation'),
    K('Claisen Condensation / Claisen Reaction'),
  ],
  // C07
  'carbonyl/dieckmann': [
    M(16, '16-81 Acylation of Carboxylic Esters by Carboxylic Esters: The Claisen and Dieckmann Condensation'),
    K('Dieckmann Condensation'),
  ],
  // C08
  'carbonyl/malonic-acetoacetic': [
    C(25, 'Alkylation of β-dicarbonyl compounds'),
    M(10, '10-67 Alkylation and Arylation at a Carbon Bearing an Active Hydrogen'),
    K('Malonic Ester Synthesis'),
    K('Acetoacetic Ester Synthesis'),
  ],
  // C09
  'carbonyl/knoevenagel': [
    C(26, 'Specific enol equivalents can be used to control aldol reactions'),
    M(16, '16-38 The Knoevenagel Reaction'),
    K('Knoevenagel Condensation'),
  ],
  // C10
  'carbonyl/mannich': [
    C(26, 'Cross-condensations'),
    M(16, '16-17 The Mannich Reaction'),
    K('Mannich Reaction'),
  ],
  // C11
  'carbonyl/robinson': [
    C(26, 'Intramolecular aldol reactions'),
    K('Robinson Annulation'),
  ],
  // C12
  'carbonyl/wittig': [
    C(27, 'Perhaps the most important way of making alkenes—the Wittig reaction'),
    M(16, '16-44 The Wittig Reaction'),
    K('Wittig Reaction'),
  ],
  // C13
  'carbonyl/hwe': [
    C(27, 'Perhaps the most important way of making alkenes—the Wittig reaction'),
    M(16, '16-44 The Wittig Reaction'),
    K('Horner-Wadsworth-Emmons Olefination'),
  ],
  // C14
  'carbonyl/stork-enamine': [
    C(25, 'Using specific enol equivalents to alkylate aldehydes and ketones'),
    M(10, '10-69 The Stork Enamine Reaction'),
    K('Stork Enamine Synthesis'),
  ],
  // C15
  'carbonyl/cannizzaro': [
    C(39, 'Determining reaction mechanisms: the Cannizzaro reaction'),
    M(19, '19-85 The Cannizzaro Reaction'),
    K('Cannizzaro Reaction'),
  ],
  // C16
  'carbonyl/benzoin': [
    M(16, '16-54 The Benzoin Condensation'),
    K('Benzoin and Retro-Benzoin Condensation'),
  ],
  // X01
  'radical/radical-cyclization': [
    A(10, '10.9.4 Baldwin\'s Rules'),
    M(15, '15-26 Radical Cyclization'),
  ],
  // X02
  'radical/barton-mccombie': [
    M(19, '19-64 Hydrogenolysis of Esters (Barton-McCombie Reaction)'),
    K('Barton-McCombie Radical Deoxygenation Reaction'),
  ],
  // X03
  'radical/barton-decarboxylation': [
    M(14, '14-24 The Hunsdiecker Reaction'),
    K('Barton Radical Decarboxylation Reaction'),
  ],
  // X04
  'radical/kolbe': [
    M(14, '14-23 Decarboxylative Dimerization. The Kolbe Reaction'),
  ],
  // X05
  'radical/pinacol-coupling': [
    C(37, 'Radical–radical reactions'),
    M(19, '19-80 Bimolecular Reduction of Aldehydes and Ketones to 1,2-Diols and Imines to 1,2-Diamines'),
  ],
  // X06
  'radical/acyloin': [
    C(37, 'Radical–radical reactions'),
    M(19, '19-82 Acyloin Ester Condensation'),
    K('Acyloin Condensation'),
  ],
  // X07
  'radical/autoxidation': [
    A(11, '11.7.4 Autoxidation: Addition of O2 into C-H Bonds'),
    M(14, '14-6 Formation of Hydroperoxides'),
  ],
  // X08
  'radical/hlf': [
    M(18, '18-40 The Hofmann-Löffler and Related Reactions'),
    K('Hofmann-Löffler-Freytag Reaction (Remote Functionalization)'),
  ],
  // M01
  'organometallic/grignard': [
    C(9, 'Using organometallics to make organic molecules'),
    A(10, '10.8 Nucleophilic Additions to Carbonyl Compounds'),
    M(16, '16-22 The Addition of Grignard or Organolithium Reagents to Aldehydes and Ketones'),
    K('Grignard Reaction'),
  ],
  // M02
  'organometallic/organolithium': [
    C(9, 'Making organometallics'),
    M(16, '16-22 The Addition of Grignard or Organolithium Reagents to Aldehydes and Ketones'),
  ],
  // M03
  'organometallic/gilman': [
    C(22, 'Summary: factors controlling conjugate addition'),
    M(15, '15-21 Conjugate Addition of Organocuprates and Other Organometallic Compounds'),
  ],
  // M04
  'organometallic/suzuki': [
    C(40, 'Cross-coupling of organometallics and halides'),
    A(12, '12.3.6 Palladium Coupling Reactions'),
    H(19, '19.2 The Classes of C-C Bond-Forming Coupling Reactions'),
    K('Suzuki Cross-Coupling (Suzuki-Miyaura Cross-Coupling)'),
  ],
  // M05
  'organometallic/sonogashira': [
    C(40, 'Cross-coupling of organometallics and halides'),
    H(19, '19.2 The Classes of C-C Bond-Forming Coupling Reactions'),
    M(13, '13-14 Aryl-Alkyne Coupling Reactions'),
    K('Sonogashira Cross-Coupling'),
  ],
  // M06
  'organometallic/heck': [
    C(40, 'The Heck reaction couples together an organic halide or triflate and an alkene'),
    H(19, '19.2 The Classes of C-C Bond-Forming Coupling Reactions'),
    M(13, '13-13 Aryl-Alkene Coupling: The Heck Reaction'),
    K('Heck Reaction'),
  ],
  // M07
  'organometallic/buchwald-hartwig': [
    C(40, 'Palladium-catalysed amination of aromatic rings'),
    H(19, '19.6 Cross-Coupling Reactions that Form Carbon-Heteroatom Bonds'),
    K('Buchwald-Hartwig Cross-Coupling'),
  ],
  // M08
  'organometallic/metathesis': [
    C(38, 'Alkene metathesis'),
    A(12, '12.3.8 Olefin Metathesis'),
    H(21, '21.2 Olefin Metathesis'),
    M(18, '18-37 Metathesis of Alkenes (Alkene or Olefin Metathesis)'),
    K('Alkene (Olefin) Metathesis'),
  ],
  // M09
  'organometallic/wilkinson': [
    H(15, '15.3 Selected Examples of Achiral Homogeneous Hydrogenation Catalysis'),
    M(19, '19-34 Hydrogenation of Double and Triple Bonds'),
  ],
  // M10
  'organometallic/noyori': [
    C(41, 'Asymmetric catalysis'),
    H(15, '15.7 Examples of Asymmetric Hydrogenation and Transfer Hydrogenation'),
    K('Noyori Asymmetric Hydrogenation'),
  ],
  // M11
  'organometallic/tsuji-trost': [
    C(40, 'Allylic electrophiles are activated by palladium(0)'),
    A(12, '12.3.7 Allylic Alkylation'),
    H(20, '20.1 Overview'),
    K('Tsuji-Trost Reaction / Allylation'),
  ],
  // M12
  'organometallic/hydroformylation': [
    A(12, '12.3.3 Hydroformylation'),
    H(17, '17.3 Hydroformylation of Olefins'),
    M(15, '15-33 Hydroformylation'),
  ],
  // M13
  'organometallic/reformatsky': [
    M(16, '16-27 The Reformatsky Reaction'),
    K('Reformatsky Reaction'),
  ],
  // M14
  'organometallic/monsanto': [
    A(12, '12.3.2 The Monsanto Acetic Acid Synthesis'),
    H(17, '17.2 Catalytic Carbonylation to form Acetic Acid and Anhydride'),
  ],
};

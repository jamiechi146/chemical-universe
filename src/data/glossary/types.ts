// Glossary term (content, CC BY 4.0), see docs/spec/glossary.md. Chinese and English are required;
// Japanese and Finnish carry their source, and are marked unverified (shown as "to be verified") until
// checked against a terminology standard.
export interface Rendering {
  text: string;
  /** where the rendering comes from (terminology standard, society publication, ...) */
  source: string;
  verified: boolean;
}

export interface Term {
  /** unique across all subjects */
  id: string;
  subject: string;
  zh: string;
  en: string;
  ja: Rendering;
  fi: Rendering;
  /** one-sentence definition (Chinese) */
  def: string;
  /** synonyms and abbreviations (any language) */
  synonyms: string[];
  /** related items: "<subject>/<module>/<item>" */
  related: string[];
}

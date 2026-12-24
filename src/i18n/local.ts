// Interface strings that belong to one visualization type: kept beside it, so that types can be added independently.
// The type makes every string exist in all four languages.
import { lang } from './index.ts';

type L = 'zh' | 'en' | 'ja' | 'fi';

/** lookup in the current interface language; {x} is replaced by vars.x */
export function dict<K extends string>(T: Record<L, Record<K, string>>): (k: K, vars?: Record<string, string | number>) => string {
  return (k, vars = {}) => T[lang() as L][k].replace(/\{(\w+)\}/g, (m, v: string) => (v in vars ? String(vars[v]) : m));
}

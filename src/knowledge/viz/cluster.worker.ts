// Web Worker around the extended Hückel calculation of a borane cage (cluster.ts).
import { cageLevels, type DrawnAtom } from '../cluster.ts';

self.onmessage = (ev: MessageEvent<{ key: string; atoms: DrawnAtom[] }>) => {
  (self as unknown as Worker).postMessage({ key: ev.data.key, levels: cageLevels(ev.data.atoms) });
};

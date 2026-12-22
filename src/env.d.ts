/// <reference types="vite/client" />
// Markdown notes rendered at build time by scripts/notes/vite-plugin.ts
declare module '*.md?note' {
  const note: { html: string; headings: { level: number; text: string; id: string }[]; issues: string[] };
  export default note;
}
// Open-data files written at build time by scripts/export/vite-plugin.ts
declare module 'virtual:open-data' {
  const openData: {
    format: string;
    /** the packages; base64 only in the single-file build, which has no files beside it */
    packages: { name: string; licence: string; size: number; base64?: string }[];
    sets: { id: string; zh: string; en: string; licence: string; rows: number }[];
    /** every dataset is also a separate file under open-data/ */
    separate: boolean;
  };
  export default openData;
}

/// <reference types="vite/client" />
// Markdown notes rendered at build time by scripts/notes/vite-plugin.ts
declare module '*.md?note' {
  const note: { html: string; headings: { level: number; text: string; id: string }[]; issues: string[] };
  export default note;
}

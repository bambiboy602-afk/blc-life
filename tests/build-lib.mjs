// Bundles the app's pure integration modules (src/lib) for Node tests. Not part of the app build.
import { build } from 'esbuild';
import fs from 'node:fs';
fs.mkdirSync('.build', { recursive: true });
fs.writeFileSync('.build/entry.ts', [
  "export * from '../../src/lib/exports';",
  "export * from '../../src/lib/drive';",
  "export * from '../../src/lib/calendar';",
  "export * from '../../src/lib/gemini';",
  "export { buildDemoData } from '../../src/lib/demo';",
  "export { COMMAND_CENTER } from '../../src/lib/config';",
].join('\n'));
await build({ entryPoints: ['.build/entry.ts'], bundle: true, format: 'esm', platform: 'node', outfile: '.build/lib.mjs', logLevel: 'warning' });
console.log('built .build/lib.mjs');

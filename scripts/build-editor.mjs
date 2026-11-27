import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const result = await build({
  entryPoints: [join(root, 'scripts', 'editor-entry.js')],
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
  logLevel: 'info',
});

const bundle = result.outputFiles[0].text;
const template = await readFile(join(root, 'assets', 'editor', 'template.html'), 'utf8');
const html = template.replace('/*__BUNDLE__*/', () => bundle);

const outDir = join(root, 'assets', 'editor');
await mkdir(outDir, { recursive: true });
const outFile = join(outDir, 'editor.html');
await writeFile(outFile, html, 'utf8');

console.log(`editor.html: ${(html.length / 1024).toFixed(0)} KB`);

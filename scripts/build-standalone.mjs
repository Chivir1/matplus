// Build an interactive, single-file preview without a server or external assets.
// Usage: npm run build:standalone -- [output-file]
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(process.argv[2] || join(root, 'MaT-plus-interactive-preview.html'));
const temporary = await mkdtemp(join(root, '.standalone-build-'));

try {
  await build({
    root,
    configFile: false,
    base: './',
    plugins: [react()],
    logLevel: 'warn',
    build: {
      outDir: temporary,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 2_000_000,
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });

  let html = await readFile(join(temporary, 'index.html'), 'utf8');
  const script = html.match(/<script\s+type="module"\s+crossorigin\s+src="([^"]+)"><\/script>/);
  const stylesheet = html.match(/<link\s+rel="stylesheet"\s+crossorigin\s+href="([^"]+)">/);
  if (!script || !stylesheet) throw new Error('Could not locate the built JavaScript and stylesheet.');

  const js = await readFile(resolve(temporary, script[1]), 'utf8');
  const css = await readFile(resolve(temporary, stylesheet[1]), 'utf8');
  const icon = await readFile(join(root, 'public', 'matplus-mark.svg'));
  // The preview must load in a network-free viewer: fonts must be data URLs.
  if ([...css.matchAll(/url\(\s*["']?([^"')\s]+)/g)].some(match => !match[1].startsWith('data:'))) {
    throw new Error('The standalone stylesheet contains an external asset.');
  }
  // Callback replacements preserve literal `$&` and `$'` sequences in bundles.
  html = html.replace(script[0], () => `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`);
  html = html.replace(stylesheet[0], () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`);
  html = html.replace(/href="\.\/matplus-mark\.svg"/, `href="data:image/svg+xml;base64,${icon.toString('base64')}"`);
  await writeFile(target, html);
  console.log(`Interactive preview written to ${target}`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}

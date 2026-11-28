import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('standalone preview embeds its assets and contains valid JavaScript', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'matplus-test-'));
  try {
    const htmlPath = join(temporary, 'preview.html');
    execFileSync(process.execPath, ['scripts/build-standalone.mjs', htmlPath], {
      cwd: root, timeout: 60_000, stdio: 'pipe',
    });
    const html = readFileSync(htmlPath, 'utf8');
    const scripts = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length, 1, 'Expected one self-contained module');
    assert.equal((html.match(/<\/script/gi) || []).length, 1, 'Unexpected unescaped script end');
    assert.doesNotMatch(html, /<script[^>]+\bsrc=/i);
    assert.match(html, /data:font\/woff2;base64,/);
    assert.match(html, /data:image\/svg\+xml;base64,/);
    const jsPath = join(temporary, 'bundle.mjs');
    writeFileSync(jsPath, scripts[0][1]);
    execFileSync(process.execPath, ['--check', jsPath], { timeout: 30_000, stdio: 'pipe' });
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});

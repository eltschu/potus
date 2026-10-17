import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { stageDesktop } from './package.mjs';
import security from '../../electron/security.cjs';
test('player package excludes keys, sources, tooling, and source maps', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'desktop-test-'));
  const destination = path.join(root, 'stage');
  try {
    for (const dir of ['dist/assets', 'electron', 'public', 'src']) await mkdir(path.join(root, dir), { recursive: true });
    for (const [file, contents] of Object.entries({
      'package.json': JSON.stringify({ name: 'oval-office', version: '0.1.0', devDependencies: { tooling: '*' }, scripts: { dev: 'anything' } }),
      'dist/index.html': '<html></html>', 'dist/assets/app.js': 'app', 'dist/assets/app.js.map': 'source',
      'electron/main.cjs': 'runtime', 'public/favicon.ico': 'icon', '.env': 'PRIVATE_KEY=test', 'src/App.tsx': 'source',
    })) await writeFile(path.join(root, file), contents);
    await stageDesktop(root, destination);
    assert.deepEqual((await readdir(destination)).sort(), ['dist', 'electron', 'package.json', 'public']);
    assert.deepEqual(await readdir(path.join(destination, 'dist/assets')), ['app.js']);
    const packaged = JSON.parse(await readFile(path.join(destination, 'package.json'), 'utf8'));
    assert.equal(packaged.main, 'electron/main.cjs');
    assert.equal(packaged.version, '0.1.0');
    assert.equal(packaged.devDependencies, undefined);
    assert.equal(packaged.scripts, undefined);
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('desktop IPC rejects websites and other local files', () => {
  const entry = path.resolve('game/dist/index.html');
  assert.equal(security.isTrustedRenderer(`${pathToFileURL(entry).href}#/campaigns`, entry), true);
  assert.equal(security.isTrustedRenderer('https://example.com', entry), false);
  assert.equal(security.isTrustedRenderer(pathToFileURL(path.resolve('other/index.html')).href, entry), false);
});
test('external links reject executable protocols and credentials', () => {
  assert.equal(security.isSafeExternalUrl('https://itch.io'), true);
  assert.equal(security.isSafeExternalUrl('file:///tmp/run.exe'), false);
  assert.equal(security.isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(security.isSafeExternalUrl('https://user:password@example.com'), false);
});
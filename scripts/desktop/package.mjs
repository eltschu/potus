import { cp, mkdir, readFile, writeFile, mkdtemp, rm, access } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

// Stage runtime files only: never ship environment files, source, or tooling.
export async function stageDesktop(root, destination) {
  const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  await access(path.join(root, 'dist/index.html'));
  await mkdir(destination, { recursive: true });
  await cp(path.join(root, 'dist'), path.join(destination, 'dist'), { recursive: true, filter: source => !source.endsWith('.map') });
  await cp(path.join(root, 'electron'), path.join(destination, 'electron'), { recursive: true });
  await mkdir(path.join(destination, 'public'), { recursive: true });
  await cp(path.join(root, 'public/favicon.ico'), path.join(destination, 'public/favicon.ico'));
  await writeFile(path.join(destination, 'package.json'), JSON.stringify({ name: manifest.name, productName: 'Oval Office', version: manifest.version, private: true, main: 'electron/main.cjs', author: 'Oval Office' }, null, 2));
  return manifest;
}
async function main() {
  const root = process.cwd();
  const stage = await mkdtemp(path.join(os.tmpdir(), 'oval-office-desktop-'));
  try {
    console.log('Oval Office packaging script (rev 3)');
    const manifest = await stageDesktop(root, stage);
    const packagerModule = await import('@electron/packager');
    const packager = [packagerModule.packager, packagerModule.default?.packager, packagerModule.default].find(candidate => typeof candidate === 'function');
    if (!packager) throw new Error(`Could not load @electron/packager (exports: ${Object.keys(packagerModule).join(', ') || 'none'})`);
    const electronManifest = JSON.parse(await readFile(path.join(root, 'node_modules/electron/package.json'), 'utf8'));
    const outputs = await packager({ dir: stage, name: 'Oval Office', platform: 'win32', arch: 'x64', electronVersion: electronManifest.version, appVersion: manifest.version, out: path.join(root, 'electron-release'), overwrite: true, asar: true, prune: false, icon: path.join(root, 'public/favicon.ico'), executableName: 'Oval Office' });
    console.log(`Windows package ready: ${outputs.join(', ')}`);
  } finally { await rm(stage, { recursive: true, force: true }); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
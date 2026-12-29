import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const releaseDir = path.join(rootDir, 'release');
const zipPath = path.join(releaseDir, 'sector-zero-release.zip');

function main() {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(releaseDir, { recursive: true });
  fs.rmSync(zipPath, { force: true });

  console.log('[release:zip] Running clean production build...');
  execFileSync('npm', ['run', 'build'], { cwd: rootDir, stdio: 'inherit' });

  const distIndex = path.join(distDir, 'index.html');
  if (!fs.existsSync(distIndex)) {
    throw new Error('Build output missing dist/index.html');
  }

  console.log('[release:zip] Archiving contents of dist/ into release/sector-zero-release.zip...');
  execFileSync('zip', ['-r', '-q', '-X', zipPath, '.'], { cwd: distDir, stdio: 'inherit' });

  const entries = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!entries.includes('index.html')) {
    throw new Error('Archive validation failed: index.html is not at the root of the zip!');
  }

  const stat = fs.statSync(zipPath);
  const sizeMb = (stat.size / (1024 * 1024)).toFixed(2);
  console.log(
    `[release:zip] OK: ${path.relative(rootDir, zipPath)} (${sizeMb} MB, ${entries.length} entries, index.html at root)`
  );
}

main();

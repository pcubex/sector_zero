import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'release/screenshots');
const PORT = 4179;
const BASE_URL = `http://127.0.0.1:${PORT}/`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch (_err) {
      // Wait and retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not start within ${timeoutMs}ms`);
}

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch (_err) {
    return null;
  }
}

async function main() {
  const pw = await loadPlaywright();
  if (!pw) {
    console.log(
      '[release:screenshots] Playwright is not installed locally. To capture 1920x1080 screenshots, install it as a dev tool (e.g. `npm i -D playwright && npx playwright install chromium`) and re-run `npm run release:screenshots`.'
    );
    return;
  }

  fs.mkdirSync(outDir, { recursive: true });
  const distIndex = path.join(rootDir, 'dist/index.html');
  if (!fs.existsSync(distIndex)) {
    throw new Error('dist/index.html not found. Run `npm run build` first.');
  }

  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
    cwd: rootDir,
    stdio: 'ignore',
  });

  let browser;
  try {
    await waitForServer(BASE_URL);
    browser = await pw.chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    // 1. Main Menu Hub
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('#menu-screen.visible', { timeout: 10000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, '01-main-menu.png') });

    // 2. Classic TD (Terrain 2.0 + Barricades)
    await page.goto(`${BASE_URL}?mode=classic&sector=C7`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#game-canvas', { timeout: 10000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(outDir, '02-classic-terrain-barricades.png') });

    // 3. Labyrinth (Maze Draft)
    await page.goto(`${BASE_URL}?mode=maze&sector=1`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#game-canvas', { timeout: 10000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(outDir, '03-maze-labyrinth.png') });

    // 4. Codex / Synergies
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.click('#hub-tab-codex');
    await page.waitForTimeout(350);
    const synTab = page.locator('[data-codex-tab="synergies"]');
    if (await synTab.count()) {
      await synTab.click();
      await page.waitForTimeout(250);
    }
    await page.screenshot({ path: path.join(outDir, '04-codex-synergies.png') });

    // 5. Contracts / Achievements
    await page.click('#hub-tab-contracts');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(outDir, '05-contracts-achievements.png') });

    console.log(`[release:screenshots] Saved 5 screenshots (1920x1080) to ${path.relative(rootDir, outDir)}`);
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('[release:screenshots] Failed:', err.message);
  process.exitCode = 1;
});

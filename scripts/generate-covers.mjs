import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = path.join(rootDir, 'public/assets/images/hero_banner.webp');
const outDir = path.join(rootDir, 'release/covers');

const TARGETS = [
  { file: 'itch-cover-630x500.png', w: 630, h: 500, cx: 0.48, cy: 0.55 },
  { file: 'itch-banner-960x250.png', w: 960, h: 250, cx: 0.5, cy: 0.52 },
  { file: 'crazygames-landscape-1920x1080.png', w: 1920, h: 1080, cx: 0.5, cy: 0.5 },
  { file: 'crazygames-square-800x800.png', w: 800, h: 800, cx: 0.48, cy: 0.58 },
  { file: 'crazygames-portrait-600x800.png', w: 600, h: 800, cx: 0.47, cy: 0.6 },
];

function hasPythonPillow() {
  const res = spawnSync('python3', ['-c', 'import PIL'], { stdio: 'ignore' });
  return res.status === 0;
}

function hasFfmpeg() {
  const res = spawnSync('which', ['ffmpeg'], { stdio: 'ignore' });
  return res.status === 0;
}

function generateWithPillow() {
  const py = `
import json, os, sys
from PIL import Image, ImageOps

src_path, out_dir, targets_json = sys.argv[1], sys.argv[2], sys.argv[3]
targets = json.loads(targets_json)
img = Image.open(src_path).convert("RGB")
print(f"[release:covers] Source {os.path.basename(src_path)}: {img.size[0]}x{img.size[1]}")

for t in targets:
    out_path = os.path.join(out_dir, t["file"])
    fitted = ImageOps.fit(
        img,
        (t["w"], t["h"]),
        method=Image.Resampling.LANCZOS,
        centering=(t["cx"], t["cy"]),
    )
    fitted.save(out_path, format="PNG", optimize=True)
    print(f"[release:covers] Generated {t['file']} ({fitted.size[0]}x{fitted.size[1]})")
`;
  execFileSync('python3', ['-c', py, srcPath, outDir, JSON.stringify(TARGETS)], {
    stdio: 'inherit',
  });
}

function generateWithFfmpeg() {
  for (const t of TARGETS) {
    const outPath = path.join(outDir, t.file);
    const vf = `scale=${t.w}:${t.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${t.w}:${t.h}:(in_w-${t.w})*${t.cx}:(in_h-${t.h})*${t.cy}`;
    execFileSync('ffmpeg', ['-y', '-i', srcPath, '-vf', vf, '-frames:v', '1', outPath], {
      stdio: 'inherit',
    });
    console.log(`[release:covers] Generated ${t.file} (${t.w}x${t.h}) via ffmpeg`);
  }
}

function main() {
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing source banner: ${srcPath}`);
  }
  fs.mkdirSync(outDir, { recursive: true });

  if (hasPythonPillow()) {
    generateWithPillow();
    return;
  }
  if (hasFfmpeg()) {
    generateWithFfmpeg();
    return;
  }
  throw new Error('Neither Python Pillow nor ffmpeg is available in this environment.');
}

main();

import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function getAvailableAudioFiles(): string[] {
  try {
    const audioDir = path.resolve(import.meta.dirname, 'public/assets/audio');
    return fs.readdirSync(audioDir).filter((f) => !f.startsWith('.'));
  } catch (_err) {
    return [];
  }
}

function hasHeroBanner(): boolean {
  try {
    return fs.existsSync(path.resolve(import.meta.dirname, 'public/assets/images/hero_banner.webp'));
  } catch (_err) {
    return false;
  }
}

export default defineConfig(() => {
  return {
    // Relative base so the build works from any sub-path (GitHub Pages, etc.).
    base: './',
    define: {
      __AVAILABLE_AUDIO_FILES__: JSON.stringify(getAvailableAudioFiles()),
      __HAS_HERO_BANNER__: JSON.stringify(hasHeroBanner()),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

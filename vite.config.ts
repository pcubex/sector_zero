import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function getAvailableAudioFiles(): string[] {
  try {
    const dir = path.resolve(import.meta.dirname, 'public/assets/audio');
    return fs.readdirSync(dir).filter((f) => !f.startsWith('.'));
  } catch (_err) {
    return [];
  }
}

export default defineConfig(() => {
  return {
    // Relative base so the build works from any sub-path (GitHub Pages, etc.).
    base: './',
    define: {
      __AVAILABLE_AUDIO_FILES__: JSON.stringify(getAvailableAudioFiles()),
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

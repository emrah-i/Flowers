import { readFile } from 'node:fs/promises';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import solid from 'vite-plugin-solid';
import { problems } from './src/shared/availability';

/** Stops the build when a choice in availability.json is misspelled or missing, before it can reach the site. */
const checkAvailability = (): Plugin => ({
  name: 'check-availability', apply: 'build',
  async buildStart() {
    const text = await readFile(new URL('./src/content/availability.json', import.meta.url), 'utf8');
    let found: string[];
    try { found = problems(JSON.parse(text)); } catch { found = ['It isn’t valid JSON. Look for a missing comma or quote.']; }
    if (found.length) this.error(`Fix src/content/availability.json:\n- ${found.join('\n- ')}`);
  },
});

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [checkAvailability(), solid({ ssr: true }), tailwindcss()],
  build: {
    outDir: `dist/${isSsrBuild ? 'server' : 'client'}`,
    target: 'es2022',
    copyPublicDir: !isSsrBuild,
    // Keep fonts as cacheable files so they can be preloaded.
    assetsInlineLimit: 0,
  },
  server: { proxy: { '/api': 'http://127.0.0.1:8801' } },
}));

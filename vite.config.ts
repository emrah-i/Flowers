import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [solid({ ssr: true }), tailwindcss()],
  build: {
    outDir: `dist/${isSsrBuild ? 'server' : 'client'}`,
    target: 'es2022',
    copyPublicDir: !isSsrBuild,
    // Keep fonts as cacheable files so they can be preloaded.
    assetsInlineLimit: 0,
  },
  server: { proxy: { '/api': 'http://127.0.0.1:8801' } },
}));

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { planetAppPlugin } from './scripts/pwa.ts';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// A test page for claude.ai is the whole app in one file (scripts/claude-page.mjs sets ONE_FILE): pictures go
// inside the script as data and the scene of each place inside it too, nothing is fetched.
const oneFile = process.env.ONE_FILE === '1';

export default defineConfig({
  root: here('src'),
  // public/ holds what the host needs beside the app: _headers for Cloudflare. The one-file page takes none of it.
  publicDir: oneFile ? false : here('public'),
  // The built app can be installed and works without internet; the one-file test page is neither.
  plugins: oneFile ? [] : [planetAppPlugin(here('.'), { name: 'way1ong Planet', shortName: 'Planet', description: 'A 3D globe of the Earth and its landmarks: fly to a place and around it. No ads, no tracking; works without internet.', lang: 'en' })],
  base: './',
  build: {
    outDir: oneFile ? here('node_modules/.cache/way1ong-claude') : here('dist'),
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    assetsInlineLimit: oneFile ? 100_000_000 : 0,
    chunkSizeWarningLimit: 1500,
    rollupOptions: oneFile ? { output: { inlineDynamicImports: true } } : {},
  },
  test: {
    root: here('.'),
    include: ['src/**/*.test.ts'],
  },
});

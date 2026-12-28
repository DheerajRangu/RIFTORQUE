import { defineConfig } from 'vite'

// The WebView build never selects the full car, full commuters or night probe.
// Exclude those payloads altogether from the mobile offline document.
export default defineConfig(({ mode }) => ({
  // Avoid scanning large offline exports and capture galleries as app entries.
  optimizeDeps: { entries: ['index.html'] },
  plugins:
    mode === 'android'
      ? [
          {
            name: 'android-assets',
            enforce: 'pre',
            transform(code, id) {
              if (id.endsWith('/src/rt017.ts')) return code.replace('rt017.glb?', 'rt017-lite.glb?')
              if (id.endsWith('/src/commuters.ts')) return code.replaceAll('.glb?', '-lite.glb?')
              if (id.endsWith('/src/kasumi-showcase.ts'))
                return code
                  .replace(/^import night from .*$/m, "const night = ''")
                  .replace('if (!mobile)\n          new HDRLoader()', 'if (night) new HDRLoader()')
            },
          },
        ]
      : [],
  build: { rolldownOptions: { output: { codeSplitting: false } } },
}))

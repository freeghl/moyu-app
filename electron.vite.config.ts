import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin(), {
      name: 'bundled-release-notes',
      async generateBundle() {
        try {
          const { allReleaseNotes } = await import('./scripts/release-notes.mjs')
          const entries = allReleaseNotes()
          this.emitFile({ type: 'asset', fileName: 'release-notes.json', source: JSON.stringify(entries) })
        } catch {
          this.emitFile({ type: 'asset', fileName: 'release-notes.json', source: '[]' })
        }
      }
    }],
    resolve: {
      alias: {
        '@shared': resolve('src/shared')
      }
    },
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/main/index.ts'),
          meetingWorker: resolve('src/main/workers/meetingWorker.ts')
        }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()]
  },
  renderer: {
    root: './src/renderer',
    server: {
      port: 9999,
      host: '127.0.0.1'
    },
    resolve: {
      alias: {
        '@': resolve('src/renderer/src'),
        '@shared': resolve('src/shared')
      }
    },
    plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'webview' } } }), tailwindcss()]
  }
})

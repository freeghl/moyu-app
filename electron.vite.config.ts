import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'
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
    }, {
      name: 'agent-mobile-client',
      async generateBundle() {
        // Package only the phone UI beside main, including in electron-vite dev.
        const result = await build({
          configFile: false, plugins: [vue()], publicDir: false,
          define: { 'process.env.NODE_ENV': JSON.stringify('production') },
          build: {
            write: false, target: 'es2020',
            lib: { entry: resolve('src/renderer/src/tools/ai/agent-workbench/mobile/main.ts'), formats: ['es'] }
          }
        })
        for (const bundle of Array.isArray(result) ? result : [result]) {
          if (!('output' in bundle)) continue
          for (const asset of bundle.output) {
            if (asset.type === 'chunk') {
              for (const file of asset.moduleIds) if (file.startsWith(resolve('src').replaceAll('\\', '/'))) this.addWatchFile(file)
              this.emitFile({ type: 'asset', fileName: 'mobile.js', source: asset.code })
            } else if (asset.fileName.endsWith('.css')) {
              this.emitFile({ type: 'asset', fileName: 'mobile.css', source: asset.source })
            }
          }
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

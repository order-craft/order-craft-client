import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import autoprefixer from 'autoprefixer'

export default defineConfig(() => {
  return {
    base: './',
    build: {
      rollupOptions: {
        treeshake: false, // Disable tree-shaking
      },
      outDir: 'build',
    },
    css: {
      preprocessorOptions: {
        scss: {
          // Use Sass's modern compiler API (the legacy JS API is deprecated).
          api: 'modern-compiler',
          // CoreUI 5 and our theme still use @import. Moving our own files to
          // @use would not help while CoreUI itself relies on @import, so keep
          // the build output quiet until CoreUI ships a @use-based version.
          silenceDeprecations: ['import', 'global-builtin', 'color-functions'],
          quietDeps: true,
        },
      },
      postcss: {
        plugins: [
          autoprefixer({}), // add options if needed
        ],
      },
    },
    esbuild: {
      loader: 'jsx',
      include: /src\/.*\.jsx?$/,
      exclude: [],
    },
    optimizeDeps: {
      force: true,
      esbuildOptions: {
        loader: {
          '.js': 'jsx',
        },
      },
    },
    plugins: [react()],
    resolve: {
      alias: [
        {
          find: 'src/',
          replacement: `${path.resolve(__dirname, 'src')}/`,
        },
      ],
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.scss'],
    },
    server: {
      port: 3000,
      proxy: {
        // https://vitejs.dev/config/server-options.html
      },
    },
  }
})

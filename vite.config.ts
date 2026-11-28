import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// KL-PERF1: React 本体(react-dom だけで gzip 約 60KB)を preact/compat に差し替える。
// 型は @types/react のまま、実行時だけ別名で解決する。
export default defineConfig({
  base: '/kage-loop/',
  plugins: [react()],
  resolve: {
    alias: {
      react: 'preact/compat',
      'react-dom/client': 'preact/compat/client',
      'react-dom': 'preact/compat',
      'react/jsx-runtime': 'preact/jsx-runtime',
    },
  },
})

import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // 子路径部署时由 CI 注入，如 VITE_BASE=/yichen-shadcn-admin/
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  build: {
    // 主包是 React + 路由 + Query + 壳层 Radix 原语，gzip 约 184 kB、原始 584 kB；
    // 阈值留约 10% 余量，再往上就应该先拆 vendor 而不是继续抬阈值
    chunkSizeWarningLimit: 650,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})

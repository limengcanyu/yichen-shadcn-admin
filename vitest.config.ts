import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    /**
     * jsdom 冷启动在部分机器上要十几秒（组件测试文件越多越明显），
     * 默认 5s 会让「第一个用例」偶发超时，看起来像业务代码坏了。
     * 这里放宽到 15s：真正卡死的用例依然会失败，只是不再随机。
     */
    testTimeout: 15_000,
    hookTimeout: 15_000,
  },
})

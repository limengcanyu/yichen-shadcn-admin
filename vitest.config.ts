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
    // 只收 src 下的 Vitest 用例；e2e/ 由 Playwright 单独跑，避免两套 test() 互相污染
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    /**
     * jsdom 冷启动在部分机器上要十几秒（组件测试文件越多越明显），
     * 默认 5s 会让「第一个用例」偶发超时，看起来像业务代码坏了。
     * 这里放宽到 15s：真正卡死的用例依然会失败，只是不再随机。
     */
    testTimeout: 15_000,
    hookTimeout: 15_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      // shadcn 生成物与测试基建不参与统计，否则阈值会被「没人调用的变体」带偏
      exclude: [
        'src/components/ui/**',
        'src/**/*.test.*',
        'src/test/**',
        'src/main.tsx',
        'src/vite-env.d.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 70,
        functions: 75,
        lines: 80,
        // 纯函数与数据层是骨架的契约，标准比页面高
        'src/lib/**': { statements: 90, branches: 85, functions: 90, lines: 90 },
        'src/api/**': { statements: 85, branches: 80, functions: 85, lines: 85 },
      },
    },
  },
})

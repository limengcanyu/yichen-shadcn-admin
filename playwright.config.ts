import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const BASE_URL = `http://127.0.0.1:${PORT}`
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL

/**
 * 浏览器回归只跑 Chromium，针对 jsdom 测不到的三类行为：
 * 登录主路径、窄屏横向溢出、弹层关闭后的焦点归还。
 *
 * 被测对象是 `pnpm build` 后的 dist，不是 dev server：
 * 这样懒加载 chunk、生产压缩和 SPA 回退都和线上一致。
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // 浏览器回归以稳定优先：矩阵有 48 次导航，并行会互相抢 CPU 导致懒加载超时
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    locale: 'zh-CN',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], ...(CHANNEL ? { channel: CHANNEL } : {}) },
    },
  ],
  webServer: {
    // 强制 IPv4：Vite 默认可能只监听 ::1，CI 与本地都用 127.0.0.1 更稳
    command: `pnpm preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})

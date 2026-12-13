import { expect, type Page } from '@playwright/test'

/** 与 api/auth.ts 的 DEMO_USER 对齐；E2E 只读 Mock，不写业务数据 */
export const DEMO_USER = {
  id: 'u_1001',
  name: '管理员',
  email: 'admin@yichen.local',
  roleId: 'r_super',
  roleName: '超级管理员',
} as const

/**
 * 预置登录态，省掉每条用例 360ms 的登录延迟。
 * 登录主路径本身不调用它，必须走真实表单。
 */
export async function seedSession(page: Page): Promise<void> {
  await page.addInitScript((user) => {
    localStorage.setItem(
      'yichen-admin.auth',
      JSON.stringify({ state: { token: 'yc_e2e', user }, version: 0 }),
    )
  }, DEMO_USER)
}

/**
 * 预置外观与导航形态。
 * 写的是 zustand persist 的存储结构，不改产品代码加测试开关。
 */
export async function seedPreferences(
  page: Page,
  options: { mode: 'light' | 'dark'; navLayout: 'sidebar' | 'top' },
): Promise<void> {
  await page.addInitScript(({ mode, navLayout }) => {
    localStorage.setItem(
      'yichen-admin.theme',
      JSON.stringify({
        state: { mode, accent: 'teal', density: 'comfortable' },
        version: 0,
      }),
    )
    localStorage.setItem(
      'yichen-admin.ui',
      JSON.stringify({ state: { navLayout, sidebarCollapsed: false }, version: 0 }),
    )
  }, options)
}

/** 等壳层挂载，页面级断言由各用例自己补 */
export async function gotoApp(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await expect(page.locator('#main-content')).toBeVisible()
}

/** 页面级横向溢出：允许 1px 的亚像素误差，超过即失败 */
export async function expectNoPageOverflow(page: Page, label: string): Promise<void> {
  // 等字体与懒加载布局稳定，避免在路由切换的中间态量到瞬时宽度
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(100)

  const metrics = await page.evaluate(() => {
    const root = document.documentElement
    const viewport = root.clientWidth
    const offenders = Array.from(document.querySelectorAll<HTMLElement>('body *'))
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          tag: element.tagName.toLowerCase(),
          className: element.className.toString().slice(0, 120),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          text: element.textContent?.trim().slice(0, 40) ?? '',
        }
      })
      .filter((item) => item.width > 0 && item.right > viewport + 1)
      .slice(0, 8)

    return { scrollWidth: root.scrollWidth, clientWidth: viewport, offenders }
  })

  expect(
    metrics.scrollWidth,
    `${label} 横向溢出：scrollWidth=${metrics.scrollWidth}, clientWidth=${metrics.clientWidth}
${JSON.stringify(metrics.offenders, null, 2)}`,
  ).toBeLessThanOrEqual(metrics.clientWidth + 1)
}

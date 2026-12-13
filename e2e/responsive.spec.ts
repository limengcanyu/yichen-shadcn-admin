import { expect, test } from '@playwright/test'

import { expectNoPageOverflow, gotoApp, seedPreferences, seedSession } from './support'

const WIDTHS = [375, 390] as const
const LAYOUTS = ['sidebar', 'top'] as const
const MODES = ['light', 'dark'] as const

const ROUTES = [
  { path: '/', title: '工作台' },
  { path: '/styleguide', title: '样式指南' },
  { path: '/system/users', title: '用户管理' },
  { path: '/system/roles', title: '角色管理' },
  { path: '/system/menus', title: '菜单管理' },
  { path: '/403', title: '没有访问权限' },
] as const

/**
 * 48 组矩阵：375/390 × 侧边/顶部 × 明暗 × 6 路由。
 * 串行跑，避免 48 个 worker 抢 CPU 导致懒加载超时。
 */
test('375/390 全路由无页面级横向溢出', async ({ page }) => {
  test.setTimeout(120_000)
  await seedSession(page)
  await page.setViewportSize({ width: 375, height: 844 })

  for (const width of WIDTHS) {
    for (const navLayout of LAYOUTS) {
      for (const mode of MODES) {
        await seedPreferences(page, { mode, navLayout })

        for (const route of ROUTES) {
          const label = `${width}px / ${navLayout} / ${mode} / ${route.path}`

          await page.setViewportSize({ width, height: 844 })
          await gotoApp(page, route.path)
          await expect(page.getByRole('heading', { name: route.title })).toBeVisible({
            timeout: 10_000,
          })

          const isDark = await page.evaluate(() =>
            document.documentElement.classList.contains('dark'),
          )
          expect(isDark, `${label} 主题未生效`).toBe(mode === 'dark')

          await expectNoPageOverflow(page, label)
        }
      }
    }
  }
})

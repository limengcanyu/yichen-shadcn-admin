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

/**
 * 桌面短屏也要一屏看完当前页：用户管理默认 10 行，底部必须带分页。
 * 这条用例守住「不需要上下滚动才能看到全部内容」的体验要求。
 */
test('1440×900 用户列表 10 行与分页同屏，不需要纵向滚动', async ({ page }) => {
  await seedSession(page)
  await seedPreferences(page, { mode: 'dark', navLayout: 'sidebar' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await gotoApp(page, '/system/users')

  await expect(page.getByRole('heading', { name: '用户管理' })).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(10)

  const nextPage = page.getByRole('button', { name: '下一页' })
  const box = await nextPage.boundingBox()
  expect(box, '分页条未渲染').not.toBeNull()
  expect(box!.y + box!.height).toBeLessThanOrEqual(900)

  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
  )
  expect(overflow, '用户列表仍有页面级纵向滚动').toBeLessThanOrEqual(0)
})

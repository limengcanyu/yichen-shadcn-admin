import { expect, test, type Page } from '@playwright/test'

import { expectNoPageOverflow, gotoApp, seedPreferences, seedSession } from './support'

const ROUTES = [
  { path: '/', title: '工作台' },
  { path: '/styleguide', title: '样式指南' },
  { path: '/system/users', title: '用户管理' },
  { path: '/system/roles', title: '角色管理' },
  { path: '/system/menus', title: '菜单管理' },
] as const

/** 只放大根字号：rem 驱动的字号与间距一起变化，模拟用户把文本调到 200% */
async function zoomTextTo200(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  await page.waitForTimeout(150)
}

test('1280 宽下 200% 文本缩放不裁切、不撑破页面', async ({ page }) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1280, height: 800 })

  await page.goto('/login')
  await expect(page.getByRole('heading', { name: '登录' })).toBeVisible()
  await zoomTextTo200(page)
  await expectNoPageOverflow(page, '登录页 / 200% 文本')

  await seedSession(page)
  await seedPreferences(page, { mode: 'dark', navLayout: 'sidebar' })

  for (const route of ROUTES) {
    await gotoApp(page, route.path)
    await expect(page.getByRole('heading', { name: route.title })).toBeVisible({
      timeout: 10_000,
    })
    await zoomTextTo200(page)
    await expectNoPageOverflow(page, `${route.path} / 200% 文本`)
  }

  // 页签用 truncate 包文字；放大后如果标签被截，span 的 scrollWidth 会大于 clientWidth
  const clippedTabs = await page.evaluate(() =>
    [...document.querySelectorAll('nav[aria-label="已打开的页面"] a span.truncate')]
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .map((element) => element.textContent?.trim() ?? ''),
  )
  expect(clippedTabs, `200% 文本下被截断的页签：${clippedTabs.join('、')}`).toEqual([])
})

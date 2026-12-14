import { expect, test } from '@playwright/test'

import { gotoApp, seedPreferences, seedSession } from './support'

/**
 * 分享元信息是部署后才生效的“隐形界面”：标题、描述、OG 图与地址栏颜色
 * 任何一个漏掉，分享出去都像半成品。这里锁住静态标签与主题联动。
 */
test('分享元信息完整，theme-color 跟随明暗主题', async ({ page }) => {
  await seedSession(page)
  await seedPreferences(page, { mode: 'dark', navLayout: 'sidebar' })
  await gotoApp(page, '/')

  await expect(page).toHaveTitle('yichen admin · shadcn/ui 管理后台骨架')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /RBAC/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0a0a0a')

  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'yichen admin · 生产级 shadcn/ui 管理后台骨架',
  )
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    'https://limengcanyu.github.io/yichen-shadcn-admin/',
  )
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /^https:\/\/limengcanyu\.github\.io\/yichen-shadcn-admin\/og\.png$/,
  )
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200')
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  )

  await seedPreferences(page, { mode: 'light', navLayout: 'sidebar' })
  await page.reload()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f8f9fb')
})

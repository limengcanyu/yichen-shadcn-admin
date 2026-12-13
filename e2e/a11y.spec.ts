import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { gotoApp, seedPreferences, seedSession } from './support'

/** 首次注入 axe 会慢一些，给单条快照 60 秒；功能回归仍用全局 30 秒 */
test.describe.configure({ timeout: 60_000 })

/** 骨架的 a11y 基线：WCAG 2.1 A/AA，外加 2.2 的 target-size；2.2 其余条款仍靠人工 */
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

interface AxeViolation {
  id: string
  impact?: string | null
  help: string
  helpUrl: string
  nodes: { target: unknown[]; html: string; failureSummary?: string }[]
}

function formatViolations(violations: AxeViolation[]): string {
  return violations
    .map((violation) => {
      const nodes = violation.nodes
        .slice(0, 6)
        .map(
          (node) =>
            `  - ${node.target.map(String).join(' ')}\n    ${node.failureSummary ?? node.html}`,
        )
        .join('\n')
      return `${violation.id} (${violation.impact ?? 'unknown'}) ${violation.help}\n${nodes}\n${violation.helpUrl}`
    })
    .join('\n\n')
}

async function scan(page: Page, label: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(250)

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  if (results.violations.length > 0) {
    await test.info().attach(`axe-${label}.json`, {
      body: JSON.stringify(results.violations, null, 2),
      contentType: 'application/json',
    })
  }

  expect(
    results.violations,
    `${label} 存在 ${results.violations.length} 类 a11y 违规：\n\n${formatViolations(results.violations)}`,
  ).toHaveLength(0)
}

async function waitForTheme(page: Page, mode: 'light' | 'dark'): Promise<void> {
  await page.waitForFunction(
    (expected) => document.documentElement.classList.contains('dark') === (expected === 'dark'),
    mode,
  )
}

test.describe('登录页', () => {
  for (const mode of ['light', 'dark'] as const) {
    test(`登录页 ${mode}`, async ({ page }) => {
      await seedPreferences(page, { mode, navLayout: 'sidebar' })
      await page.goto('/login')
      await expect(page.getByRole('heading', { name: '登录' })).toBeVisible()
      await waitForTheme(page, mode)
      await scan(page, `login-${mode}`)
    })
  }
})

test.describe('壳层与核心页面', () => {
  const routes = [
    { path: '/', label: 'dashboard', heading: '工作台' },
    { path: '/system/users', label: 'users', heading: '用户管理' },
    { path: '/system/roles', label: 'roles', heading: '角色管理' },
    { path: '/system/menus', label: 'menus', heading: '菜单管理' },
    { path: '/styleguide', label: 'styleguide', heading: '样式指南' },
  ] as const

  for (const mode of ['light', 'dark'] as const) {
    for (const route of routes) {
      test(`${route.label} ${mode}`, async ({ page }) => {
        await seedSession(page)
        await seedPreferences(page, { mode, navLayout: 'sidebar' })
        await gotoApp(page, route.path)
        await expect(page.getByRole('heading', { name: route.heading, level: 1 })).toBeVisible()
        await waitForTheme(page, mode)
        await scan(page, `${route.label}-${mode}`)
      })
    }
  }
})

test('设置抽屉 dark', async ({ page }) => {
  await seedSession(page)
  await seedPreferences(page, { mode: 'dark', navLayout: 'sidebar' })
  await gotoApp(page, '/')
  await page.getByRole('button', { name: '外观与布局设置' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await waitForTheme(page, 'dark')
  await scan(page, 'settings-drawer-dark')
})

test.describe('顶栏弹层', () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page)
    await seedPreferences(page, { mode: 'dark', navLayout: 'sidebar' })
    await gotoApp(page, '/')
    await waitForTheme(page, 'dark')
  })

  test('命令面板 dark', async ({ page }) => {
    await page.getByRole('button', { name: '搜索 ⌘K' }).click()
    await expect(page.getByRole('dialog', { name: '命令面板' })).toBeVisible()
    await scan(page, 'command-palette-dark')
  })

  test('通知面板 dark', async ({ page }) => {
    await page.getByRole('button', { name: /通知/ }).click()
    await expect(page.getByText('全部已读')).toBeVisible()
    await scan(page, 'notifications-dark')
  })

  test('用户菜单 dark', async ({ page }) => {
    await page.getByRole('button', { name: '用户菜单' }).click()
    await expect(page.getByRole('menuitem', { name: /退出登录/ })).toBeVisible()
    await scan(page, 'user-menu-dark')
  })
})

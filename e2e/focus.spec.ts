import { expect, test } from '@playwright/test'

import { gotoApp, seedSession } from './support'

test.beforeEach(async ({ page }) => {
  await seedSession(page)
  await gotoApp(page, '/')
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible()
})

test('首个 Tab 落在跳到主内容', async ({ page }) => {
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: '跳到主内容' })).toBeFocused()
})

test('命令面板打开聚焦搜索框，关闭回到触发按钮', async ({ page }) => {
  const trigger = page.getByRole('button', { name: '搜索 ⌘K' })

  await trigger.click()
  await expect(page.getByRole('dialog', { name: '命令面板' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: '搜索命令' })).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('设置抽屉关闭回到触发按钮', async ({ page }) => {
  const trigger = page.getByRole('button', { name: '外观与布局设置' })

  await trigger.click()
  await expect(page.getByRole('heading', { name: '外观与布局' })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('移动端导航关闭回到菜单按钮', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoApp(page, '/')

  const trigger = page.getByRole('button', { name: '打开导航菜单' })
  await trigger.click()
  await expect(page.getByRole('heading', { name: 'yichen admin' })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('键盘前后遍历时，内容区焦点不被吸顶栏遮挡', async ({ page }) => {
  await gotoApp(page, '/system/users')
  await expect(page.getByRole('heading', { name: '用户管理', level: 1 })).toBeVisible()

  // 吸顶区域 = header + 页签条；两者不占文档流，焦点滚到顶部时最容易钻到下面
  const stickyBottom = await page.evaluate(() => {
    const header = document.querySelector('header')
    const tabs = header?.nextElementSibling
    return Math.max(
      header?.getBoundingClientRect().bottom ?? 0,
      tabs?.getBoundingClientRect().bottom ?? 0,
    )
  })

  async function expectFocusNotObscured(label: string): Promise<void> {
    const focused = await page.evaluate(() => {
      const active = document.activeElement
      const main = document.querySelector('#main-content')
      if (!(active instanceof HTMLElement) || !(main instanceof HTMLElement)) return null
      if (active === main || !main.contains(active)) return null

      const rect = active.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return null

      return {
        top: Math.round(rect.top),
        tag: active.tagName.toLowerCase(),
        name: active.getAttribute('aria-label') ?? active.textContent?.trim().slice(0, 24) ?? '',
      }
    })

    if (!focused) return
    expect(
      focused.top,
      `${label}：焦点被吸顶栏遮挡（top=${focused.top}, 吸顶底边=${stickyBottom}, <${focused.tag}> ${focused.name}）`,
    ).toBeGreaterThanOrEqual(stickyBottom - 1)
  }

  // 正向走到表格与分页，再反向走回顶部；两个方向都检查，单测只覆盖打开/关闭不够
  for (let index = 0; index < 60; index += 1) {
    await page.keyboard.press('Tab')
    await expectFocusNotObscured(`正向第 ${index + 1} 次 Tab`)
  }
  for (let index = 0; index < 60; index += 1) {
    await page.keyboard.press('Shift+Tab')
    await expectFocusNotObscured(`反向第 ${index + 1} 次 Shift+Tab`)
  }
})

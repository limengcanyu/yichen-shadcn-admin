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
  const trigger = page.getByRole('button', { name: '搜索页面或命令（⌘K）' })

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

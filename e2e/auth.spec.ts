import { expect, test } from '@playwright/test'

/**
 * 登录主路径：不预置会话，必须走真实表单。
 * 退出后直访受保护路由，验证守卫仍然生效。
 */
test('登录、刷新保持、退出后回登录页', async ({ page }) => {
  await page.goto('/login')

  await page.locator('#account').fill('admin')
  await page.locator('#password').fill('admin123')
  await page.getByRole('button', { name: '登录', exact: true }).click()

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible()

  await page.getByRole('button', { name: '用户菜单' }).click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: '登录' })).toBeVisible()

  await page.goto('/system/users')
  await expect(page).toHaveURL(/\/login$/)
})

test('错误密码留在登录页并提示', async ({ page }) => {
  await page.goto('/login')

  await page.locator('#account').fill('admin')
  await page.locator('#password').fill('wrong-password')
  await page.getByRole('button', { name: '登录', exact: true }).click()

  await expect(page.getByRole('alert')).toContainText('账号或密码不正确')
  await expect(page).toHaveURL(/\/login$/)
})

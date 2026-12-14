import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'

import { routes } from '@/app/router'
import { useAuthStore } from '@/hooks/use-auth-store'
import { renderWithProviders } from '@/test/render'

// 页面改成懒加载后，登录表单在 chunk 落地后才出现；先等按钮再操作
async function renderLogin(
  initialEntries: NonNullable<Parameters<typeof createMemoryRouter>[1]>['initialEntries'] = [
    '/login',
  ],
) {
  const router = createMemoryRouter(routes, { initialEntries })
  renderWithProviders(<RouterProvider router={router} />)
  await screen.findByRole('button', { name: '登录' })
  return router
}

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
})

describe('登录页', () => {
  it('空表单提交时给出两条必填提示，且不发请求', async () => {
    const user = userEvent.setup()
    await renderLogin()

    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(await screen.findByText('请输入账号')).toBeInTheDocument()
    expect(screen.getByText('请输入密码')).toBeInTheDocument()
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('账号只有空格时按未填写处理', async () => {
    const user = userEvent.setup()
    await renderLogin()

    await user.type(screen.getByLabelText('账号'), '   ')
    await user.type(screen.getByLabelText('密码'), 'admin123')
    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(await screen.findByText('请输入账号')).toBeInTheDocument()
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('密码错误时展示接口返回的提示，仍停在登录页', async () => {
    const user = userEvent.setup()
    const router = await renderLogin()

    await user.type(screen.getByLabelText('账号'), 'admin')
    await user.type(screen.getByLabelText('密码'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('账号或密码不正确')
    expect(router.state.location.pathname).toBe('/login')
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('账号密码正确时写入会话并进入工作台', async () => {
    const user = userEvent.setup()
    const router = await renderLogin()

    await user.type(screen.getByLabelText('账号'), 'admin')
    await user.type(screen.getByLabelText('密码'), 'admin123')
    await user.click(screen.getByRole('button', { name: '登录' }))

    expect(
      await screen.findByRole('heading', { name: '工作台' }, { timeout: 8000 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(useAuthStore.getState().token).toMatch(/^yc_/)
  })

  it('从守卫带来的 from 地址登录后会回到原页面', async () => {
    const user = userEvent.setup()
    const router = await renderLogin([{ pathname: '/login', state: { from: '/system/users' } }])

    await user.type(screen.getByLabelText('账号'), 'admin')
    await user.type(screen.getByLabelText('密码'), 'admin123')
    await user.click(screen.getByRole('button', { name: '登录' }))

    // 回归用例：登录后组件会带着 token 重渲染，早返回的跳转很容易把 from 吃掉
    expect(
      await screen.findByRole('heading', { name: '用户管理' }, { timeout: 8000 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/system/users')
  })
})

import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { routes } from '@/app/router'
import { useAuthStore } from '@/hooks/use-auth-store'
import { useTabsStore } from '@/hooks/use-tabs-store'
import { renderWithProviders } from '@/test/render'

const ADMIN: AuthUser = {
  id: 'u_test',
  name: '测试管理员',
  email: 'test@yichen.local',
  roleId: 'r_super',
  roleName: '超级管理员',
}

const VIEWER: AuthUser = { ...ADMIN, id: 'u_viewer', roleId: 'r_viewer', roleName: '访客' }

function renderAt(path: string, user: AuthUser = ADMIN) {
  useAuthStore.setState({ token: 'yc_test', user })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  renderWithProviders(<RouterProvider router={router} />)
  return router
}

function tabsNav() {
  return screen.findByRole('navigation', { name: '已打开的页面' })
}

beforeEach(() => {
  localStorage.clear()
  useTabsStore.setState({ tabs: [], activePath: null })
})

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
  useTabsStore.setState({ tabs: [], activePath: null })
})

describe('页签条', () => {
  it('进入页面自动开签，当前页标 aria-current', async () => {
    renderAt('/system/users')

    const nav = await tabsNav()
    const tab = await within(nav).findByRole('link', { name: /用户管理/ })
    expect(tab).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('button', { name: '关闭 用户管理' })).toBeInTheDocument()
  })

  it('点页签切换页面并恢复该页的 search', async () => {
    const router = renderAt('/styleguide')
    const nav = await tabsNav()
    await within(nav).findByRole('link', { name: /样式指南/ })

    const user = userEvent.setup()
    await user.click(await screen.findByRole('link', { name: '用户管理' }))
    await screen.findByRole('heading', { name: '用户管理' })

    await user.click(within(nav).getByRole('link', { name: /样式指南/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/styleguide'))
    expect(await screen.findByRole('heading', { name: '样式指南' })).toBeInTheDocument()
  })

  it('关闭当前页落到左邻，并把焦点交给新页签', async () => {
    const router = renderAt('/')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: '用户管理' }))
    await screen.findByRole('heading', { name: '用户管理' })

    const nav = await tabsNav()
    await user.click(within(nav).getByRole('button', { name: '关闭 用户管理' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(within(nav).getByRole('link', { name: /工作台/ })).toHaveFocus()
    expect(within(nav).queryByRole('link', { name: /用户管理/ })).not.toBeInTheDocument()
  })

  it('无权限的页签即使留在 store 里也不渲染', async () => {
    useTabsStore.setState({
      tabs: [
        { path: '/', search: '', version: 0 },
        { path: '/system/users', search: '', version: 0 },
      ],
      activePath: '/',
    })

    renderAt('/', VIEWER)

    const nav = await tabsNav()
    await within(nav).findByRole('link', { name: /工作台/ })
    expect(within(nav).queryByRole('link', { name: /用户管理/ })).not.toBeInTheDocument()
  })
})

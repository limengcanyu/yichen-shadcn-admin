import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { mockToggles } from '@/api/mock/toggles'
import { UserMenu } from '@/components/layout/user-menu'
import { useAuthStore } from '@/hooks/use-auth-store'
import { renderWithProviders } from '@/test/render'

const ADMIN: AuthUser = {
  id: 'u_1001',
  name: '管理员',
  email: 'admin@yichen.local',
  roleId: 'r_super',
  roleName: '超级管理员',
}

function renderUserMenu() {
  const router = createMemoryRouter(
    [
      { path: '/', element: <UserMenu /> },
      { path: '/login', element: <p>登录页</p> },
    ],
    { initialEntries: ['/'] },
  )
  renderWithProviders(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  mockToggles.latencyMs = 0
  useAuthStore.setState({ token: 'yc_test', user: ADMIN })
})

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
})

describe('用户菜单', () => {
  it('展示当前账号，退出后清会话并回到登录页', async () => {
    const user = userEvent.setup()
    const router = renderUserMenu()

    await user.click(screen.getByRole('button', { name: '用户菜单' }))
    expect(await screen.findByText('管理员')).toBeInTheDocument()
    expect(screen.getByText('admin@yichen.local')).toBeInTheDocument()
    expect(screen.getByText('超级管理员')).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: '退出登录' }))

    await waitFor(() => expect(useAuthStore.getState().token).toBeNull())
    expect(router.state.location.pathname).toBe('/login')
  })
})

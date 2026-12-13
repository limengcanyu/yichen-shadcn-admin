import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { AppShell } from '@/components/layout/app-shell'
import { useAuthStore } from '@/hooks/use-auth-store'
import { mockToggles } from '@/api/mock/toggles'
import { renderWithProviders } from '@/test/render'

const ADMIN: AuthUser = {
  id: 'u_1001',
  name: '管理员',
  email: 'admin@yichen.local',
  roleId: 'r_super',
  roleName: '超级管理员',
}

function renderShell() {
  const router = createMemoryRouter(
    [
      {
        element: <AppShell />,
        children: [{ path: '*', element: <p>页面内容</p> }],
      },
    ],
    { initialEntries: ['/'] },
  )
  renderWithProviders(<RouterProvider router={router} />)
}

beforeEach(() => {
  mockToggles.latencyMs = 0
  useAuthStore.setState({ token: 'yc_test', user: ADMIN })
})

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
})

describe('壳层键盘可达性', () => {
  it('第一次 Tab 落在「跳到主内容」，不是整排导航', async () => {
    const user = userEvent.setup()
    renderShell()

    await user.tab()

    const skipLink = screen.getByRole('link', { name: '跳到主内容' })
    expect(skipLink).toHaveFocus()
    expect(skipLink).toHaveAttribute('href', '#main-content')
  })

  it('主内容容器可编程聚焦，跳转链接才落得下去', () => {
    renderShell()

    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main-content')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('当前菜单带 aria-current，读屏知道自己在哪一页', async () => {
    renderShell()

    // 侧边菜单和页签条都会标当前页，逐个确认
    const links = await screen.findAllByRole('link', { name: '工作台' })
    expect(links.length).toBeGreaterThanOrEqual(2)
    for (const link of links) expect(link).toHaveAttribute('aria-current', 'page')
  })
})

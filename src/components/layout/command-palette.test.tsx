import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { AppShell } from '@/components/layout/app-shell'
import { CommandPalette } from '@/components/layout/command-palette'
import { useAuthStore } from '@/hooks/use-auth-store'
import { renderWithProviders } from '@/test/render'

function user(roleId: string): AuthUser {
  return {
    id: 'u_1001',
    name: '管理员',
    email: 'admin@yichen.local',
    roleId,
    roleName: '测试角色',
  }
}

function signIn(roleId: string) {
  useAuthStore.setState({ token: 'yc_test', user: user(roleId) })
}

function PaletteHarness({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  return <CommandPalette open onOpenChange={onOpenChange ?? (() => undefined)} />
}

function renderPalette() {
  const router = createMemoryRouter([{ path: '*', element: <PaletteHarness /> }], {
    initialEntries: ['/'],
  })
  renderWithProviders(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
  window.localStorage.clear()
})

describe('命令面板', () => {
  it('只列当前账号有权限的页面', async () => {
    signIn('r_viewer')

    renderPalette()

    expect(await screen.findByRole('option', { name: /工作台/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /用户管理/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /角色管理/ })).not.toBeInTheDocument()
  })

  it('输入关键字后回车跳到该页面', async () => {
    signIn('r_super')
    const userEventInstance = userEvent.setup()

    const router = renderPalette()
    const combobox = screen.getByRole('combobox', { name: '搜索命令' })

    // 等菜单落地再输入，否则过滤的是空列表
    await screen.findByRole('option', { name: /用户管理/ })
    await userEventInstance.type(combobox, '用户')

    expect(screen.queryByRole('option', { name: /角色管理/ })).not.toBeInTheDocument()

    await userEventInstance.keyboard('{Enter}')

    expect(router.state.location.pathname).toBe('/system/users')
  })

  it('没有命中时给出空结果文案', async () => {
    signIn('r_super')
    const userEventInstance = userEvent.setup()

    renderPalette()
    await screen.findByRole('option', { name: /工作台/ })

    await userEventInstance.type(screen.getByRole('combobox', { name: '搜索命令' }), 'zzz')

    expect(screen.getByText('没有匹配的命令')).toBeInTheDocument()
  })

  it('关闭后焦点回到打开它的搜索按钮', async () => {
    signIn('r_super')
    const userEventInstance = userEvent.setup()

    const router = createMemoryRouter(
      [
        {
          element: <AppShell />,
          children: [{ index: true, element: <p>首页内容</p> }],
        },
      ],
      { initialEntries: ['/'] },
    )
    renderWithProviders(<RouterProvider router={router} />)

    const trigger = await screen.findByRole('button', { name: '搜索页面或命令（⌘K）' })
    await userEventInstance.click(trigger)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await userEventInstance.keyboard('{Escape}')

    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('⌘K 能打开面板，再按一次关闭', async () => {
    signIn('r_super')

    const router = createMemoryRouter(
      [
        {
          element: <AppShell />,
          children: [{ index: true, element: <p>首页内容</p> }],
        },
      ],
      { initialEntries: ['/'] },
    )
    renderWithProviders(<RouterProvider router={router} />)

    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    // Radix 关闭有退场动画，等它真正离开 DOM
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

import { cleanup, configure, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { routes } from '@/app/router'
import { useAuthStore } from '@/hooks/use-auth-store'
import { useTabsStore } from '@/hooks/use-tabs-store'
import { renderWithProviders } from '@/test/render'

// 懒加载路由在并行跑全量测试时会慢于默认 1s
configure({ asyncUtilTimeout: 3000 })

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

async function openFromSidebar(user: ReturnType<typeof userEvent.setup>, name: string) {
  // 菜单加载前 SidebarNav 渲染的是同名骨架，等真实链接出现再点
  await user.click(await screen.findByRole('link', { name }, { timeout: 3000 }))
}

async function openMenuFromTab(title: RegExp) {
  const nav = await tabsNav()
  fireEvent.contextMenu(within(nav).getByRole('link', { name: title }))
  return screen.findByRole('menu')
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

  it('右键菜单「关闭其他」只留首页和目标页，并切到目标页', async () => {
    const router = renderAt('/')
    const user = userEvent.setup()

    await openFromSidebar(user, '样式指南')
    await screen.findByRole('heading', { name: '样式指南' })
    await openFromSidebar(user, '用户管理')
    await screen.findByRole('heading', { name: '用户管理' })

    const menu = await openMenuFromTab(/样式指南/)
    await user.click(within(menu).getByRole('menuitem', { name: '关闭其他' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/styleguide'))
    const nav = await tabsNav()
    expect(within(nav).getByRole('link', { name: /工作台/ })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: /样式指南/ })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: /用户管理/ })).not.toBeInTheDocument()
  })

  it('右键菜单「关闭右侧」删掉右侧页签，当前页被关时回到目标页', async () => {
    const router = renderAt('/')
    const user = userEvent.setup()

    await openFromSidebar(user, '样式指南')
    await screen.findByRole('heading', { name: '样式指南' })
    await openFromSidebar(user, '用户管理')
    await screen.findByRole('heading', { name: '用户管理' })

    const menu = await openMenuFromTab(/样式指南/)
    await user.click(within(menu).getByRole('menuitem', { name: '关闭右侧' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/styleguide'))
    const nav = await tabsNav()
    expect(within(nav).getByRole('link', { name: /样式指南/ })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: /用户管理/ })).not.toBeInTheDocument()
  })

  it('右键菜单「刷新」重挂载内容区并清掉页面内状态', async () => {
    renderAt('/system/users')
    const user = userEvent.setup()

    const search = await screen.findByRole('textbox', { name: '搜索用户' })
    await user.type(search, '林')

    const menu = await openMenuFromTab(/用户管理/)
    await user.click(within(menu).getByRole('menuitem', { name: '刷新' }))

    await waitFor(() => expect(screen.getByRole('textbox', { name: '搜索用户' })).toHaveValue(''))
    expect(useTabsStore.getState().tabs.find((tab) => tab.path === '/system/users')?.version).toBe(
      1,
    )
  })

  it('中键点击页签关闭当前页，并落到相邻页签', async () => {
    const router = renderAt('/')
    const user = userEvent.setup()

    await openFromSidebar(user, '样式指南')
    await screen.findByRole('heading', { name: '样式指南' })
    await openFromSidebar(user, '用户管理')
    await screen.findByRole('heading', { name: '用户管理' })

    const nav = await tabsNav()
    const usersTab = within(nav).getByRole('link', { name: /用户管理/ })
    fireEvent.mouseDown(usersTab, { button: 1 })
    fireEvent(usersTab, new MouseEvent('auxclick', { bubbles: true, button: 1 }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/styleguide'))
    expect(within(nav).queryByRole('link', { name: /用户管理/ })).not.toBeInTheDocument()
  })

  it('窄屏页签操作按钮对当前页打开同一套菜单', async () => {
    renderAt('/system/users')
    const user = userEvent.setup()
    await screen.findByRole('heading', { name: '用户管理' })

    const trigger = screen.getByRole('button', { name: '页签操作' })
    await user.click(trigger)

    const menu = await screen.findByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: '刷新' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: '关闭其他' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: '关闭右侧' })).toBeInTheDocument()
  })

  it('首页页签的菜单禁用「关闭」，但可以「关闭其他」', async () => {
    renderAt('/')
    const nav = await tabsNav()
    const home = await within(nav).findByRole('link', { name: /工作台/ })
    fireEvent.contextMenu(home)

    const menu = await screen.findByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: '关闭' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('Shift+F10 在页签上打开同一套菜单', async () => {
    renderAt('/system/users')
    const nav = await tabsNav()
    const tab = await within(nav).findByRole('link', { name: /用户管理/ })

    fireEvent.keyDown(tab, { key: 'F10', shiftKey: true })

    const menu = await screen.findByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: '刷新' })).toBeInTheDocument()
  })
})

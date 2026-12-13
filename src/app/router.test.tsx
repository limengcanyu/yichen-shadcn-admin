import { cleanup, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { routes } from '@/app/router'
import { renderWithProviders } from '@/test/render'
import { useAuthStore } from '@/hooks/use-auth-store'
import { useUiStore } from '@/hooks/use-ui-store'

const TEST_USER: AuthUser = {
  id: 'u_test',
  name: '测试管理员',
  email: 'test@yichen.local',
  // 指向种子里的超级管理员，导航查询才能拿到全部菜单
  roleId: 'r_super',
  roleName: '超级管理员',
}

/** 用内存路由渲染指定地址，避免测试依赖真实的 history */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  renderWithProviders(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  // 业务页都在守卫后面，默认给一个已登录会话；守卫用例自己清空
  useAuthStore.setState({ token: 'yc_test', user: TEST_USER })
})

afterEach(() => {
  cleanup()
  useUiStore.setState({ navLayout: 'sidebar', sidebarCollapsed: false })
  useAuthStore.setState({ token: null, user: null })
})

describe('路由与面包屑', () => {
  it('/system/users 由路由 handle 推导出两级面包屑', () => {
    renderAt('/system/users')

    const breadcrumb = screen.getByRole('navigation', { name: '面包屑' })
    expect(breadcrumb).toHaveTextContent('系统管理')
    expect(breadcrumb).toHaveTextContent('用户管理')
  })

  it('未知路径落到 404 页面', () => {
    renderAt('/not-exist')

    expect(screen.getByRole('heading', { name: '页面不存在' })).toBeInTheDocument()
  })
})

describe('壳层形态', () => {
  it('侧边形态渲染侧边栏，面包屑在顶栏', () => {
    renderAt('/styleguide')

    expect(screen.getByRole('complementary', { name: '侧边栏' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: '面包屑' })).toBeInTheDocument()
  })

  it('顶部形态不渲染侧边栏，导航进顶栏、面包屑下移到内容区', () => {
    useUiStore.setState({ navLayout: 'top' })
    renderAt('/styleguide')

    // 条件渲染而不是 CSS 隐藏：aside 必须真的不在 DOM 里
    expect(screen.queryByRole('complementary', { name: '侧边栏' })).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: '主导航' })).toBeInTheDocument()
    // 面包屑只剩内容区那一条，仍然能找到
    expect(screen.getAllByRole('navigation', { name: '面包屑' })).toHaveLength(1)
  })
})

describe('登录守卫', () => {
  it('未登录直访业务页会被带到登录页', async () => {
    useAuthStore.setState({ token: null, user: null })
    const router = renderAt('/system/users')

    expect(await screen.findByRole('heading', { name: '登录' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    // 回跳地址要带过去，登录后才回得到原页面
    expect(router.state.location.state).toEqual({ from: '/system/users' })
  })

  it('已登录访问 /login 会被送回工作台', async () => {
    const router = renderAt('/login')

    expect(await screen.findByRole('heading', { name: '工作台' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})

import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'

import { routes } from '@/app/router'
import { useUiStore } from '@/hooks/use-ui-store'

/** 用内存路由渲染指定地址，避免测试依赖真实的 history */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

afterEach(() => {
  cleanup()
  useUiStore.setState({ navLayout: 'sidebar', sidebarCollapsed: false })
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

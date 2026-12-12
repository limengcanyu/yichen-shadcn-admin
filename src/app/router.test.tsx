import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'

import { routes } from '@/app/router'

/** 用内存路由渲染指定地址，避免测试依赖真实的 history */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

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

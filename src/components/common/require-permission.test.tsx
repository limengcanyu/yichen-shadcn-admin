import { cleanup, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { resetMenuDb } from '@/api/mock/menu-db'
import { resetRoleDb } from '@/api/mock/role-db'
import { mockToggles } from '@/api/mock/toggles'
import { RequirePermission } from '@/components/common/require-permission'
import { useAuthStore } from '@/hooks/use-auth-store'
import { renderWithProviders } from '@/test/render'

function renderAt(path: string) {
  return renderWithProviders(
    <MemoryRouter>
      <RequirePermission path={path}>
        <p>受保护的内容</p>
      </RequirePermission>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failList = false
  resetMenuDb()
  resetRoleDb()
  useAuthStore.setState({
    token: 'yc_test',
    user: {
      id: 'u_test',
      name: '测试',
      email: 'test@yichen.local',
      roleId: 'r_super',
      roleName: '超级管理员',
    },
  })
})

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
})

describe('RequirePermission', () => {
  it('有权限时渲染内容', async () => {
    renderAt('/system/users')

    expect(await screen.findByText('受保护的内容')).toBeInTheDocument()
  })

  it('角色没有该菜单时渲染 403', async () => {
    useAuthStore.setState({
      token: 'yc_test',
      user: {
        id: 'u_viewer',
        name: '只读',
        email: 'viewer@yichen.local',
        roleId: 'r_viewer',
        roleName: '只读',
      },
    })

    renderAt('/system/users')

    expect(await screen.findByRole('heading', { name: '没有访问权限' })).toBeInTheDocument()
  })

  it('菜单还在加载时只给骨架，不闪 403', async () => {
    mockToggles.latencyMs = 50
    renderAt('/system/users')

    expect(screen.getByLabelText('正在校验访问权限')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '没有访问权限' })).not.toBeInTheDocument()

    expect(await screen.findByText('受保护的内容')).toBeInTheDocument()
  })

  it('菜单接口失败时给 500 与重试说明，而不是 403', async () => {
    mockToggles.failList = true
    renderAt('/system/users')

    expect(await screen.findByRole('heading', { name: '没能加载访问权限' })).toBeInTheDocument()
  })

  it('未登录时不发请求，也不渲染受保护内容', () => {
    useAuthStore.setState({ token: null, user: null })
    renderAt('/system/users')

    expect(screen.queryByText('受保护的内容')).not.toBeInTheDocument()
  })
})

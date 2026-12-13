import { cleanup, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { TopNav } from '@/components/layout/top-nav'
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

function renderTopNav(roleId = 'r_super', path = '/') {
  useAuthStore.setState({ token: 'yc_test', user: user(roleId) })
  renderWithProviders(
    <MemoryRouter initialEntries={[path]}>
      <TopNav />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useAuthStore.setState({ token: null, user: null })
})

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
})

describe('顶部导航', () => {
  it('超级管理员看到全部菜单', async () => {
    renderTopNav()

    expect(await screen.findByRole('link', { name: '工作台' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '样式指南' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '用户管理' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '角色管理' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '菜单管理' })).toBeInTheDocument()
  })

  it('只读账号只看到有权限的两项', async () => {
    renderTopNav('r_viewer')

    expect(await screen.findByRole('link', { name: '工作台' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '样式指南' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '用户管理' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '菜单管理' })).not.toBeInTheDocument()
  })

  it('当前页面标 aria-current，横排也能看出位置', async () => {
    renderTopNav('r_super', '/system/users')

    const current = await screen.findByRole('link', { name: '用户管理' })
    expect(current).toHaveAttribute('aria-current', 'page')
  })
})

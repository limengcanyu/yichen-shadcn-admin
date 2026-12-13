import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { LoginResult } from '@/api/types'
import { AUTH_STORAGE_KEY, useAuthStore } from '@/hooks/use-auth-store'

const SESSION: LoginResult = {
  token: 'yc_test_token',
  user: {
    id: 'u_1',
    name: '管理员',
    email: 'admin@yichen.local',
    roleId: 'r_super',
    roleName: '超级管理员',
  },
}

afterEach(() => {
  useAuthStore.setState({ token: null, user: null })
  window.localStorage.clear()
})

describe('鉴权会话', () => {
  it('登录后 token 与用户信息同时写入', () => {
    const { result } = renderHook(() => useAuthStore())

    act(() => result.current.signIn(SESSION))

    expect(result.current.token).toBe(SESSION.token)
    expect(result.current.user?.name).toBe('管理员')
  })

  it('登出后会话清空且不残留用户信息', () => {
    const { result } = renderHook(() => useAuthStore())
    act(() => result.current.signIn(SESSION))

    act(() => result.current.signOut())

    expect(result.current.token).toBeNull()
    expect(result.current.user).toBeNull()
  })

  it('老版本会话缺 roleId 时丢弃，避免带着未知权限进业务页', async () => {
    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        state: {
          token: 'yc_legacy',
          user: { id: 'u_1', name: '管理员', email: 'admin@yichen.local', role: '超级管理员' },
        },
        version: 0,
      }),
    )

    await useAuthStore.persist.rehydrate()

    expect(useAuthStore.getState().token).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('存储里只有半份会话时丢弃，回到未登录态', async () => {
    // 模拟手工改坏 localStorage：只有 token，没有 user
    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ state: { token: 'yc_broken' }, version: 0 }),
    )

    await useAuthStore.persist.rehydrate()

    expect(useAuthStore.getState().token).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
  })
})

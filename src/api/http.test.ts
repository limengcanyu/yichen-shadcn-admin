import { afterEach, describe, expect, it } from 'vitest'

import type { LoginResult } from '@/api/types'
import { ApiError } from '@/api/types'
import { useAuthStore } from '@/hooks/use-auth-store'

import { rethrowWithSessionCleanup } from './http'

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
})

describe('401 处理', () => {
  it('401 会清掉会话并把错误继续抛给调用方', () => {
    useAuthStore.setState({ token: SESSION.token, user: SESSION.user })
    const error = new ApiError('登录状态已失效', { status: 401 })

    expect(() => rethrowWithSessionCleanup(error)).toThrow(error)
    expect(useAuthStore.getState().token).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('其它错误不动会话，避免一次网络抖动就把人踢下线', () => {
    useAuthStore.setState({ token: SESSION.token, user: SESSION.user })
    const error = new ApiError('服务器开小差了', { status: 500 })

    expect(() => rethrowWithSessionCleanup(error)).toThrow(error)
    expect(useAuthStore.getState().token).toBe(SESSION.token)
  })
})

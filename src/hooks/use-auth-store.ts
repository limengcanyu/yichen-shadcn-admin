import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import type { AuthUser, LoginResult } from '@/api/types'
import { safeStorage } from '@/lib/storage'

/**
 * 鉴权会话的存储 key。
 * 与 `yichen-admin.theme` / `yichen-admin.ui` 同一命名空间，
 * 排查线上问题时可以一次性清掉所有 `yichen-admin.*`。
 */
export const AUTH_STORAGE_KEY = 'yichen-admin.auth'

interface AuthState {
  /** 会话令牌，`null` 表示未登录。是否登录一律看它，不另存布尔值 */
  token: string | null
  user: AuthUser | null
  signIn: (result: LoginResult) => void
  signOut: () => void
}

/**
 * 鉴权状态。
 *
 * 只存「token + 用户信息」两件事：
 * - 不存密码，不存「记住我」开关（记住与否由持久化本身决定）
 * - 不放派生值（如 isAuthenticated），避免两处状态不同步
 *
 * 页面不直接改这里的字段，一律走 `signIn` / `signOut`，
 * 将来加 refresh token 时只需要改这两个动作。
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: ({ token, user }) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      // 只持久化会话本身，动作函数不落盘
      partialize: (state) => ({ token: state.token, user: state.user }),
      /**
       * 存储可能被手工改坏（缺 user、token 不是字符串），
       * 这种数据宁可整份丢弃回到未登录态，也不要带着半个会话进业务页。
       *
       * `roleId` 是 M5 新增的必填字段：升级后老会话没有它，
       * 与其猜一个角色（猜错就等于给了不该有的权限），不如让用户重新登录一次。
       */
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<AuthState>
        const user = saved.user
        const hasValidSession =
          typeof saved.token === 'string' &&
          saved.token.length > 0 &&
          typeof user === 'object' &&
          user !== null &&
          typeof user.name === 'string' &&
          typeof user.roleId === 'string' &&
          user.roleId.length > 0

        if (!hasValidSession) return current

        return { ...current, token: saved.token ?? null, user: saved.user ?? null }
      },
    },
  ),
)

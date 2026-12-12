import { useAuthStore } from '@/hooks/use-auth-store'

import { isUnauthorizedError } from './types'

/**
 * 模拟网络往返。
 * Mock 阶段保留一点延迟，页面上的 loading / 禁用态才有机会被真实验证；
 * 接真后端时把这个调用直接删掉即可，业务代码不用动。
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 401 的统一出口。
 *
 * 为什么不在 `api/` 里直接跳登录页：api 层不该依赖路由。
 * 这里只负责清会话，`RequireAuth` 发现没有 token 后自然会把用户送回登录页，
 * 顺带保留了他原本要访问的地址。
 */
export function rethrowWithSessionCleanup(error: unknown): never {
  if (isUnauthorizedError(error)) {
    useAuthStore.getState().signOut()
  }
  throw error
}

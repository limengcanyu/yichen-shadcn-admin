import { delay } from './http'
import { ApiError, type AuthUser, type LoginPayload, type LoginResult } from './types'

/**
 * 登录鉴权的接口层。
 *
 * 现在是纯前端 Mock：不连任何后端，账号密码写死在这里。
 * 接入真后端时**只改这个文件**——把 mock 的实现换成 fetch，
 * 保持 `login` / `logout` / `fetchCurrentUser` 三个签名不变，
 * 路由守卫、store、登录页都不需要动。
 */

/** 示例账号，登录页会直接展示，方便拿到项目的人立刻体验 */
export const DEMO_CREDENTIALS = {
  account: 'admin',
  password: 'admin123',
} as const

/**
 * token 前缀。
 * `fetchCurrentUser` 用它判断 token 是否「由本 Mock 签发」，
 * 避免把任意字符串都当成有效登录态。
 */
const TOKEN_PREFIX = 'yc_'

const DEMO_USER: AuthUser = {
  id: 'u_1001',
  name: '管理员',
  email: 'admin@yichen.local',
  // 与 api/mock/role-db.ts 的种子角色对齐，登录后能直接看到全部菜单
  roleId: 'r_super',
  roleName: '超级管理员',
}

/**
 * 登录。
 * 账号不区分大小写（真实后端的账号规则各不相同，这里给个宽松口径），密码严格匹配。
 */
export async function login({ account, password }: LoginPayload): Promise<LoginResult> {
  await delay(360)

  const normalizedAccount = account.trim().toLowerCase()
  if (normalizedAccount !== DEMO_CREDENTIALS.account || password !== DEMO_CREDENTIALS.password) {
    throw new ApiError('账号或密码不正确', { status: 401, code: 40101 })
  }

  return {
    // 真后端由服务端签发；Mock 用时间戳保证每次登录的 token 都不同
    token: `${TOKEN_PREFIX}${Date.now().toString(36)}`,
    user: DEMO_USER,
  }
}

/**
 * 登出。
 * Mock 没有服务端会话可销毁，保留这个调用是为了让调用方的清理顺序先走通：
 * 先请求登出（失败也继续），再清本地会话。
 */
export async function logout(): Promise<void> {
  await delay(120)
}

/**
 * 用 token 换当前用户。
 * token 不合法时按 401 处理，由 `rethrowWithSessionCleanup` 清会话并回登录页。
 */
export async function fetchCurrentUser(token: string): Promise<AuthUser> {
  await delay(80)

  if (!token.startsWith(TOKEN_PREFIX)) {
    throw new ApiError('登录状态已失效，请重新登录', { status: 401, code: 40102 })
  }

  return DEMO_USER
}

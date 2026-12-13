/**
 * 后端接口的统一契约。
 *
 * 为什么单独成文件：`api/` 下的每个模块都要用这几条类型，
 * 将来接真后端时按这里的字段对齐，页面不用跟着改。
 */

/** 登录成功后前端持有的用户信息（不含密码、不含权限码，权限在 M5 引入） */
export interface AuthUser {
  id: string
  /** 显示名，顶栏与用户菜单用它 */
  name: string
  email: string
  /** 角色名，M5 之前只用于展示 */
  role: string
}

export interface LoginPayload {
  account: string
  password: string
}

export interface LoginResult {
  token: string
  user: AuthUser
}

interface ApiErrorOptions {
  /** HTTP 语义状态码，401 表示会话无效 */
  status?: number
  /** 业务错误码，后端约定用数字，前端只做日志与排查 */
  code?: number
}

/**
 * 所有 `api/` 函数的失败都以它抛出。
 * 页面只读 `message` 展示给用户，不看堆栈，也不自己拼错误文案。
 */
export class ApiError extends Error {
  readonly status: number
  readonly code?: number

  constructor(message: string, options: ApiErrorOptions = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status ?? 500
    this.code = options.code
  }
}

/** 判断是否「会话无效」，401 处理用它分流，避免各处散写 status 常量 */
export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

/** 排序列与方向，`id` 用列的唯一标识，接真实后端时在 `api/` 里映射成后端字段名 */
export type SortDirection = 'asc' | 'desc'

export interface SortState {
  id: string
  direction: SortDirection
}

/**
 * 列表查询的通用参数。
 * `page` 从 1 开始：接口、分页条、用户看到的文字全部 1 起算，
 * 避免「0 起算的索引在展示时 +1」这种往返换算错误。
 */
export interface ListParams {
  page: number
  pageSize: number
  keyword?: string
  sort?: SortState | null
}

/** 列表响应：只回当前页数据 + 总数，前端不假设能拿到全量 */
export interface ListResult<T> {
  rows: T[]
  total: number
}

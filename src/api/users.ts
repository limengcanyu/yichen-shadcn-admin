import { mockToggles, shouldFailList, shouldFailWrite } from '@/api/mock/toggles'
import { userDb } from '@/api/mock/user-db'
import { delay } from '@/api/http'
import { ApiError } from '@/api/types'
import type { ListParams, ListResult, SortState } from '@/api/types'

export type UserStatus = 'active' | 'pending' | 'disabled'

/** 角色先用固定枚举：M5 会把角色挪到独立数据源，那时这里换成 roleId */
export const USER_ROLES = ['超级管理员', '运营', '审计', '只读'] as const

export type UserRole = (typeof USER_ROLES)[number]

/** 表单提交的载荷：id 与 lastLoginAt 由服务端决定，前端不传 */
export interface UserInput {
  name: string
  email: string
  role: string
  status: UserStatus
}

export interface UserRecord {
  id: string
  name: string
  email: string
  role: string
  status: UserStatus
  /** ISO 时间，`null` 表示从未登录；展示格式由页面决定，接口不返回「已格式化」的字符串 */
  lastLoginAt: string | null
}

export interface UserListParams extends ListParams {
  /** `all` 与不传等价，单独列出来是为了让页面少写一个分支 */
  status?: UserStatus | 'all'
}

/** 可排序字段白名单：不信任前端传来的任意 id，避免 mock 里出现「按未知字段排序」 */
const SORTABLE_FIELDS: (keyof UserRecord)[] = ['name', 'role', 'lastLoginAt']

function matchesKeyword(user: UserRecord, keyword: string): boolean {
  const text = keyword.trim().toLowerCase()
  if (text.length === 0) return true
  return user.name.toLowerCase().includes(text) || user.email.toLowerCase().includes(text)
}

function compare(a: UserRecord, b: UserRecord, sort: SortState): number {
  const field = sort.id as keyof UserRecord
  const left = a[field]
  const right = b[field]

  // null 一律排在最后：空值既不是最小也不是最大，混在中间会让「最近登录」看起来乱序
  if (left === null && right === null) return 0
  if (left === null) return 1
  if (right === null) return -1

  const result = String(left).localeCompare(String(right), 'zh-Hans-CN')
  return sort.direction === 'asc' ? result : -result
}

/**
 * 用户列表查询。
 *
 * 这里刻意做了「像后端一样」的过滤、排序、分页顺序：先筛再排最后切页。
 * 顺序错了就会出现「搜索后总数不对」「分页里的数据没排序」这类问题，
 * 将来换真实后端时，这段逻辑是整个搬到 SQL 里的参照物。
 */
export async function fetchUserList(params: UserListParams): Promise<ListResult<UserRecord>> {
  await delay(mockToggles.latencyMs)

  if (shouldFailList()) {
    throw new ApiError('加载用户列表失败（已模拟服务端异常），关闭「模拟失败」后重试', {
      status: 500,
    })
  }

  let rows = userDb.list().filter((user) => matchesKeyword(user, params.keyword ?? ''))

  if (params.status && params.status !== 'all') {
    rows = rows.filter((user) => user.status === params.status)
  }

  const sort = params.sort
  if (sort && SORTABLE_FIELDS.includes(sort.id as keyof UserRecord)) {
    // 再复制一份：`userDb.list()` 已经给了副本，但 sort 就地修改数组这件事太容易踩，双保险
    rows = [...rows].sort((a, b) => compare(a, b, sort))
  }

  const total = rows.length
  const start = (params.page - 1) * params.pageSize
  return { rows: rows.slice(start, start + params.pageSize), total }
}

/** 页面只需要它来判断「有没有筛选条件」，避免各处重复写 status !== 'all' */
export function hasUserFilter(params: Pick<UserListParams, 'keyword' | 'status'>): boolean {
  const keyword = params.keyword?.trim() ?? ''
  return keyword.length > 0 || (params.status ?? 'all') !== 'all'
}

/** 写操作统一入口：先过开关与延迟，再交给内存库 */
async function withWrite<T>(run: () => T): Promise<T> {
  await delay(mockToggles.latencyMs)

  if (shouldFailWrite()) {
    throw new ApiError('保存失败（已模拟服务端异常）', { status: 500 })
  }

  return run()
}

/** 邮箱重复的固定错误语义：状态码 409 + 业务码 40901，页面据此把错误落到 email 字段 */
function assertEmailAvailable(email: string, excludeId?: string): void {
  const existing = userDb.findByEmail(email)
  if (existing && existing.id !== excludeId) {
    throw new ApiError('该邮箱已被使用', { status: 409, code: 40901 })
  }
}

export async function createUser(input: UserInput): Promise<UserRecord> {
  return withWrite(() => {
    assertEmailAvailable(input.email)
    return userDb.insert(input)
  })
}

export async function updateUser(id: string, input: UserInput): Promise<UserRecord> {
  return withWrite(() => {
    assertEmailAvailable(input.email, id)
    const updated = userDb.update(id, input)
    // 并发场景很常见：别人刚删掉这条，你这边还在编辑
    if (!updated) throw new ApiError('用户不存在或已被删除', { status: 404, code: 40401 })
    return updated
  })
}

/**
 * 删除用户。
 *
 * `currentUserId` 由调用方传入当前登录账号：接口层不该反过来依赖 auth store，
 * 但「不能删自己」这条规则必须和删除动作放在一起，否则换个页面调用就漏了。
 */
export async function deleteUser(id: string, currentUserId?: string): Promise<void> {
  return withWrite(() => {
    if (currentUserId && currentUserId === id) {
      throw new ApiError('不能删除当前登录账号', { status: 403, code: 40301 })
    }

    if (!userDb.remove(id)) {
      throw new ApiError('用户不存在或已被删除', { status: 404, code: 40401 })
    }
  })
}

/** 批量改状态，返回真正改动的条数；一条都没改时由页面决定提示什么 */
export async function updateUserStatus(ids: string[], status: UserStatus): Promise<number> {
  return withWrite(() => userDb.updateStatus(ids, status))
}

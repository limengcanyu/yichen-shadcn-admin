import { mockToggles, shouldFailList } from '@/api/mock/toggles'
import { mockUsers } from '@/api/mock/user-db'
import { delay } from '@/api/http'
import { ApiError } from '@/api/types'
import type { ListParams, ListResult, SortState } from '@/api/types'

export type UserStatus = 'active' | 'pending' | 'disabled'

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

  let rows = mockUsers.filter((user) => matchesKeyword(user, params.keyword ?? ''))

  if (params.status && params.status !== 'all') {
    rows = rows.filter((user) => user.status === params.status)
  }

  const sort = params.sort
  if (sort && SORTABLE_FIELDS.includes(sort.id as keyof UserRecord)) {
    // 复制一份再排，避免 sort 直接改动 mockUsers 的顺序（模块级数组被就地排序会污染其他请求）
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

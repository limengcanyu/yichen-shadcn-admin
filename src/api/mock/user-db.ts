import type { UserInput, UserRecord, UserStatus } from '@/api/users'

/**
 * 用户示例数据（内存库）。
 *
 * 用「姓 + 名」确定性拼出 57 条，而不是手写 57 个对象：
 * 手写的主要工作量在维护，改一列就要重排整段；拼装的数据能随时扩量，
 * 也能稳定复现「分页 6 页」「搜索命中 1 条」这类验收场景。
 * 顺序固定（不随机），否则每次刷新排序结果都变，测试无法断言。
 *
 * M4 起这里不再是只读数组，而是一个带写操作的小库：
 * 增删改都落在内存里，页面刷新即还原。真实项目把这里换成 HTTP 调用即可，
 * 上层（`api/users.ts`）的函数签名不用变。
 */
const SURNAMES = ['林', '陈', '张', '王', '赵', '周', '吴', '郑', '孙', '李', '徐', '马']

const GIVEN_NAMES = [
  '山',
  '默',
  '三丰',
  '砚',
  '岚',
  '予安',
  '之远',
  '清和',
  '慕白',
  '知节',
  '行舟',
  '半山',
]

const ROLES = ['超级管理员', '运营', '审计', '只读'] as const

const STATUSES: UserStatus[] = ['active', 'active', 'pending', 'disabled']

/** 基准时间：越靠后的行登录越早，排序时能看出明显顺序 */
const BASE_TIME = Date.UTC(2026, 11, 12, 1, 30)

const SEED_TOTAL = 57

function buildUsers(total: number): UserRecord[] {
  return Array.from({ length: total }, (_, index) => {
    // `?? 兜底` 是为了满足 noUncheckedIndexedAccess：取模一定在范围内，兜底值只是让类型收窄
    const surname = SURNAMES[index % SURNAMES.length] ?? '林'
    const given = GIVEN_NAMES[(index * 5) % GIVEN_NAMES.length] ?? '山'
    const name = `${surname}${given}`
    const serial = String(index + 1).padStart(2, '0')
    // 每 7 个里有一个「从未登录」，让空值分支也出现在真实列表里
    const lastLoginAt =
      index % 7 === 3 ? null : new Date(BASE_TIME - index * 5.5 * 60 * 60 * 1000).toISOString()

    return {
      id: `u_${serial}`,
      name,
      email: `user${serial}@yichen.local`,
      role: ROLES[index % ROLES.length] ?? '只读',
      status: STATUSES[index % STATUSES.length] ?? 'active',
      lastLoginAt,
    }
  })
}

let users: UserRecord[] = buildUsers(SEED_TOTAL)

/** 新建用户的 id 从这里递增，避免与种子数据的 `u_01..u_57` 撞号 */
let nextSerial = SEED_TOTAL + 1

/** 邮箱唯一性按「去空格 + 忽略大小写」判断，与后端唯一索引的语义保持一致 */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * 内存库。对外只暴露动作，不暴露内部数组，避免调用方直接 push 进来。
 * `list()` 返回副本：列表接口里是 `rows.sort(...)`，拿到源数组会被就地排序。
 */
export const userDb = {
  list(): UserRecord[] {
    return [...users]
  },

  findById(id: string): UserRecord | null {
    return users.find((user) => user.id === id) ?? null
  },

  findByEmail(email: string): UserRecord | null {
    const target = normalizeEmail(email)
    return users.find((user) => normalizeEmail(user.email) === target) ?? null
  },

  insert(input: UserInput): UserRecord {
    const serial = String(nextSerial).padStart(2, '0')
    nextSerial += 1

    const created: UserRecord = {
      id: `u_${serial}`,
      name: input.name.trim(),
      email: input.email.trim(),
      role: input.role,
      status: input.status,
      // 新用户还没登录过，这里不能编一个时间出来
      lastLoginAt: null,
    }

    // 插到最前面：默认顺序下新建的用户第一眼就能看到，不用翻页去找
    users = [created, ...users]
    return created
  },

  update(id: string, input: UserInput): UserRecord | null {
    const index = users.findIndex((user) => user.id === id)
    if (index < 0) return null

    const current = users[index]!
    const updated: UserRecord = {
      ...current,
      name: input.name.trim(),
      email: input.email.trim(),
      role: input.role,
      status: input.status,
    }

    users = [...users.slice(0, index), updated, ...users.slice(index + 1)]
    return updated
  },

  remove(id: string): boolean {
    const before = users.length
    users = users.filter((user) => user.id !== id)
    return users.length < before
  },

  /** 批量改状态，返回真正被改动的条数（不存在的 id 直接跳过） */
  updateStatus(ids: string[], status: UserStatus): number {
    const target = new Set(ids)
    let changed = 0

    users = users.map((user) => {
      if (!target.has(user.id) || user.status === status) return user
      changed += 1
      return { ...user, status }
    })

    return changed
  },

  /** 仅供测试：把数据恢复成初始 57 条，否则用例之间会互相污染 */
  reset(): void {
    users = buildUsers(SEED_TOTAL)
    nextSerial = SEED_TOTAL + 1
  },
}

/** 语义更清楚的别名，测试里 `beforeEach(resetUserDb)` 即可 */
export const resetUserDb = (): void => userDb.reset()

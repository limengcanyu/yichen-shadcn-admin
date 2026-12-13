import type { UserRecord, UserStatus } from '@/api/users'

/**
 * 用户示例数据。
 *
 * 用「姓 + 名 + 职务后缀」确定性拼出 57 条，而不是手写 57 个对象：
 * 手写的主要工作量在维护，改一列就要重排整段；拼装的数据能随时扩量，
 * 也能稳定复现「分页 6 页」「搜索命中 1 条」这类验收场景。
 * 顺序固定（不随机），否则每次刷新排序结果都变，测试无法断言。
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

/** 唯一的数据源。真实项目里这里换成后端返回，其余代码不用动 */
export const mockUsers: UserRecord[] = buildUsers(57)

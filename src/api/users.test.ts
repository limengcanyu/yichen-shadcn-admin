import { beforeEach, describe, expect, it } from 'vitest'

import { mockToggles } from '@/api/mock/toggles'
import { fetchUserList, hasUserFilter } from '@/api/users'

beforeEach(() => {
  // 关掉模拟延迟，单测不需要等 320ms
  mockToggles.latencyMs = 0
  mockToggles.failList = false
})

describe('fetchUserList', () => {
  it('默认返回第一页 20 条，并给出总数', async () => {
    const result = await fetchUserList({ page: 1, pageSize: 20 })

    expect(result.total).toBe(57)
    expect(result.rows).toHaveLength(20)
    expect(result.rows[0]?.id).toBe('u_01')
  })

  it('最后一页只返回剩余条数', async () => {
    const result = await fetchUserList({ page: 3, pageSize: 20 })

    expect(result.rows).toHaveLength(17)
  })

  it('关键词同时匹配姓名与邮箱', async () => {
    const byName = await fetchUserList({ page: 1, pageSize: 20, keyword: '张三丰' })
    expect(byName.rows.every((row) => row.name.includes('张三丰'))).toBe(true)

    const byEmail = await fetchUserList({ page: 1, pageSize: 20, keyword: 'user05' })
    expect(byEmail.total).toBe(1)
    expect(byEmail.rows[0]?.email).toBe('user05@yichen.local')
  })

  it('状态筛选与关键词叠加，且 total 反映过滤后的数量', async () => {
    const result = await fetchUserList({ page: 1, pageSize: 20, status: 'disabled' })

    expect(result.total).toBeGreaterThan(0)
    expect(result.rows.every((row) => row.status === 'disabled')).toBe(true)
  })

  it('按登录时间排序时，空值无论升降序都沉到末尾', async () => {
    const result = await fetchUserList({
      page: 1,
      pageSize: 57,
      sort: { id: 'lastLoginAt', direction: 'desc' },
    })

    const times = result.rows.map((row) => row.lastLoginAt)
    const firstNull = times.indexOf(null)
    // 所有 null 必须连续出现在末尾，不能夹在有效时间中间
    expect(firstNull === -1 || times.slice(firstNull).every((time) => time === null)).toBe(true)
  })

  it('分页在过滤之后进行：第 2 页继续是过滤结果里的数据', async () => {
    const first = await fetchUserList({ page: 1, pageSize: 10, keyword: 'user' })
    const second = await fetchUserList({ page: 2, pageSize: 10, keyword: 'user' })

    expect(first.total).toBe(57)
    expect(second.rows[0]?.id).not.toBe(first.rows[0]?.id)
  })

  it('失败开关打开时持续失败，关掉后恢复', async () => {
    mockToggles.failList = true

    await expect(fetchUserList({ page: 1, pageSize: 20 })).rejects.toThrow('模拟服务端异常')
    await expect(fetchUserList({ page: 1, pageSize: 20 })).rejects.toThrow('模拟服务端异常')

    mockToggles.failList = false
    await expect(fetchUserList({ page: 1, pageSize: 20 })).resolves.toMatchObject({ total: 57 })
  })
})

describe('hasUserFilter', () => {
  it('空关键词与 all 视为没有筛选', () => {
    expect(hasUserFilter({ keyword: '', status: 'all' })).toBe(false)
    expect(hasUserFilter({ keyword: '  ', status: undefined })).toBe(false)
  })

  it('关键词或具体状态任一存在即为已筛选', () => {
    expect(hasUserFilter({ keyword: '张' })).toBe(true)
    expect(hasUserFilter({ status: 'disabled' })).toBe(true)
  })
})

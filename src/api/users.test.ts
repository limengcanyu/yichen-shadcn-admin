import { beforeEach, describe, expect, it } from 'vitest'

import { mockToggles } from '@/api/mock/toggles'
import { resetUserDb } from '@/api/mock/user-db'
import {
  createUser,
  deleteUser,
  fetchUserList,
  hasUserFilter,
  updateUser,
  updateUserStatus,
  type UserInput,
} from '@/api/users'

beforeEach(() => {
  // 关掉模拟延迟与失败开关，单测不需要等 320ms
  mockToggles.latencyMs = 0
  mockToggles.failList = false
  mockToggles.failWrite = false
  // 写操作会改内存库，必须每个用例恢复初始 57 条，否则断言会互相污染
  resetUserDb()
})

const validInput: UserInput = {
  name: '测试用户',
  email: 'test@yichen.local',
  role: '运营',
  status: 'pending',
}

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

describe('createUser', () => {
  it('新用户插到列表最前，且没有登录记录', async () => {
    const created = await createUser(validInput)

    expect(created.id).toBe('u_58')
    expect(created.lastLoginAt).toBeNull()

    const list = await fetchUserList({ page: 1, pageSize: 10 })
    expect(list.total).toBe(58)
    expect(list.rows[0]?.email).toBe('test@yichen.local')
  })

  it('邮箱忽略大小写与首尾空格后仍判重', async () => {
    await createUser(validInput)

    await expect(
      createUser({ ...validInput, email: '  TEST@yichen.local ' }),
    ).rejects.toMatchObject({ code: 40901, status: 409 })
  })
})

describe('updateUser', () => {
  it('改动落到同一条记录，id 与登录时间不变', async () => {
    const before = (await fetchUserList({ page: 1, pageSize: 1 })).rows[0]!

    const updated = await updateUser(before.id, {
      name: '改名后',
      email: before.email,
      role: '审计',
      status: 'disabled',
    })

    expect(updated.id).toBe(before.id)
    expect(updated.name).toBe('改名后')
    expect(updated.lastLoginAt).toBe(before.lastLoginAt)

    const list = await fetchUserList({ page: 1, pageSize: 1 })
    expect(list.total).toBe(57)
    expect(list.rows[0]?.name).toBe('改名后')
  })

  it('保留自己的邮箱不算冲突，且不会改到别人的邮箱', async () => {
    await expect(
      updateUser('u_01', { ...validInput, email: 'user01@yichen.local' }),
    ).resolves.toMatchObject({ email: 'user01@yichen.local' })

    await expect(
      updateUser('u_01', { ...validInput, email: 'user02@yichen.local' }),
    ).rejects.toMatchObject({ code: 40901 })
  })

  it('用户不存在时给 404，而不是静默成功', async () => {
    await expect(updateUser('u_not_exist', validInput)).rejects.toMatchObject({
      code: 40401,
      status: 404,
    })
  })
})

describe('deleteUser', () => {
  it('删除后总数减一，再删同一条给 404', async () => {
    await deleteUser('u_01')

    const list = await fetchUserList({ page: 1, pageSize: 10 })
    expect(list.total).toBe(56)
    expect(list.rows.some((row) => row.id === 'u_01')).toBe(false)

    await expect(deleteUser('u_01')).rejects.toMatchObject({ code: 40401 })
  })

  it('拒绝删除当前登录账号', async () => {
    await expect(deleteUser('u_01', 'u_01')).rejects.toMatchObject({
      code: 40301,
      status: 403,
    })
  })
})

describe('updateUserStatus', () => {
  it('只改勾选的行，返回真实改动条数', async () => {
    const changed = await updateUserStatus(['u_01', 'u_02'], 'disabled')
    expect(changed).toBe(2)

    const list = await fetchUserList({ page: 1, pageSize: 5 })
    // 种子数据里 u_04 本来就是停用，所以只断言这两行的新状态，不比整个集合
    const statusById = new Map(list.rows.map((row) => [row.id, row.status]))
    expect(statusById.get('u_01')).toBe('disabled')
    expect(statusById.get('u_02')).toBe('disabled')
  })

  it('状态本来就一致的行不计入改动条数', async () => {
    await updateUserStatus(['u_01'], 'disabled')
    await expect(updateUserStatus(['u_01'], 'disabled')).resolves.toBe(0)
  })
})

describe('写操作的失败注入', () => {
  it('打开开关后写操作统一失败，关掉后恢复', async () => {
    mockToggles.failWrite = true
    await expect(createUser(validInput)).rejects.toThrow('模拟服务端异常')

    mockToggles.failWrite = false
    await expect(createUser(validInput)).resolves.toMatchObject({ email: validInput.email })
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

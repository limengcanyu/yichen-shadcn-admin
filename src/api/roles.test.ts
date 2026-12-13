import { beforeEach, describe, expect, it } from 'vitest'

import { MENU_IDS, resetMenuDb } from '@/api/mock/menu-db'
import { resetRoleDb } from '@/api/mock/role-db'
import { mockToggles } from '@/api/mock/toggles'
import { resetUserDb } from '@/api/mock/user-db'
import { ApiError } from '@/api/types'
import {
  countUsersByRole,
  createRole,
  deleteRole,
  fetchRoleList,
  fetchRoleOptions,
  updateRole,
  type RoleInput,
} from '@/api/roles'

function roleInput(patch: Partial<RoleInput> = {}): RoleInput {
  return {
    code: 'reporter',
    name: '报表员',
    status: 'active',
    menuIds: [MENU_IDS.dashboard],
    description: '只看报表',
    ...patch,
  }
}

function expectApiError(error: unknown, code: number) {
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).code).toBe(code)
}

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failList = false
  mockToggles.failWrite = false
  resetMenuDb()
  resetRoleDb()
  resetUserDb()
})

describe('fetchRoleList', () => {
  it('默认返回 4 个种子角色', async () => {
    const result = await fetchRoleList({ page: 1, pageSize: 10 })

    expect(result.total).toBe(4)
    expect(result.rows).toHaveLength(4)
  })

  it('关键词能命中 code 与说明，且忽略大小写', async () => {
    const byCode = await fetchRoleList({ page: 1, pageSize: 10, keyword: 'OPER' })
    const byDesc = await fetchRoleList({ page: 1, pageSize: 10, keyword: '只读查看' })

    expect(byCode.rows.map((role) => role.code)).toEqual(['operator'])
    expect(byDesc.rows.map((role) => role.code)).toEqual(['auditor'])
  })

  it('分页生效：每页 2 条时总数仍是 4', async () => {
    const result = await fetchRoleList({ page: 2, pageSize: 2 })

    expect(result.total).toBe(4)
    expect(result.rows).toHaveLength(2)
  })
})

describe('fetchRoleOptions', () => {
  it('返回 id / name / code，供用户表单下拉使用', async () => {
    const options = await fetchRoleOptions()

    expect(options).toHaveLength(4)
    expect(options[0]).toMatchObject({ id: 'r_super', code: 'super_admin' })
  })
})

describe('createRole', () => {
  it('正常创建并统一成小写 code', async () => {
    const created = await createRole(roleInput({ code: 'Report_Viewer' }))

    expect(created.code).toBe('report_viewer')
    expect(created.id).toBe('r_101')
    expect(created.builtin).toBe(false)
  })

  it('code 重复（忽略大小写）时抛 40902', async () => {
    try {
      await createRole(roleInput({ code: 'OPERATOR' }))
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40902)
    }
  })

  it('非法的菜单 id 会被过滤掉，不会写进角色', async () => {
    const created = await createRole(
      roleInput({ menuIds: [MENU_IDS.dashboard, 'm_not_exist', MENU_IDS.dashboard] }),
    )

    expect(created.menuIds).toEqual([MENU_IDS.dashboard])
  })
})

describe('updateRole', () => {
  it('内置角色不可修改，抛 40302', async () => {
    try {
      await updateRole('r_super', roleInput({ code: 'super_admin', name: '超级管理员' }))
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40302)
    }
  })

  it('角色不存在时抛 40403', async () => {
    try {
      await updateRole('r_missing', roleInput())
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40403)
    }
  })

  it('改名与权限能落库，code 不允许被改', async () => {
    const updated = await updateRole(
      'r_viewer',
      roleInput({ code: 'viewer_new', name: '只读账号', menuIds: [MENU_IDS.users] }),
    )

    expect(updated.name).toBe('只读账号')
    expect(updated.code).toBe('viewer')
    expect(updated.menuIds).toEqual([MENU_IDS.users])
  })
})

describe('deleteRole', () => {
  it('内置角色不可删除，抛 40302', async () => {
    try {
      await deleteRole('r_super')
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40302)
    }
  })

  it('还有用户在用时抛 40903', async () => {
    const role = await fetchRoleList({ page: 1, pageSize: 10, keyword: 'operator' })
    const target = role.rows[0]!

    expect(countUsersByRole(target)).toBeGreaterThan(0)

    try {
      await deleteRole(target.id)
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40903)
    }
  })

  it('没有用户引用的角色可以删掉，总数回到 4', async () => {
    const created = await createRole(roleInput())
    await deleteRole(created.id)

    expect((await fetchRoleList({ page: 1, pageSize: 10 })).total).toBe(4)
  })
})

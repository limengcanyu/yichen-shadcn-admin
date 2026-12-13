import { delay } from '@/api/http'
import { menuDb } from '@/api/mock/menu-db'
import { roleDb } from '@/api/mock/role-db'
import { mockToggles, shouldFailList, shouldFailWrite } from '@/api/mock/toggles'
import { userDb } from '@/api/mock/user-db'
import { ApiError } from '@/api/types'
import type { ListParams, ListResult, SortState } from '@/api/types'

export type RoleStatus = 'active' | 'disabled'

/**
 * 角色。
 *
 * `menuIds` 只存叶子菜单 id；父目录是否勾选由 `deriveCheckStates` 现算，
 * 所以不存在「父级勾了子级没勾」需要清理的脏状态。
 */
export interface RoleRecord {
  id: string
  /** 稳定标识，内置角色的过滤逻辑（super_admin）依赖它，创建后不可改 */
  code: string
  name: string
  status: RoleStatus
  menuIds: string[]
  /** 内置角色：不可删除、不可编辑（含权限） */
  builtin: boolean
  description: string
}

export interface RoleInput {
  code: string
  name: string
  status: RoleStatus
  menuIds: string[]
  description: string
}

export interface RoleListParams extends ListParams {
  status?: RoleStatus | 'all'
}

export const ROLE_STATUS_OPTIONS: { value: RoleStatus; label: string }[] = [
  { value: 'active', label: '启用' },
  { value: 'disabled', label: '停用' },
]

const SORTABLE_FIELDS: (keyof RoleRecord)[] = ['name', 'code', 'status']

function matchesKeyword(role: RoleRecord, keyword: string): boolean {
  const text = keyword.trim().toLowerCase()
  if (text.length === 0) return true
  return (
    role.name.toLowerCase().includes(text) ||
    role.code.toLowerCase().includes(text) ||
    role.description.toLowerCase().includes(text)
  )
}

function compare(a: RoleRecord, b: RoleRecord, sort: SortState): number {
  const field = sort.id as keyof RoleRecord
  const result = String(a[field]).localeCompare(String(b[field]), 'zh-Hans-CN')
  return sort.direction === 'asc' ? result : -result
}

/** 引用该角色的用户数：删除前提示与拦截都用它，避免「删了角色留下孤儿账号」 */
export function countUsersByRole(role: RoleRecord): number {
  // M5.7 之前用户还存角色名（`role`），这里按名字比较；换成 roleId 后改一行
  return userDb.list().filter((user) => user.role === role.name).length
}

export async function fetchRoleList(params: RoleListParams): Promise<ListResult<RoleRecord>> {
  await delay(mockToggles.latencyMs)

  if (shouldFailList()) {
    throw new ApiError('加载角色列表失败（已模拟服务端异常）', { status: 500 })
  }

  let rows = roleDb.list().filter((role) => matchesKeyword(role, params.keyword ?? ''))

  if (params.status && params.status !== 'all') {
    rows = rows.filter((role) => role.status === params.status)
  }

  if (params.sort && SORTABLE_FIELDS.includes(params.sort.id as keyof RoleRecord)) {
    rows = [...rows].sort((a, b) => compare(a, b, params.sort!))
  }

  const total = rows.length
  const start = (params.page - 1) * params.pageSize
  return { rows: rows.slice(start, start + params.pageSize), total }
}

/** 用户表单的角色下拉、权限提示都只需要 id 与名字 */
export async function fetchRoleOptions(): Promise<{ id: string; name: string; code: string }[]> {
  await delay(mockToggles.latencyMs)
  return roleDb.list().map((role) => ({ id: role.id, name: role.name, code: role.code }))
}

async function withWrite<T>(run: () => T): Promise<T> {
  await delay(mockToggles.latencyMs)

  if (shouldFailWrite()) {
    throw new ApiError('保存失败（已模拟服务端异常）', { status: 500 })
  }

  return run()
}

/** code 唯一（忽略大小写）：错误落到字段，页面据此把提示挂到 code 输入框下 */
function assertCodeAvailable(code: string, excludeId?: string): void {
  const existing = roleDb.findByCode(code)
  if (existing && existing.id !== excludeId) {
    throw new ApiError('该标识已被占用', { status: 409, code: 40902 })
  }
}

/** 只接受真实存在的菜单 id：前端传脏数据不该把角色配成半残状态 */
function sanitizeMenuIds(menuIds: string[]): string[] {
  const valid = new Set(menuDb.list().map((menu) => menu.id))
  return [...new Set(menuIds.filter((id) => valid.has(id)))]
}

export async function createRole(input: RoleInput): Promise<RoleRecord> {
  return withWrite(() => {
    assertCodeAvailable(input.code)
    return roleDb.insert({ ...input, menuIds: sanitizeMenuIds(input.menuIds) })
  })
}

export async function updateRole(id: string, input: RoleInput): Promise<RoleRecord> {
  return withWrite(() => {
    const current = roleDb.findById(id)
    if (!current) {
      throw new ApiError('角色不存在或已被删除', { status: 404, code: 40403 })
    }
    if (current.builtin) {
      throw new ApiError('内置角色不可修改', { status: 403, code: 40302 })
    }

    assertCodeAvailable(input.code, id)

    const updated = roleDb.update(id, { ...input, menuIds: sanitizeMenuIds(input.menuIds) })
    if (!updated) throw new ApiError('角色不存在或已被删除', { status: 404, code: 40403 })
    return updated
  })
}

export async function deleteRole(id: string): Promise<void> {
  return withWrite(() => {
    const role = roleDb.findById(id)
    if (!role) {
      throw new ApiError('角色不存在或已被删除', { status: 404, code: 40403 })
    }
    if (role.builtin) {
      throw new ApiError('内置角色不可删除', { status: 403, code: 40302 })
    }

    const used = countUsersByRole(role)
    if (used > 0) {
      throw new ApiError(`还有 ${used} 个用户属于该角色，先调整这些用户的角色`, {
        status: 409,
        code: 40903,
      })
    }

    roleDb.remove(id)
  })
}

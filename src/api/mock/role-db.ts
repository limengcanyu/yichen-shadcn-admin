import { MENU_IDS } from '@/api/mock/menu-db'
import type { RoleInput, RoleRecord } from '@/api/roles'

/**
 * 角色种子（内存库）。
 *
 * `menuIds` 只存叶子菜单：目录的勾选状态由子级推导，
 * 存进去只会制造「父勾了子没勾」的矛盾数据（见 lib/tree.ts 的 deriveCheckStates）。
 *
 * 超级管理员把全量菜单也存了一份：虽然过滤时走 code 旁路，
 * 但角色详情页要展示它到底拥有什么，空数组会让界面看起来像配置丢了。
 */
const ALL_MENU_IDS: string[] = [
  MENU_IDS.dashboard,
  MENU_IDS.styleguide,
  MENU_IDS.users,
  MENU_IDS.roles,
  MENU_IDS.menus,
]

const SEED_ROLES: RoleRecord[] = [
  {
    id: 'r_super',
    code: 'super_admin',
    name: '超级管理员',
    status: 'active',
    menuIds: [...ALL_MENU_IDS],
    builtin: true,
    description: '内置角色，拥有全部菜单权限，不可删除与修改权限',
  },
  {
    id: 'r_operator',
    code: 'operator',
    name: '运营',
    status: 'active',
    menuIds: [MENU_IDS.dashboard, MENU_IDS.styleguide, MENU_IDS.users],
    builtin: false,
    description: '日常运营，可管理用户',
  },
  {
    id: 'r_auditor',
    code: 'auditor',
    name: '审计',
    status: 'active',
    menuIds: [MENU_IDS.dashboard, MENU_IDS.styleguide, MENU_IDS.users],
    builtin: false,
    description: '只读查看用户数据，不做写入',
  },
  {
    id: 'r_viewer',
    code: 'viewer',
    name: '只读',
    status: 'active',
    menuIds: [MENU_IDS.dashboard, MENU_IDS.styleguide],
    builtin: false,
    description: '仅可访问总览',
  },
]

let roles: RoleRecord[] = SEED_ROLES.map((role) => ({ ...role, menuIds: [...role.menuIds] }))

let nextSerial = 101

/** code 唯一性忽略大小写：`OPERATOR` 与 `operator` 视为同一个标识 */
function normalizeCode(code: string): string {
  return code.trim().toLowerCase()
}

export const roleDb = {
  list(): RoleRecord[] {
    return roles.map((role) => ({ ...role, menuIds: [...role.menuIds] }))
  },

  findById(id: string): RoleRecord | null {
    const role = roles.find((item) => item.id === id)
    return role ? { ...role, menuIds: [...role.menuIds] } : null
  },

  findByCode(code: string, excludeId?: string): RoleRecord | null {
    const target = normalizeCode(code)
    return (
      roles.find((role) => normalizeCode(role.code) === target && role.id !== excludeId) ?? null
    )
  },

  insert(input: RoleInput): RoleRecord {
    const created: RoleRecord = {
      id: `r_${nextSerial}`,
      code: normalizeCode(input.code),
      name: input.name.trim(),
      status: input.status,
      menuIds: [...input.menuIds],
      builtin: false,
      description: input.description.trim(),
    }
    nextSerial += 1

    roles = [...roles, created]
    return created
  },

  update(id: string, input: RoleInput): RoleRecord | null {
    const index = roles.findIndex((role) => role.id === id)
    if (index < 0) return null

    const current = roles[index]!
    const updated: RoleRecord = {
      ...current,
      // code 与 builtin 都不接受前端修改：一个是稳定标识，一个是内置保护
      code: current.code,
      name: input.name.trim(),
      status: input.status,
      menuIds: [...input.menuIds],
      description: input.description.trim(),
    }

    roles = [...roles.slice(0, index), updated, ...roles.slice(index + 1)]
    return { ...updated, menuIds: [...updated.menuIds] }
  },

  remove(id: string): boolean {
    const before = roles.length
    roles = roles.filter((role) => role.id !== id)
    return roles.length < before
  },

  /** 仅供测试：恢复 4 个种子角色 */
  reset(): void {
    roles = SEED_ROLES.map((role) => ({ ...role, menuIds: [...role.menuIds] }))
    nextSerial = 101
  },
}

export const resetRoleDb = (): void => roleDb.reset()

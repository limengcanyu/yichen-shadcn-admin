import type { MenuInput, MenuRecord } from '@/api/menus'

/**
 * 菜单种子（内存库）。
 *
 * 结构与现有侧边栏保持一致：两个目录、五个菜单页。
 * 目录的 `path` 留空——它只用于分组，没有自己的页面；
 * 菜单行的 `permission` 先占位落库，M6 做按钮级权限时才会被读取。
 *
 * id 用手写常量而不是自增序号：角色种子要按 id 引用菜单，
 * 序号一旦随数据量变化，权限配置就会整体错位。
 */
export const MENU_IDS = {
  overview: 'm_overview',
  dashboard: 'm_dashboard',
  styleguide: 'm_styleguide',
  system: 'm_system',
  users: 'm_users',
  roles: 'm_roles',
  menus: 'm_menus',
} as const

const SEED_MENUS: MenuRecord[] = [
  {
    id: MENU_IDS.overview,
    parentId: null,
    title: '总览',
    path: '',
    type: 'dir',
    icon: null,
    order: 1,
    permission: null,
  },
  {
    id: MENU_IDS.dashboard,
    parentId: MENU_IDS.overview,
    title: '工作台',
    path: '/',
    type: 'menu',
    icon: 'dashboard',
    order: 1,
    permission: 'dashboard:view',
  },
  {
    id: MENU_IDS.styleguide,
    parentId: MENU_IDS.overview,
    title: '样式指南',
    path: '/styleguide',
    type: 'menu',
    icon: 'palette',
    order: 2,
    permission: 'styleguide:view',
  },
  {
    id: MENU_IDS.system,
    parentId: null,
    title: '系统管理',
    path: '',
    type: 'dir',
    icon: null,
    order: 2,
    permission: null,
  },
  {
    id: MENU_IDS.users,
    parentId: MENU_IDS.system,
    title: '用户管理',
    path: '/system/users',
    type: 'menu',
    icon: 'users',
    order: 1,
    permission: 'system:user:query',
  },
  {
    id: MENU_IDS.roles,
    parentId: MENU_IDS.system,
    title: '角色管理',
    path: '/system/roles',
    type: 'menu',
    icon: 'shield',
    order: 2,
    permission: 'system:role:query',
  },
  {
    id: MENU_IDS.menus,
    parentId: MENU_IDS.system,
    title: '菜单管理',
    path: '/system/menus',
    type: 'menu',
    icon: 'list-tree',
    order: 3,
    permission: 'system:menu:query',
  },
]

let menus: MenuRecord[] = SEED_MENUS.map((menu) => ({ ...menu }))

/** 新建菜单的 id 从 m_101 起，避开手写种子，肉眼也能区分 */
let nextSerial = 101

/** 对外只暴露动作；`list()` 回副本，防止调用方 sort 时把源数组排乱 */
export const menuDb = {
  list(): MenuRecord[] {
    return menus.map((menu) => ({ ...menu }))
  },

  findById(id: string): MenuRecord | null {
    return menus.find((menu) => menu.id === id) ?? null
  },

  /** 路径唯一性只针对菜单页：目录的 path 为空，不参与比较 */
  findByPath(path: string, excludeId?: string): MenuRecord | null {
    const target = path.trim()
    if (target.length === 0) return null
    return (
      menus.find((menu) => menu.path === target && menu.id !== excludeId && menu.type === 'menu') ??
      null
    )
  },

  childrenOf(id: string): MenuRecord[] {
    return menus.filter((menu) => menu.parentId === id)
  },

  insert(input: MenuInput): MenuRecord {
    const created: MenuRecord = {
      id: `m_${nextSerial}`,
      parentId: input.parentId,
      title: input.title.trim(),
      path: input.path.trim(),
      type: input.type,
      icon: input.icon,
      order: input.order,
      permission: input.permission,
    }
    nextSerial += 1

    menus = [...menus, created]
    return { ...created }
  },

  update(id: string, input: MenuInput): MenuRecord | null {
    const index = menus.findIndex((menu) => menu.id === id)
    if (index < 0) return null

    const updated: MenuRecord = {
      ...menus[index]!,
      parentId: input.parentId,
      title: input.title.trim(),
      path: input.path.trim(),
      type: input.type,
      icon: input.icon,
      order: input.order,
      permission: input.permission,
    }

    menus = [...menus.slice(0, index), updated, ...menus.slice(index + 1)]
    return { ...updated }
  },

  remove(id: string): boolean {
    const before = menus.length
    menus = menus.filter((menu) => menu.id !== id)
    return menus.length < before
  },

  /** 仅供测试：恢复成 7 条种子，避免用例之间互相污染 */
  reset(): void {
    menus = SEED_MENUS.map((menu) => ({ ...menu }))
    nextSerial = 101
  },
}

export const resetMenuDb = (): void => menuDb.reset()

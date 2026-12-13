import { delay } from '@/api/http'
import { menuDb } from '@/api/mock/menu-db'
import { roleDb } from '@/api/mock/role-db'
import { mockToggles, shouldFailList, shouldFailWrite } from '@/api/mock/toggles'
import { ApiError } from '@/api/types'
import { buildTree, collectDescendantIds, flattenTree } from '@/lib/tree'

export type MenuType = 'dir' | 'menu'

/**
 * 菜单即权限：`path` 既是导航地址，也是访问判据。
 *
 * `permission` 先占位落库（M6 做按钮级权限时才读），
 * 现在加字段的成本是一行，等到 M6 再加就要迁移数据与表单。
 */
export interface MenuRecord {
  id: string
  parentId: string | null
  title: string
  /** 目录为空字符串：它只做分组，没有页面 */
  path: string
  type: MenuType
  /** 图标白名单键，见 lib/nav-icons.ts */
  icon: string | null
  order: number
  permission: string | null
}

/** 表单载荷：id 由服务端生成 */
export interface MenuInput {
  parentId: string | null
  title: string
  path: string
  type: MenuType
  icon: string | null
  order: number
  permission: string | null
}

export const MENU_TYPE_OPTIONS: { value: MenuType; label: string }[] = [
  { value: 'dir', label: '目录' },
  { value: 'menu', label: '菜单页' },
]

/**
 * 扁平数组按「树的前序」排：接口出的顺序就是界面自上而下的顺序。
 * 只按 order 全局排会把子节点和别的目录的节点混在一起，
 * 交给 lib/tree 的 buildTree/flattenTree 后，父级之后紧跟自己的子级。
 */
function sortMenus(list: MenuRecord[]): MenuRecord[] {
  return flattenTree(buildTree(list)).map((node) => node.item)
}

/**
 * 当前会话可见的菜单。
 *
 * `roleId` 由调用方（`useMyMenus`）从会话里取：接口层不反向依赖 auth store，
 * 这样单测可以直接传角色 id，不用先造一个登录态。
 * 接真实后端时这个参数会消失——后端从 token 里解析，这里只是 Mock 的替代方案。
 */
export async function fetchMyMenus(roleId: string | null): Promise<MenuRecord[]> {
  await delay(mockToggles.latencyMs)

  if (shouldFailList()) {
    throw new ApiError('加载导航失败（已模拟服务端异常），关闭「模拟失败」后重试', {
      status: 500,
    })
  }

  if (!roleId) return []

  const role = roleDb.findById(roleId)
  // 角色被删了但会话还在：按「没有任何权限」处理，比抛错更符合真实处境
  if (!role) return []

  const all = menuDb.list()
  if (role.code === 'super_admin') return sortMenus(all)

  const allowed = new Set(role.menuIds)
  const byId = new Map(all.map((menu) => [menu.id, menu]))

  // 补齐祖先：只存叶子的约定下，父目录必须自动带出来，否则建树后菜单会挂不上
  for (const menuId of role.menuIds) {
    let current = byId.get(menuId)?.parentId ?? null
    while (current) {
      allowed.add(current)
      current = byId.get(current)?.parentId ?? null
    }
  }

  return sortMenus(all.filter((menu) => allowed.has(menu.id)))
}

/** 菜单管理用：全量，前端自己建树 */
export async function fetchMenuList(): Promise<MenuRecord[]> {
  await delay(mockToggles.latencyMs)

  if (shouldFailList()) {
    throw new ApiError('加载菜单失败（已模拟服务端异常）', { status: 500 })
  }

  return sortMenus(menuDb.list())
}

async function withWrite<T>(run: () => T): Promise<T> {
  await delay(mockToggles.latencyMs)

  if (shouldFailWrite()) {
    throw new ApiError('保存失败（已模拟服务端异常）', { status: 500 })
  }

  return run()
}

function assertPathAvailable(path: string, type: MenuType, excludeId?: string): void {
  if (type !== 'menu') return
  if (!path.startsWith('/')) {
    throw new ApiError('菜单路径必须以 / 开头', { status: 400, code: 40001 })
  }
  if (menuDb.findByPath(path, excludeId)) {
    throw new ApiError('该路径已存在', { status: 409, code: 40905 })
  }
}

function assertParent(parentId: string | null, selfId?: string): void {
  if (!parentId) return

  if (parentId === selfId) {
    throw new ApiError('不能把菜单挂到自己下面', { status: 409, code: 40906 })
  }

  const parent = menuDb.findById(parentId)
  if (!parent) {
    throw new ApiError('上级菜单不存在', { status: 404, code: 40402 })
  }
  if (parent.type !== 'dir') {
    throw new ApiError('只有目录可以包含子菜单', { status: 409, code: 40906 })
  }

  // 挂到自己的后代下面会形成环，建树时整棵子树都会消失
  if (selfId && collectDescendantIds(menuDb.list(), selfId).includes(parentId)) {
    throw new ApiError('不能把菜单挂到自己的子菜单下', { status: 409, code: 40906 })
  }
}

export async function createMenu(input: MenuInput): Promise<MenuRecord> {
  return withWrite(() => {
    assertParent(input.parentId)
    assertPathAvailable(input.path, input.type)
    return menuDb.insert(input)
  })
}

export async function updateMenu(id: string, input: MenuInput): Promise<MenuRecord> {
  return withWrite(() => {
    if (!menuDb.findById(id)) {
      throw new ApiError('菜单不存在或已被删除', { status: 404, code: 40402 })
    }
    if (input.type === 'menu' && menuDb.childrenOf(id).length > 0) {
      throw new ApiError('该目录下还有子菜单，不能改成菜单页', { status: 409, code: 40907 })
    }

    assertParent(input.parentId, id)
    assertPathAvailable(input.path, input.type, id)

    const updated = menuDb.update(id, input)
    if (!updated) throw new ApiError('菜单不存在或已被删除', { status: 404, code: 40402 })
    return updated
  })
}

export async function deleteMenu(id: string): Promise<void> {
  return withWrite(() => {
    if (menuDb.childrenOf(id).length > 0) {
      throw new ApiError('该菜单下还有子菜单，先删除子菜单', { status: 409, code: 40904 })
    }
    if (!menuDb.remove(id)) {
      throw new ApiError('菜单不存在或已被删除', { status: 404, code: 40402 })
    }
  })
}

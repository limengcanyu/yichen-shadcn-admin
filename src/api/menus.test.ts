import { beforeEach, describe, expect, it } from 'vitest'

import { ApiError } from '@/api/types'
import { MENU_IDS, resetMenuDb } from '@/api/mock/menu-db'
import { mockToggles } from '@/api/mock/toggles'
import { resetRoleDb } from '@/api/mock/role-db'
import {
  createMenu,
  deleteMenu,
  fetchMenuList,
  fetchMyMenus,
  updateMenu,
  type MenuInput,
} from '@/api/menus'

function menuInput(patch: Partial<MenuInput> = {}): MenuInput {
  return {
    parentId: MENU_IDS.system,
    title: '报表',
    path: '/system/reports',
    type: 'menu',
    icon: 'list-tree',
    order: 4,
    permission: null,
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
})

describe('fetchMyMenus', () => {
  it('超级管理员拿到全部菜单', async () => {
    const menus = await fetchMyMenus('r_super')

    expect(menus).toHaveLength(7)
  })

  it('没有角色或角色已失效时返回空数组，不抛错', async () => {
    expect(await fetchMyMenus(null)).toEqual([])
    expect(await fetchMyMenus('r_missing')).toEqual([])
  })

  it('普通角色只拿到被授权的叶子，父目录自动补齐', async () => {
    const ids = (await fetchMyMenus('r_viewer')).map((menu) => menu.id)

    // 只读角色只有两个叶子，但「总览」目录必须跟着出来，否则树挂不上
    expect(ids).toEqual([MENU_IDS.overview, MENU_IDS.dashboard, MENU_IDS.styleguide])
  })

  it('授权的菜单分散在不同目录时，两个父目录都补齐，未授权的兄弟菜单不出现', async () => {
    const ids = (await fetchMyMenus('r_operator')).map((menu) => menu.id)

    expect(ids).toEqual([
      MENU_IDS.overview,
      MENU_IDS.dashboard,
      MENU_IDS.styleguide,
      MENU_IDS.system,
      MENU_IDS.users,
    ])
    expect(ids).not.toContain(MENU_IDS.roles)
  })
})

describe('fetchMenuList', () => {
  it('返回全部 7 条并按 order 排序', async () => {
    const menus = await fetchMenuList()

    expect(menus).toHaveLength(7)
    expect(menus.map((menu) => menu.order)).toEqual([1, 1, 2, 2, 1, 2, 3])
  })

  it('模拟异常开关打开时抛 500', async () => {
    mockToggles.failList = true

    await expect(fetchMenuList()).rejects.toBeInstanceOf(ApiError)
  })
})

describe('createMenu', () => {
  it('正常创建，id 从 m_101 起', async () => {
    const created = await createMenu(menuInput())

    expect(created.id).toBe('m_101')
    expect((await fetchMenuList()).some((menu) => menu.id === created.id)).toBe(true)
  })

  it('路径重复时抛 40905', async () => {
    try {
      await createMenu(menuInput({ path: '/system/users' }))
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40905)
    }
  })

  it('菜单路径不以 / 开头时抛 40001', async () => {
    try {
      await createMenu(menuInput({ path: 'system/reports' }))
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40001)
    }
  })

  it('父级是菜单页时抛 40906', async () => {
    try {
      await createMenu(menuInput({ parentId: MENU_IDS.users }))
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40906)
    }
  })
})

describe('updateMenu', () => {
  it('不存在时抛 40402', async () => {
    try {
      await updateMenu('m_missing', menuInput())
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40402)
    }
  })

  it('目录还有子菜单时不能改成菜单页，抛 40907', async () => {
    try {
      await updateMenu(
        MENU_IDS.system,
        menuInput({ type: 'menu', path: '/system', parentId: null, title: '系统管理' }),
      )
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40907)
    }
  })

  it('不能把菜单挂到自己的子菜单下，抛 40906', async () => {
    const child = await createMenu(menuInput({ parentId: MENU_IDS.system, path: '/system/r1' }))

    try {
      await updateMenu(MENU_IDS.system, {
        parentId: child.id,
        title: '系统管理',
        path: '',
        type: 'dir',
        icon: null,
        order: 2,
        permission: null,
      })
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40906)
    }
  })

  it('改标题与排序后能读到新值，路径保持唯一校验且排除自身', async () => {
    const updated = await updateMenu(MENU_IDS.users, {
      parentId: MENU_IDS.system,
      title: '账号管理',
      path: '/system/users',
      type: 'menu',
      icon: 'users',
      order: 5,
      permission: 'system:user:query',
    })

    expect(updated.title).toBe('账号管理')
    expect(updated.order).toBe(5)
  })
})

describe('deleteMenu', () => {
  it('还有子菜单时抛 40904', async () => {
    try {
      await deleteMenu(MENU_IDS.system)
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40904)
    }
  })

  it('删叶子后总数减一，再删一次抛 40402', async () => {
    await deleteMenu(MENU_IDS.menus)
    expect(await fetchMenuList()).toHaveLength(6)

    try {
      await deleteMenu(MENU_IDS.menus)
      expect.unreachable()
    } catch (error) {
      expectApiError(error, 40402)
    }
  })
})

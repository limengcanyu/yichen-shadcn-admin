import { matchRoutes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { routes } from '@/app/router'
import { menuDb } from '@/api/mock/menu-db'

/**
 * 菜单与路由的一致性。
 *
 * 菜单是数据、路由是代码，两者一旦错位，用户看到的是「点了没反应」或 404，
 * 而这在评审时最难发现。这里不做运行时告警：一条单测就够，
 * 配了菜单却没页面会直接红。
 */
describe('菜单种子与路由表', () => {
  it('每个菜单页的 path 都能在路由表里匹配到', () => {
    const menuNodes = menuDb.list().filter((menu) => menu.type === 'menu')

    expect(menuNodes.length).toBeGreaterThan(0)
    for (const menu of menuNodes) {
      expect(matchRoutes(routes, menu.path), `${menu.title} -> ${menu.path}`).not.toBeNull()
    }
  })

  it('目录不带路径，菜单页的路径都以 / 开头', () => {
    for (const menu of menuDb.list()) {
      if (menu.type === 'dir') expect(menu.path).toBe('')
      else expect(menu.path.startsWith('/')).toBe(true)
    }
  })
})

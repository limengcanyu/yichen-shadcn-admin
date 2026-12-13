import { describe, expect, it } from 'vitest'

import type { MenuRecord } from '@/api/menus'
import { buildNavGroups } from '@/components/layout/nav-config'
import { FALLBACK_NAV_ICON, NAV_ICONS } from '@/lib/nav-icons'

function menu(patch: Partial<MenuRecord> & Pick<MenuRecord, 'id' | 'title'>): MenuRecord {
  return {
    parentId: null,
    path: '',
    type: 'menu',
    icon: null,
    order: 1,
    permission: null,
    ...patch,
  }
}

describe('buildNavGroups', () => {
  it('一级目录成为分组标题，菜单按顺序进组', () => {
    const groups = buildNavGroups([
      menu({ id: 'g1', title: '总览', type: 'dir', order: 1 }),
      menu({ id: 'm1', title: '工作台', path: '/', parentId: 'g1', order: 1, icon: 'dashboard' }),
      menu({ id: 'm2', title: '样式指南', path: '/styleguide', parentId: 'g1', order: 2 }),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0]?.label).toBe('总览')
    expect(groups[0]?.items.map((item) => item.path)).toEqual(['/', '/styleguide'])
  })

  it('三层结构拍平进同一组，不会因为导航只支持两级而丢菜单', () => {
    const groups = buildNavGroups([
      menu({ id: 'g1', title: '系统管理', type: 'dir' }),
      menu({ id: 'g2', title: '权限', type: 'dir', parentId: 'g1', order: 2 }),
      menu({ id: 'm1', title: '用户管理', path: '/system/users', parentId: 'g1' }),
      menu({ id: 'm2', title: '角色管理', path: '/system/roles', parentId: 'g2' }),
    ])

    expect(groups[0]?.items.map((item) => item.path)).toEqual(['/system/users', '/system/roles'])
  })

  it('空目录不产出分组', () => {
    const groups = buildNavGroups([menu({ id: 'g1', title: '空目录', type: 'dir' })])

    expect(groups).toEqual([])
  })

  it('顶层直接是菜单时分组标题留空，由渲染层跳过', () => {
    const groups = buildNavGroups([menu({ id: 'm1', title: '工作台', path: '/' })])

    expect(groups[0]?.label).toBe('')
    expect(groups[0]?.items).toHaveLength(1)
  })

  it('图标走白名单，未知名字退化成兜底图标', () => {
    const groups = buildNavGroups([
      menu({ id: 'm1', title: '用户', path: '/system/users', icon: 'users' }),
      menu({ id: 'm2', title: '未知', path: '/x', icon: 'not-in-whitelist' }),
    ])

    // 两个顶层菜单各自成组，第二项落在第二个分组里
    expect(groups[0]?.items[0]?.icon).toBe(NAV_ICONS.users)
    expect(groups[1]?.items[0]?.icon).toBe(FALLBACK_NAV_ICON)
  })
})

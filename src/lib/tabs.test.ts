import { describe, expect, it } from 'vitest'

import {
  closeOthersInTabs,
  closeRightInTabs,
  filterAllowedTabs,
  HOME_PATH,
  MAX_TABS,
  nextPathAfterClose,
  normalizeTabs,
  upsertTab,
  type TabItem,
} from '@/lib/tabs'

function tab(path: string, search = '', version = 0): TabItem {
  return { path, search, version }
}

describe('upsertTab', () => {
  it('新路径追加，同路径只更新 search', () => {
    const once = upsertTab([], '/system/users', '?page=2')
    expect(once).toEqual([tab('/system/users', '?page=2')])

    const twice = upsertTab(once, '/system/users', 'page=3')
    expect(twice).toEqual([tab('/system/users', '?page=3')])
  })

  it('首页永远排第一', () => {
    const tabs = upsertTab([tab('/system/users')], HOME_PATH, '')
    expect(tabs.map((item) => item.path)).toEqual([HOME_PATH, '/system/users'])
  })

  it('超过上限时淘汰最左的非首页页签，首页保留', () => {
    let tabs: TabItem[] = [tab(HOME_PATH)]
    for (let index = 0; index < MAX_TABS; index += 1) {
      tabs = upsertTab(tabs, `/page-${index}`, '')
    }

    expect(tabs).toHaveLength(MAX_TABS)
    expect(tabs[0]?.path).toBe(HOME_PATH)
    expect(tabs.some((item) => item.path === '/page-0')).toBe(false)
    expect(tabs.at(-1)?.path).toBe(`/page-${MAX_TABS - 1}`)
  })
})

describe('关闭后的落点', () => {
  const tabs = [tab(HOME_PATH), tab('/a'), tab('/b'), tab('/c')]

  it('关闭当前页优先落到右邻', () => {
    expect(nextPathAfterClose(tabs, '/b', '/b')).toBe('/c')
  })

  it('没有右邻落到左邻', () => {
    expect(nextPathAfterClose(tabs, '/c', '/c')).toBe('/b')
  })

  it('只剩首页时落到首页', () => {
    expect(nextPathAfterClose([tab(HOME_PATH), tab('/a')], '/a', '/a')).toBe(HOME_PATH)
  })

  it('关闭非当前页不影响落点', () => {
    expect(nextPathAfterClose(tabs, '/a', '/c')).toBeNull()
  })
})

describe('批量关闭', () => {
  const tabs = [tab(HOME_PATH), tab('/a'), tab('/b'), tab('/c')]

  it('关闭其他保留首页与目标页', () => {
    expect(closeOthersInTabs(tabs, '/b').map((item) => item.path)).toEqual([HOME_PATH, '/b'])
  })

  it('关闭右侧保留目标页及左侧', () => {
    expect(closeRightInTabs(tabs, '/b').map((item) => item.path)).toEqual([HOME_PATH, '/a', '/b'])
  })

  it('目标页不存在时保持原数组', () => {
    expect(closeOthersInTabs(tabs, '/missing')).toBe(tabs)
    expect(closeRightInTabs(tabs, '/missing')).toBe(tabs)
  })
})

describe('权限过滤与反序列化', () => {
  it('只保留有权限的页签', () => {
    const tabs = [tab(HOME_PATH), tab('/system/users'), tab('/styleguide')]
    expect(filterAllowedTabs(tabs, [HOME_PATH, '/styleguide'])).toEqual([
      tab(HOME_PATH),
      tab('/styleguide'),
    ])
  })

  it('丢弃损坏项、去重并把首页置顶', () => {
    const normalized = normalizeTabs([
      { path: '/a', search: '?x=1', version: 2 },
      { path: '/a', search: '?x=2', version: 3 },
      { path: '/login', search: '' },
      { path: 42 },
      { path: '/', search: '', version: 0 },
      null,
    ])

    expect(normalized).toEqual([tab(HOME_PATH), tab('/a', '?x=1', 2)])
  })

  it('非数组输入返回空数组', () => {
    expect(normalizeTabs(undefined)).toEqual([])
    expect(normalizeTabs('nope')).toEqual([])
  })
})

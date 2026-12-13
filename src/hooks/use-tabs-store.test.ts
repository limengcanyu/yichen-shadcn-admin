import { beforeEach, describe, expect, it } from 'vitest'

import { useTabsStore } from '@/hooks/use-tabs-store'
import { HOME_PATH } from '@/lib/tabs'

const ALLOWED = [HOME_PATH, '/styleguide', '/system/users', '/system/roles']

beforeEach(() => {
  localStorage.clear()
  useTabsStore.setState({ tabs: [], activePath: null })
})

describe('useTabsStore', () => {
  it('同步当前地址时开签，重复路径只更新 search', () => {
    const { syncActive } = useTabsStore.getState()
    syncActive('/system/users', '?page=2', ALLOWED)
    syncActive('/system/users', '?page=3', ALLOWED)

    const state = useTabsStore.getState()
    expect(state.tabs).toHaveLength(1)
    expect(state.tabs[0]).toMatchObject({ path: '/system/users', search: '?page=3' })
    expect(state.activePath).toBe('/system/users')
  })

  it('无权限路径不开签，并清掉历史里失效的页签', () => {
    useTabsStore.setState({
      tabs: [
        { path: HOME_PATH, search: '', version: 0 },
        { path: '/system/users', search: '', version: 0 },
      ],
      activePath: HOME_PATH,
    })

    // 模拟权限被收回：允许列表里只剩首页
    useTabsStore.getState().syncActive('/403', '', [HOME_PATH])

    expect(useTabsStore.getState().tabs.map((tab) => tab.path)).toEqual([HOME_PATH])
    expect(useTabsStore.getState().activePath).toBeNull()
  })

  it('关闭当前页返回右邻路径，并更新 activePath', () => {
    useTabsStore.setState({
      tabs: [
        { path: HOME_PATH, search: '', version: 0 },
        { path: '/styleguide', search: '', version: 0 },
        { path: '/system/users', search: '?page=2', version: 0 },
      ],
      activePath: '/styleguide',
    })

    const next = useTabsStore.getState().close('/styleguide')

    expect(next).toBe('/system/users')
    expect(useTabsStore.getState().activePath).toBe('/system/users')
    expect(useTabsStore.getState().tabs).toHaveLength(2)
  })

  it('首页不可关闭', () => {
    useTabsStore.setState({
      tabs: [{ path: HOME_PATH, search: '', version: 0 }],
      activePath: HOME_PATH,
    })

    expect(useTabsStore.getState().close(HOME_PATH)).toBeNull()
    expect(useTabsStore.getState().tabs).toHaveLength(1)
  })

  it('刷新只增加当前页的计数', () => {
    useTabsStore.setState({
      tabs: [
        { path: HOME_PATH, search: '', version: 0 },
        { path: '/styleguide', search: '', version: 0 },
      ],
      activePath: HOME_PATH,
    })

    useTabsStore.getState().refresh('/styleguide')

    expect(useTabsStore.getState().tabs[0]?.version).toBe(0)
    expect(useTabsStore.getState().tabs[1]?.version).toBe(1)
  })
})

describe('useTabsStore 批量关闭', () => {
  beforeEach(() => {
    useTabsStore.setState({
      tabs: [
        { path: HOME_PATH, search: '', version: 0 },
        { path: '/styleguide', search: '', version: 0 },
        { path: '/system/users', search: '', version: 0 },
      ],
      activePath: '/styleguide',
    })
  })

  it('关闭其他保留首页与目标页，并把目标页设为当前', () => {
    useTabsStore.getState().closeOthers('/system/users')

    const state = useTabsStore.getState()
    expect(state.tabs.map((tab) => tab.path)).toEqual([HOME_PATH, '/system/users'])
    expect(state.activePath).toBe('/system/users')
  })

  it('关闭右侧只留目标页及其左边，当前页被关掉时切到目标页', () => {
    useTabsStore.getState().closeRight('/styleguide')

    const state = useTabsStore.getState()
    expect(state.tabs.map((tab) => tab.path)).toEqual([HOME_PATH, '/styleguide'])
    expect(state.activePath).toBe('/styleguide')
  })
})

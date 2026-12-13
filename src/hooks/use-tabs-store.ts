import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  closeOthersInTabs,
  closeRightInTabs,
  filterAllowedTabs,
  HOME_PATH,
  nextPathAfterClose,
  normalizeTabs,
  upsertTab,
  type TabItem,
} from '@/lib/tabs'

interface TabsState {
  tabs: TabItem[]
  /** 最近一次同步的当前路径；真实激活态仍以 location 为准 */
  activePath: string | null
  /**
   * 把当前地址同步进页签：
   * - 不在 allowedPaths 里的路径（403/404/登录页）不开签；
   * - 顺手清掉持久化里已经没有权限的页签。
   */
  syncActive: (path: string, search: string, allowedPaths: readonly string[]) => void
  /** 关闭页签；关的是当前页时返回下一步该去的路径，否则返回 null */
  close: (path: string) => string | null
  closeOthers: (path: string) => void
  closeRight: (path: string) => void
  /** 只增加刷新计数，数据重取由调用方负责 */
  refresh: (path: string) => void
}

export const useTabsStore = create<TabsState>()(
  persist(
    (set, get) => ({
      tabs: [],
      activePath: null,

      syncActive: (path, search, allowedPaths) => {
        const state = get()
        const allowedTabs = filterAllowedTabs(state.tabs, allowedPaths)

        if (!allowedPaths.includes(path) || path === '/login') {
          set({ tabs: allowedTabs, activePath: null })
          return
        }

        set({
          tabs: filterAllowedTabs(upsertTab(allowedTabs, path, search), allowedPaths),
          activePath: path,
        })
      },

      close: (path) => {
        const state = get()
        if (path === HOME_PATH || !state.tabs.some((tab) => tab.path === path)) return null

        const next = nextPathAfterClose(state.tabs, path, state.activePath)
        const tabs = state.tabs.filter((tab) => tab.path !== path)

        set({
          tabs,
          activePath: state.activePath === path ? next : state.activePath,
        })
        return next
      },

      closeOthers: (path) => {
        const state = get()
        const tabs = closeOthersInTabs(state.tabs, path)
        if (tabs === state.tabs) return
        set({ tabs, activePath: path })
      },

      closeRight: (path) => {
        const state = get()
        const tabs = closeRightInTabs(state.tabs, path)
        if (tabs === state.tabs) return

        const stillOpen = tabs.some((tab) => tab.path === state.activePath)
        set({ tabs, activePath: stillOpen ? state.activePath : path })
      },

      refresh: (path) => {
        set((state) => ({
          tabs: state.tabs.map((tab) =>
            tab.path === path ? { ...tab, version: tab.version + 1 } : tab,
          ),
        }))
      },
    }),
    {
      name: 'yichen-admin.tabs',
      // 只持久化页签本身；activePath 启动时由 location 覆盖
      partialize: (state) => ({ tabs: state.tabs }),
      merge: (persisted, current) => ({
        ...current,
        tabs: normalizeTabs((persisted as { tabs?: unknown } | undefined)?.tabs),
        activePath: null,
      }),
    },
  ),
)

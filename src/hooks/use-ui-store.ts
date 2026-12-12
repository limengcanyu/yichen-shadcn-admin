import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { NavLayout } from '@/lib/nav-layout'
import { DEFAULT_NAV_LAYOUT, normalizeNavLayout } from '@/lib/nav-layout'

interface UiState {
  /** 桌面端侧边栏是否折叠，移动端抽屉不受它影响 */
  sidebarCollapsed: boolean
  /** 壳层形态：侧边导航 / 顶部导航 */
  navLayout: NavLayout
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setNavLayout: (layout: NavLayout) => void
}

/**
 * 界面结构偏好（折叠态、导航形态）。
 *
 * 放这里而不是 `useAppearanceStore` 的原因：
 * 那个 store 管「颜色 / 密度」，这个管「结构」，混一起两个 store 都会变糊。
 * 只放「用户的显式选择」，不放临时 UI 状态（抽屉开关留在组件内）。
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      navLayout: DEFAULT_NAV_LAYOUT,
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setNavLayout: (navLayout) => set({ navLayout }),
    }),
    {
      name: 'yichen-admin.ui',
      // 老版本只有 sidebarCollapsed，浅合并补默认形态；顺手兜住被改坏的值
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<UiState>
        return {
          ...current,
          sidebarCollapsed: saved.sidebarCollapsed ?? current.sidebarCollapsed,
          navLayout: normalizeNavLayout(saved.navLayout),
        }
      },
    },
  ),
)

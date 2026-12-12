import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UiState {
  /** 桌面端侧边栏是否折叠，移动端抽屉不受它影响 */
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
}

/**
 * 界面布局偏好。
 * 只放「用户的显式选择」，不放临时 UI 状态（如抽屉开关），
 * 后者留在组件内，避免持久化出一堆无意义的值。
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
    }),
    { name: 'yichen-admin.ui' },
  ),
)

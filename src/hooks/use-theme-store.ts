import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { ThemeMode } from '@/lib/theme'
import { THEME_STORAGE_KEY } from '@/lib/theme'

interface ThemeState {
  /** 用户显式选择的主题，`system` 表示跟随操作系统 */
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
}

/**
 * 主题偏好。
 * 只持久化用户的「选择」，不持久化解析后的 `dark/light`，
 * 这样用户选择「跟随系统」时，换设备或系统主题变化依然生效。
 */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      setMode: (mode) => set({ mode }),
    }),
    { name: THEME_STORAGE_KEY },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { AccentName, Density } from '@/lib/appearance'
import {
  DEFAULT_ACCENT,
  DEFAULT_DENSITY,
  normalizeAccent,
  normalizeDensity,
} from '@/lib/appearance'
import type { ThemeMode } from '@/lib/theme'
import { THEME_STORAGE_KEY } from '@/lib/theme'

interface AppearanceState {
  /** 明暗三态，`system` 表示跟随操作系统 */
  mode: ThemeMode
  accent: AccentName
  density: Density
  setMode: (mode: ThemeMode) => void
  setAccent: (accent: AccentName) => void
  setDensity: (density: Density) => void
}

/**
 * 外观偏好（明暗 + 主题色 + 密度），三者同存一份。
 *
 * 沿用旧 key `yichen-admin.theme`，只持久化用户的选择，不存解析后的结果：
 * - 老版本只有 `mode`，persist 的默认 merge 是浅合并，缺的字段自动取默认值，不需要 migrate
 * - 「跟随系统」时换设备或系统主题变化依然生效
 */
export const useAppearanceStore = create<AppearanceState>()(
  persist(
    (set) => ({
      mode: 'system',
      accent: DEFAULT_ACCENT,
      density: DEFAULT_DENSITY,
      setMode: (mode) => set({ mode }),
      setAccent: (accent) => set({ accent }),
      setDensity: (density) => set({ density }),
    }),
    {
      name: THEME_STORAGE_KEY,
      // 存储里的值可能是旧版本或手工改坏的，读出来先收成合法枚举
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<AppearanceState>
        return {
          ...current,
          mode: saved.mode ?? current.mode,
          accent: normalizeAccent(saved.accent),
          density: normalizeDensity(saved.density),
        }
      },
    },
  ),
)

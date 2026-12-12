import { useEffect } from 'react'

import { useAppearanceStore } from '@/hooks/use-appearance-store'
import { applyAppearance } from '@/lib/appearance'
import { applyTheme } from '@/lib/theme'

/**
 * 把外观偏好同步到 <html>：明暗类、主题色与密度属性，并在「跟随系统」时监听系统主题。
 * 只在布局壳里挂一次，避免每个组件各自加监听。
 */
export function useAppearanceSync(): void {
  const mode = useAppearanceStore((state) => state.mode)
  const accent = useAppearanceStore((state) => state.accent)
  const density = useAppearanceStore((state) => state.density)

  useEffect(() => {
    applyTheme(mode)
    if (mode !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyTheme('system')
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [mode])

  useEffect(() => {
    applyAppearance(accent, density)
  }, [accent, density])
}

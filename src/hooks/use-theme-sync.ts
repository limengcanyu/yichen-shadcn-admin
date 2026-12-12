import { useEffect } from 'react'

import { applyTheme } from '@/lib/theme'
import { useThemeStore } from '@/hooks/use-theme-store'

/**
 * 把 store 里的主题同步到 <html>，并在「跟随系统」时监听系统主题变化。
 * 只在布局壳里挂一次，避免每个组件各自加监听。
 */
export function useThemeSync(): void {
  const mode = useThemeStore((state) => state.mode)

  useEffect(() => {
    applyTheme(mode)
    if (mode !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyTheme('system')
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [mode])
}

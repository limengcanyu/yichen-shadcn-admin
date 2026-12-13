import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'

/**
 * 全屏能力与状态。
 *
 * 能力检测只在首帧做一次：内嵌 iframe / 浏览器策略会禁用全屏，
 * 这时调用方应直接不渲染入口，而不是点了再报错。
 *
 * 状态以 `document.fullscreenElement` 为准：用户按 Esc 或 F11 退出时，
 * `fullscreenchange` 会把图标与菜单文案同步回来。
 */
export function useFullscreen(): {
  supported: boolean
  isFullscreen: boolean
  toggle: () => Promise<void>
} {
  const [supported] = useState(() => document.fullscreenEnabled === true)
  const [isFullscreen, setIsFullscreen] = useState(() => document.fullscreenElement !== null)

  useEffect(() => {
    function handleChange() {
      setIsFullscreen(document.fullscreenElement !== null)
    }

    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // 被权限策略拒绝时只提示，不假装已经全屏
      toast.error('当前环境不允许全屏，可能被浏览器或嵌入页面限制')
    }
  }, [])

  return { supported, isFullscreen, toggle }
}

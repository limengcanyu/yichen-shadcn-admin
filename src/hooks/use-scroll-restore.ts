import { useEffect, useRef } from 'react'

import {
  forgetScrollPosition,
  recallScrollPosition,
  rememberScrollPosition,
} from '@/lib/scroll-positions'

/**
 * 页面切换时保存/恢复窗口滚动位置。
 *
 * - 保存靠 `scroll` 事件实时记录，不能等 effect cleanup：路由切换时新页面 DOM 已经换上，
 *   若新页面更矮，浏览器会先把 `scrollY` 夹到 0，这时再读就永远只能存到 0；
 * - 进入页面：有记录就回去，没有就回顶部（SPA 默认保持原位，很像 bug）；
 * - 刷新页签：`version` 变化，位置作废并回顶部，因为内容已经重新挂载。
 */
export function useScrollRestore(path: string, version: number) {
  const lastVersion = useRef(version)

  useEffect(() => {
    function handleScroll() {
      rememberScrollPosition(path, window.scrollY)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [path])

  useEffect(() => {
    const refreshed = lastVersion.current !== version
    lastVersion.current = version

    if (refreshed) forgetScrollPosition(path)
    window.scrollTo(0, refreshed ? 0 : (recallScrollPosition(path) ?? 0))
  }, [path, version])
}

import { useCallback, useSyncExternalStore } from 'react'

/**
 * 订阅 CSS 媒体查询。
 * 用 useSyncExternalStore 而不是 useState + useEffect：
 * matchMedia 本身就是外部数据源，这样写不会出现「首帧值不准」和多余的二次渲染。
 *
 * 只用于「按断点决定是否挂载组件」（例如移动端抽屉），
 * 纯样式差异请直接用 Tailwind 的 `md:` 前缀。
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onStoreChange)
      return () => media.removeEventListener('change', onStoreChange)
    },
    [query],
  )

  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query])

  // 服务端渲染时没有 matchMedia，按「不命中」处理
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

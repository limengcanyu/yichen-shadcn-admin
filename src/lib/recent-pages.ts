import { safeStorage } from '@/lib/storage'

/**
 * 命令面板的「最近访问」。
 *
 * 只记路径不记标题：标题来自菜单接口，用户权限被收回后同一个路径不该再出现，
 * 所以面板里要用当前菜单列表反查，查不到就直接丢弃。
 */
const RECENT_PAGES_KEY = 'yichen-admin.recent-pages'

/** 存 5 条足够填满面板首屏，再多就要滚动才能看到「页面」分组 */
const MAX_RECENT_PAGES = 5

export function readRecentPages(): string[] {
  try {
    const raw = safeStorage.getItem(RECENT_PAGES_KEY)
    // StateStorage 的签名允许返回 Promise（异步 storage 场景），这里只接同步字符串
    if (typeof raw !== 'string' || !raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.startsWith('/'))
      .slice(0, MAX_RECENT_PAGES)
  } catch {
    // 存储被禁用或写坏时当作没有历史，不影响面板打开
    return []
  }
}

export function pushRecentPage(path: string): void {
  if (!path.startsWith('/')) return

  try {
    const next = [path, ...readRecentPages().filter((item) => item !== path)].slice(
      0,
      MAX_RECENT_PAGES,
    )
    safeStorage.setItem(RECENT_PAGES_KEY, JSON.stringify(next))
  } catch {
    // 隐私模式下写不进去也不该阻断导航
  }
}

/** 首页固定在最左，不允许关闭 */
export const HOME_PATH = '/'
/** 页签上限：超过后淘汰最左的非首页页签 */
export const MAX_TABS = 12

export interface TabItem {
  /** 路由路径，唯一键；不含 search */
  path: string
  /** 该页最后一次的查询串，切回时还原 */
  search: string
  /** 刷新计数：加一让内容区 remount */
  version: number
}

function normalizeSearch(search: string): string {
  if (!search) return ''
  return search.startsWith('?') ? search : `?${search}`
}

/** 首页存在时永远排第一，避免持久化或异常操作把它挤到中间 */
function withHomeFirst(tabs: TabItem[]): TabItem[] {
  const homeIndex = tabs.findIndex((tab) => tab.path === HOME_PATH)
  if (homeIndex <= 0) return tabs
  const next = [...tabs]
  const [home] = next.splice(homeIndex, 1)
  if (home) next.unshift(home)
  return next
}

/**
 * 打开或更新页签。同路径只保留一个，search 以最新为准。
 * 超出上限时淘汰最左的非首页页签（刚打开的这个永远保留）。
 */
export function upsertTab(tabs: TabItem[], path: string, search: string): TabItem[] {
  const normalizedSearch = normalizeSearch(search)
  const exists = tabs.some((tab) => tab.path === path)

  let next = exists
    ? tabs.map((tab) => (tab.path === path ? { ...tab, search: normalizedSearch } : tab))
    : [...tabs, { path, search: normalizedSearch, version: 0 }]

  next = withHomeFirst(next)

  while (next.length > MAX_TABS) {
    const evictIndex = next.findIndex((tab) => tab.path !== HOME_PATH && tab.path !== path)
    if (evictIndex === -1) break
    next = next.filter((_, index) => index !== evictIndex)
  }

  return next
}

/** 关闭当前页后应该去哪：右邻 → 左邻；不是当前页返回 null */
export function nextPathAfterClose(
  tabs: TabItem[],
  path: string,
  activePath: string | null,
): string | null {
  if (activePath !== path) return null
  const index = tabs.findIndex((tab) => tab.path === path)
  if (index === -1) return null

  const remaining = tabs.filter((tab) => tab.path !== path)
  const candidate = remaining[Math.min(index, remaining.length - 1)]
  return candidate?.path ?? null
}

/** 关闭其他：保留首页与目标页；目标页不存在时保持原样 */
export function closeOthersInTabs(tabs: TabItem[], path: string): TabItem[] {
  if (!tabs.some((tab) => tab.path === path)) return tabs
  return tabs.filter((tab) => tab.path === HOME_PATH || tab.path === path)
}

/** 关闭右侧：保留目标页及其左边的页签；目标页不存在时保持原样 */
export function closeRightInTabs(tabs: TabItem[], path: string): TabItem[] {
  const index = tabs.findIndex((tab) => tab.path === path)
  if (index === -1) return tabs
  return tabs.slice(0, index + 1)
}

/** 只保留有权限的页签；首页也不例外，没权限就不显示 */
export function filterAllowedTabs(tabs: TabItem[], allowedPaths: readonly string[]): TabItem[] {
  const allowed = new Set(allowedPaths)
  return tabs.filter((tab) => allowed.has(tab.path))
}

/**
 * 反序列化持久化数据：丢掉结构不对的项、按 path 去重、首页置顶。
 * 不主动补首页——首页有没有权限由菜单决定。
 */
export function normalizeTabs(input: unknown): TabItem[] {
  if (!Array.isArray(input)) return []

  const seen = new Set<string>()
  const tabs: TabItem[] = []

  for (const item of input) {
    if (typeof item !== 'object' || item === null) continue
    const record = item as Record<string, unknown>
    const path = record.path
    const search = record.search
    const version = record.version

    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('/login')) continue
    if (seen.has(path)) continue
    if (search !== undefined && typeof search !== 'string') continue

    seen.add(path)
    tabs.push({
      path,
      search: normalizeSearch(typeof search === 'string' ? search : ''),
      version:
        typeof version === 'number' && Number.isFinite(version) && version >= 0 ? version : 0,
    })
    if (tabs.length >= MAX_TABS) break
  }

  return withHomeFirst(tabs)
}

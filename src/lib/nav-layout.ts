/**
 * 导航壳层形态的定义。
 *
 * 只描述「壳长什么样」，不掺菜单数据（菜单在 components/layout/nav-config.ts）。
 * 存储值可能是旧版本或手工改坏的，读出来先过 normalizeNavLayout。
 */
export type NavLayout = 'sidebar' | 'top'

export const DEFAULT_NAV_LAYOUT: NavLayout = 'sidebar'

export const NAV_LAYOUT_OPTIONS: { value: NavLayout; label: string }[] = [
  { value: 'sidebar', label: '侧边' },
  { value: 'top', label: '顶部' },
]

export function normalizeNavLayout(value: unknown): NavLayout {
  return NAV_LAYOUT_OPTIONS.some((option) => option.value === value)
    ? (value as NavLayout)
    : DEFAULT_NAV_LAYOUT
}

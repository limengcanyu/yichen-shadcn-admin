import {
  Circle,
  LayoutDashboard,
  ListTree,
  Palette,
  Shield,
  Users,
  type LucideIcon,
} from 'lucide-react'

/**
 * 导航图标白名单。
 *
 * 菜单是可配置数据，接口只能传字符串（`icon: "users"`），传不了组件；
 * 所以这里维护一份「名字 → 组件」的映射，好处是打包时只保留用到的图标，
 * 不会因为运营随手填个名字就把整包 lucide 拉进来。
 *
 * 新增图标：这里加一行，同时更新 docs/design/M5-role-menu.md §7 的清单。
 */
export const NAV_ICONS = {
  dashboard: LayoutDashboard,
  palette: Palette,
  users: Users,
  shield: Shield,
  'list-tree': ListTree,
} satisfies Record<string, LucideIcon>

export type NavIconName = keyof typeof NAV_ICONS

/** 名字对不上时用它兜底：少一个图标可以接受，渲染崩掉不行 */
export const FALLBACK_NAV_ICON = Circle

export function isNavIconName(value: unknown): value is NavIconName {
  return typeof value === 'string' && Object.hasOwn(NAV_ICONS, value)
}

export function resolveNavIcon(name: string | null | undefined): LucideIcon {
  return isNavIconName(name) ? NAV_ICONS[name] : FALLBACK_NAV_ICON
}

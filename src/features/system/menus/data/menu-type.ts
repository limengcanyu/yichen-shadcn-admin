import type { MenuType } from '@/api/menus'

export const MENU_TYPE_META: Record<MenuType, { label: string; className: string }> = {
  dir: {
    label: '目录',
    className: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  menu: {
    label: '菜单页',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
}

/** 图标下拉的展示名；键必须与 lib/nav-icons.ts 的白名单一致 */
export const MENU_ICON_OPTIONS: { value: string; label: string }[] = [
  { value: 'dashboard', label: '仪表盘' },
  { value: 'palette', label: '调色板' },
  { value: 'users', label: '用户' },
  { value: 'shield', label: '盾牌' },
  { value: 'list-tree', label: '树形列表' },
]

import { LayoutDashboard, Palette, Users, type LucideIcon } from 'lucide-react'

export interface NavItem {
  title: string
  path: string
  icon: LucideIcon
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

/**
 * 侧边栏导航配置（M1 为静态配置）。
 *
 * 为什么先静态：M5 会把它换成「菜单接口 + 权限过滤」，
 * 所以这里只描述展示结构，不掺权限判断，替换时组件层不用改。
 * 新增页面时：路由表加一条 → 这里加一项，两边 title 保持一致。
 */
export const navGroups: NavGroup[] = [
  {
    label: '总览',
    items: [
      { title: '工作台', path: '/', icon: LayoutDashboard },
      { title: '样式指南', path: '/styleguide', icon: Palette },
    ],
  },
  {
    label: '系统管理',
    items: [{ title: '用户管理', path: '/system/users', icon: Users }],
  },
]

import type { LucideIcon } from 'lucide-react'

import type { MenuRecord } from '@/api/menus'
import { resolveNavIcon } from '@/lib/nav-icons'
import { buildTree, flattenTree } from '@/lib/tree'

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
 * 菜单数据 → 导航分组。
 *
 * 为什么要这一层：接口给的是「扁平菜单 + parentId」，导航组件要的是「分组 + 平铺项」。
 * 转换写成纯函数，组件只负责渲染，测试也不用渲染整棵壳层。
 *
 * 两条约定：
 * - 一级目录 = 分组标题，目录下的**所有**菜单都拍平进同一组：
 *   侧边栏与顶部导航当前只支持两级，更深的结构藏起来等于菜单消失，宁可在同一组里多列几项；
 * - 顶层直接是菜单（没有目录）时，分组标题留空，渲染层会跳过空标题。
 */
export function buildNavGroups(menus: MenuRecord[]): NavGroup[] {
  const groups: NavGroup[] = []

  for (const root of buildTree(menus)) {
    const items = flattenTree([root])
      .filter((node) => node.item.type === 'menu')
      .map((node) => toNavItem(node.item))

    // 空目录（权限被收回、子项全删）不渲染成一个只有标题的空分组
    if (items.length === 0) continue

    groups.push({ label: root.item.type === 'dir' ? root.item.title : '', items })
  }

  return groups
}

function toNavItem(menu: MenuRecord): NavItem {
  return {
    title: menu.title,
    path: menu.path,
    icon: resolveNavIcon(menu.icon),
  }
}

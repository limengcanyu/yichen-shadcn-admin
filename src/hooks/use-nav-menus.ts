import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { fetchMyMenus } from '@/api/menus'
import { buildNavGroups, type NavGroup } from '@/components/layout/nav-config'
import { useAuthStore } from '@/hooks/use-auth-store'

/** 导航缓存键：改角色权限后 `invalidateQueries({ queryKey: MY_MENUS_QUERY_KEY })` 即可刷新 */
export const MY_MENUS_QUERY_KEY = ['menus', 'mine'] as const

/**
 * 当前会话可见的菜单。
 *
 * `enabled` 依赖 roleId：未登录时不发请求（守卫会先把人送去登录页），
 * 也避免「退出登录后导航还闪一下」。
 */
export function useMyMenus() {
  const roleId = useAuthStore((state) => state.user?.roleId ?? null)

  return useQuery({
    queryKey: [...MY_MENUS_QUERY_KEY, roleId],
    queryFn: () => fetchMyMenus(roleId),
    enabled: roleId !== null,
    // 菜单在一次会话里几乎不变，频繁重取只会让侧边栏闪
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 侧边栏 / 顶部导航共用的分组数据。
 *
 * 两个壳层形态读同一份菜单，改权限只需要失效一个缓存键，不会出现
 * 「侧边栏已更新、顶部导航还是旧的」这种两套真相。
 */
export function useNavGroups(): {
  groups: NavGroup[]
  isPending: boolean
  isError: boolean
  retry: () => void
} {
  const query = useMyMenus()
  const groups = useMemo(() => buildNavGroups(query.data ?? []), [query.data])

  return {
    groups,
    isPending: query.isPending,
    isError: query.isError,
    retry: () => {
      void query.refetch()
    },
  }
}

import { type ReactNode } from 'react'

import { ErrorPage } from '@/components/common/error-page'
import { useMyMenus } from '@/hooks/use-nav-menus'

interface RequirePermissionProps {
  /** 受控页面路径，必须与菜单表里的 `path` 完全一致 */
  path: string
  children: ReactNode
}

/**
 * 页面级权限守卫。
 *
 * 为什么用「地址在不在我的菜单里」判断，而不是读权限码：
 * 菜单即权限（M5 的模型），一个页面是否可访问只有一处真相，
 * 加页面时只改菜单数据，不用再补一份权限码。
 *
 * 三个容易做错的地方：
 * - **加载中不能判 403**：菜单还在路上时先给骨架，否则刷新会闪一下「没有权限」；
 * - **失败要能重试**：菜单接口挂了就渲染 403 会把「网络问题」误报成「没权限」；
 * - **超级管理员不在这里特判**：过滤由 `fetchMyMenus` 完成，前端不做第二套判断。
 */
export function RequirePermission({ path, children }: RequirePermissionProps) {
  const query = useMyMenus()

  if (query.isPending) return <PermissionSkeleton />

  if (query.isError) {
    return (
      <ErrorPage
        code="500"
        title="没能加载访问权限"
        description="权限数据请求失败，检查网络后重试；如果一直失败，请联系管理员。"
      />
    )
  }

  const allowed = (query.data ?? []).some((menu) => menu.type === 'menu' && menu.path === path)
  if (!allowed) return <ErrorPage code="403" />

  return <>{children}</>
}

/** 骨架只占位不抢焦点：权限检查通常几十毫秒，不要在页面中间放一个会跳动的加载图标 */
function PermissionSkeleton() {
  return (
    <div aria-busy="true" aria-label="正在校验访问权限" className="space-y-4 p-6">
      <div className="h-7 w-40 animate-pulse rounded-md bg-muted/60" />
      <div className="h-4 w-72 animate-pulse rounded-md bg-muted/40" />
      <div className="h-64 animate-pulse rounded-lg bg-muted/30" />
    </div>
  )
}

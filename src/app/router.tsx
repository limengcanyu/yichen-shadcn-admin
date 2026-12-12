import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'

import type { RouteHandle } from '@/app/route-handle'
import { RouteErrorBoundary } from '@/app/error-boundary'
import { ErrorPage } from '@/components/common/error-page'
import { AppShell } from '@/components/layout/app-shell'
import { OverviewPage } from '@/features/dashboard/pages/overview'
import { StyleguidePage } from '@/features/styleguide/pages/styleguide'
import { UserListPage } from '@/features/system/users/pages/user-list'

/**
 * 路由表。
 * 约定：
 * 1. 每个可访问的页面都要有 handle.title，面包屑依赖它；
 * 2. 分组路由（如 /system）只做层级，不写 element，由子路由渲染；
 * 3. 新增页面记得同步 nav-config，否则侧边栏看不到入口。
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <OverviewPage />, handle: { title: '工作台' } satisfies RouteHandle },
      {
        path: 'styleguide',
        element: <StyleguidePage />,
        handle: { title: '样式指南' } satisfies RouteHandle,
      },
      {
        path: 'system',
        handle: { title: '系统管理' } satisfies RouteHandle,
        children: [
          // 访问 /system 时直接进用户管理，避免落在没有内容的父级
          { index: true, element: <Navigate to="users" replace /> },
          {
            path: 'users',
            element: <UserListPage />,
            handle: { title: '用户管理' } satisfies RouteHandle,
          },
        ],
      },
      {
        path: '403',
        element: <ErrorPage code="403" />,
        handle: { title: '无权限' } satisfies RouteHandle,
      },
      {
        path: '*',
        element: <ErrorPage code="404" />,
        handle: { title: '页面不存在' } satisfies RouteHandle,
      },
    ],
  },
]

export const router = createBrowserRouter(routes)

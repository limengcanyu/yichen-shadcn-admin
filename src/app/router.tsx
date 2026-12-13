import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'

import { LazyPage } from '@/app/lazy-page'
import {
  LoginPage,
  MenuListPage,
  OverviewPage,
  RoleListPage,
  StyleguidePage,
  UserListPage,
} from '@/app/lazy-pages'
import type { RouteHandle } from '@/app/route-handle'
import { RouteErrorBoundary } from '@/app/error-boundary'
import { RequireAuth } from '@/app/require-auth'
import { ErrorPage } from '@/components/common/error-page'
import { RequirePermission } from '@/components/common/require-permission'
import { AppShell } from '@/components/layout/app-shell'
import { toBasename } from '@/lib/base-path'
/**
 * 路由表。
 * 约定：
 * 1. 每个可访问的页面都要有 handle.title，面包屑依赖它；
 * 2. 分组路由（如 /system）只做层级，不写 element，由子路由渲染；
 * 3. 新增页面记得同步 nav-config，否则侧边栏看不到入口；
 * 4. 登录页在壳层之外，其余页面一律被 RequireAuth 包住。
 */
export const routes: RouteObject[] = [
  {
    path: '/login',
    element: (
      <LazyPage>
        <LoginPage />
      </LazyPage>
    ),
    handle: { title: '登录' } satisfies RouteHandle,
  },
  {
    path: '/',
    // 守卫包在壳层外层：一次拦住所有业务页，页面里不用再判断登录态
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        element: (
          <RequirePermission path="/">
            <LazyPage>
              <OverviewPage />
            </LazyPage>
          </RequirePermission>
        ),
        handle: { title: '工作台' } satisfies RouteHandle,
      },
      {
        path: 'styleguide',
        element: (
          <RequirePermission path="/styleguide">
            <LazyPage>
              <StyleguidePage />
            </LazyPage>
          </RequirePermission>
        ),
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
            element: (
              <RequirePermission path="/system/users">
                <LazyPage>
                  <UserListPage />
                </LazyPage>
              </RequirePermission>
            ),
            handle: { title: '用户管理' } satisfies RouteHandle,
          },
          {
            path: 'roles',
            element: (
              <RequirePermission path="/system/roles">
                <LazyPage>
                  <RoleListPage />
                </LazyPage>
              </RequirePermission>
            ),
            handle: { title: '角色管理' } satisfies RouteHandle,
          },
          {
            path: 'menus',
            element: (
              <RequirePermission path="/system/menus">
                <LazyPage>
                  <MenuListPage />
                </LazyPage>
              </RequirePermission>
            ),
            handle: { title: '菜单管理' } satisfies RouteHandle,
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

// 子路径部署（如 GitHub Pages 的 /repo/）时，路由需要同样的 basename
export const router = createBrowserRouter(routes, {
  basename: toBasename(import.meta.env.BASE_URL),
})

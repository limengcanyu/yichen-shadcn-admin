import { lazy } from 'react'

/**
 * 页面级懒加载入口。
 *
 * 单独放一个文件而不是写在 router.tsx 里：router 只导出 `routes` / `router`
 * 这类非组件值，混着声明组件会破坏 Fast Refresh 的边界。
 */
export const LoginPage = lazy(() =>
  import('@/features/auth/pages/login').then((m) => ({ default: m.LoginPage })),
)
export const OverviewPage = lazy(() =>
  import('@/features/dashboard/pages/overview').then((m) => ({ default: m.OverviewPage })),
)
export const StyleguidePage = lazy(() =>
  import('@/features/styleguide/pages/styleguide').then((m) => ({ default: m.StyleguidePage })),
)
export const UserListPage = lazy(() =>
  import('@/features/system/users/pages/user-list').then((m) => ({ default: m.UserListPage })),
)
export const RoleListPage = lazy(() =>
  import('@/features/system/roles/pages/role-list').then((m) => ({ default: m.RoleListPage })),
)
export const MenuListPage = lazy(() =>
  import('@/features/system/menus/pages/menu-list').then((m) => ({ default: m.MenuListPage })),
)

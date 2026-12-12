import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'

import { useAuthStore } from '@/hooks/use-auth-store'

interface RequireAuthProps {
  children: ReactNode
}

/**
 * 路由守卫：没有会话就回登录页。
 *
 * 放在壳层外面一次拦全部业务页，而不是每页判断——
 * 页面里散着写守卫，漏一页就是白送一个未授权入口。
 *
 * `from` 只带 pathname + search：
 * - 登录后能回到原来要去的地址；
 * - 不带 hash，避免 `#main-content` 这类锚点被当成业务路径。
 */
export function RequireAuth({ children }: RequireAuthProps) {
  const token = useAuthStore((state) => state.token)
  const location = useLocation()

  if (!token) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to="/login" replace state={{ from }} />
  }

  return children
}

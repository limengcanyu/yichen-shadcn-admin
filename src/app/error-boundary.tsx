import { isRouteErrorResponse, useRouteError } from 'react-router'

import { ErrorPage } from '@/components/common/error-page'

/**
 * 路由级错误边界。
 * React Router 会把渲染期异常交给 errorElement，
 * 这里只做「转成统一错误页」这一件事，不做重试或上报（M6 再接监控）。
 */
export function RouteErrorBoundary() {
  const error = useRouteError()

  // 开发环境保留原始堆栈，方便定位；生产环境只给用户看统一文案
  if (import.meta.env.DEV) {
    console.error('[RouteErrorBoundary]', error)
  }

  const detail =
    import.meta.env.DEV && error instanceof Error ? `${error.name}: ${error.message}` : undefined

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <ErrorPage code="404" detail={detail} />
  }

  return <ErrorPage code="500" detail={detail} />
}

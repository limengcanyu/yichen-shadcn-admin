/**
 * 路由元信息。
 * React Router 会把路由上的 `handle` 原样带进 `useMatches()`，
 * 面包屑据此推导层级，避免在每个页面里手写标题。
 */
export interface RouteHandle {
  /** 面包屑与页面标题使用，缺省时该层不出现在面包屑里 */
  title?: string
}

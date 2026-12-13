/**
 * 把 Vite 的 BASE_URL 转成 router basename。
 * 根路径部署返回 undefined，子路径部署去掉尾部斜杠（react-router 不接受结尾 /）。
 */
export function toBasename(baseUrl: string): string | undefined {
  if (!baseUrl || baseUrl === '/') return undefined
  const trimmed = baseUrl.replace(/\/+$/, '')
  return trimmed || undefined
}

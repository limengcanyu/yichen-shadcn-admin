/**
 * 时间展示。
 *
 * 接口只回 ISO 字符串，格式化放在前端：时区跟随用户所在环境，
 * 后端也不必为「展示成什么样」背锅。
 */
const DATE_TIME = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** `2026-12-12T01:30:00.000Z` → `2026-12-12 09:30`（按本地时区）；空值回「从未登录」 */
export function formatDateTime(iso: string | null | undefined, fallback = '从未登录'): string {
  if (!iso) return fallback
  const time = new Date(iso)
  if (Number.isNaN(time.getTime())) return fallback
  return DATE_TIME.format(time).replace(/\//g, '-')
}

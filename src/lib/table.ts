import type { SortDirection, SortState } from '@/api/types'

/**
 * 表格相关的纯函数。
 *
 * 都放在这里而不是组件里，是因为它们最容易出错（页码越界、页数除零），
 * 而纯函数可以用最便宜的单测覆盖，不必渲染组件。
 */

/** 页数下限为 1：total 为 0 时也要显示「第 1 / 1 页」，而不是「第 1 / 0 页」 */
export function pageCount(total: number, pageSize: number): number {
  if (pageSize <= 0) return 1
  return Math.max(1, Math.ceil(total / pageSize))
}

/** 数据变少（例如筛选后）时把页码夹回有效范围，避免停在一个空页上 */
export function clampPage(page: number, total: number, pageSize: number): number {
  const max = pageCount(total, pageSize)
  if (!Number.isFinite(page)) return 1
  return Math.min(Math.max(1, Math.trunc(page)), max)
}

/** 分页条左侧文案：`第 1-20 条，共 57 条`；无数据时只回「共 0 条」 */
export function formatRange(page: number, pageSize: number, total: number): string {
  if (total === 0) return '共 0 条'
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  return `第 ${from}-${to} 条，共 ${total} 条`
}

/**
 * 排序三态循环：升序 → 降序 → 取消。
 * 取消是必要的一档，否则用户点错了就再也回不到「默认顺序」。
 */
export function nextSort(current: SortState | null, id: string): SortState | null {
  if (!current || current.id !== id) return { id, direction: 'asc' }
  if (current.direction === 'asc') return { id, direction: 'desc' }
  return null
}

/** 表头给读屏用的 `aria-sort`，与视觉箭头同源，避免两者说法不一致 */
export function ariaSort(
  current: SortState | null,
  id: string,
): 'ascending' | 'descending' | 'none' {
  if (!current || current.id !== id) return 'none'
  return current.direction === 'asc' ? 'ascending' : 'descending'
}

/** 默认每页条数：10 条基本能在一屏内看全，不用为看底部而滚动 */
export const DEFAULT_PAGE_SIZE = 10

/** 每页条数档位，改动时同步分页条、设计文档与测试 */
export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const

export type SortId = string
export type { SortDirection }

import type { SortDirection, SortState } from '@/api/types'
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@/lib/table'

/** 表格查询状态：跟 URL 一一对应，页面不再自己拼参数 */
export interface TableQueryState {
  page: number
  pageSize: number
  sorting: SortState | null
}

export const DEFAULT_TABLE_QUERY: TableQueryState = {
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  sorting: null,
}

const PAGE_SIZES = new Set<number>(PAGE_SIZE_OPTIONS)

function parsePositiveInt(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null
}

/** `sort=lastLoginAt.desc`，用最后一个点切分，列 id 里带点也不会解析错 */
function parseSort(value: string | null): SortState | null {
  if (!value) return null
  const index = value.lastIndexOf('.')
  if (index <= 0) return null
  const id = value.slice(0, index)
  const direction = value.slice(index + 1)
  if (direction !== 'asc' && direction !== 'desc') return null
  return { id, direction: direction as SortDirection }
}

function serializeSort(sorting: SortState | null): string | null {
  return sorting ? `${sorting.id}.${sorting.direction}` : null
}

/**
 * 从 URL 读表格状态。非法值一律回落默认，不抛错：
 * 用户手改地址、旧链接少了参数，都应该还能正常打开。
 */
export function parseTableQuery(
  params: URLSearchParams,
  defaults: TableQueryState = DEFAULT_TABLE_QUERY,
): TableQueryState {
  const page = parsePositiveInt(params.get('page')) ?? defaults.page

  const rawSize = parsePositiveInt(params.get('size'))
  const pageSize =
    rawSize !== null && (PAGE_SIZES.has(rawSize) || rawSize === defaults.pageSize)
      ? rawSize
      : defaults.pageSize

  return {
    page,
    pageSize,
    sorting: parseSort(params.get('sort')) ?? defaults.sorting,
  }
}

/**
 * 把表格状态写回 URL，并保留 keyword / status 等页面自己的参数。
 * 默认值不写进地址，分享出去的链接只带「和默认不一样」的部分。
 */
export function writeTableQuery(
  params: URLSearchParams,
  state: TableQueryState,
  defaults: TableQueryState = DEFAULT_TABLE_QUERY,
): URLSearchParams {
  const next = new URLSearchParams(params)

  if (state.page === defaults.page) next.delete('page')
  else next.set('page', String(state.page))

  if (state.pageSize === defaults.pageSize) next.delete('size')
  else next.set('size', String(state.pageSize))

  const sort = serializeSort(state.sorting)
  if (!sort || sort === serializeSort(defaults.sorting)) next.delete('sort')
  else next.set('sort', sort)

  return next
}

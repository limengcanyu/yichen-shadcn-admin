import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { DEFAULT_PAGE_SIZE, nextSort } from '@/lib/table'
import { parseTableQuery, writeTableQuery, type TableQueryState } from '@/lib/table-params'

interface UseTableQueryResult extends TableQueryState {
  setPage: (page: number) => void
  /** 改每页条数会回到第 1 页：否则 20 条/页 看到第 5 页，切到 50 条/页可能直接越界 */
  setPageSize: (pageSize: number) => void
  /** 点表头的三态循环，同样回到第 1 页 */
  toggleSort: (id: string) => void
  /** 筛选条件变化时由页面调用 */
  resetPage: () => void
  reset: () => void
}

const INITIAL: TableQueryState = { page: 1, pageSize: DEFAULT_PAGE_SIZE, sorting: null }

function useDefaults(initial: Partial<TableQueryState>) {
  // 只在首次渲染取一次：之后的 initial 变化不应该把用户已经翻到的页重置
  const [defaults] = useState<TableQueryState>(() => ({ ...INITIAL, ...initial }))
  return defaults
}

/**
 * 表格的查询状态：页码、每页条数、排序。
 *
 * 这是「不落 URL」的版本：状态在组件内存里，离开页面就重置。
 * 需要分享/刷新/页签还原的列表用 `useUrlTableQuery`。
 */
export function useTableQuery(initial: Partial<TableQueryState> = {}): UseTableQueryResult {
  const defaults = useDefaults(initial)
  const [state, setState] = useState<TableQueryState>(defaults)

  const setPage = useCallback((page: number) => {
    setState((prev) => ({ ...prev, page }))
  }, [])

  const setPageSize = useCallback((pageSize: number) => {
    setState((prev) => ({ ...prev, page: 1, pageSize }))
  }, [])

  const toggleSort = useCallback((id: string) => {
    setState((prev) => ({ ...prev, page: 1, sorting: nextSort(prev.sorting, id) }))
  }, [])

  const resetPage = useCallback(() => {
    // 同一页重复点击查询时不该触发新请求，返回原对象让 React 跳过重渲染
    setState((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }))
  }, [])

  const reset = useCallback(() => setState(defaults), [defaults])

  return { ...state, setPage, setPageSize, toggleSort, resetPage, reset }
}

/**
 * URL 驱动的表格状态：`page` / `size` / `sort` 是唯一事实。
 *
 * - 所有写入都是 `replace`，翻页不把浏览器历史塞满；
 * - 只动这三个 key，`keyword` / `status` 等页面参数原样保留；
 * - 非法参数回默认，旧链接和手改地址都能打开。
 */
export function useUrlTableQuery(initial: Partial<TableQueryState> = {}): UseTableQueryResult {
  const defaults = useDefaults(initial)
  const [searchParams, setSearchParams] = useSearchParams()

  const state = useMemo(() => parseTableQuery(searchParams, defaults), [searchParams, defaults])

  const commit = useCallback(
    (updater: (prev: TableQueryState) => TableQueryState) => {
      setSearchParams(
        (prev) => writeTableQuery(prev, updater(parseTableQuery(prev, defaults)), defaults),
        { replace: true },
      )
    },
    [defaults, setSearchParams],
  )

  const setPage = useCallback((page: number) => commit((prev) => ({ ...prev, page })), [commit])

  const setPageSize = useCallback(
    (pageSize: number) => commit((prev) => ({ ...prev, page: 1, pageSize })),
    [commit],
  )

  const toggleSort = useCallback(
    (id: string) => commit((prev) => ({ ...prev, page: 1, sorting: nextSort(prev.sorting, id) })),
    [commit],
  )

  const resetPage = useCallback(() => commit((prev) => ({ ...prev, page: 1 })), [commit])

  const reset = useCallback(() => commit(() => defaults), [commit, defaults])

  return { ...state, setPage, setPageSize, toggleSort, resetPage, reset }
}

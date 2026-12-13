import { useCallback, useState } from 'react'

import type { SortState } from '@/api/types'
import { DEFAULT_PAGE_SIZE, nextSort } from '@/lib/table'

interface TableQueryState {
  page: number
  pageSize: number
  sorting: SortState | null
}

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

/**
 * 表格的查询状态：页码、每页条数、排序。
 *
 * 为什么状态放在这里而不是 DataTable 内部：真正的数据请求发生在页面（useQuery），
 * 组件只负责画；状态上提之后，页面才能把参数交给 `api/`，也方便将来的 URL 同步。
 */
export function useTableQuery(initial: Partial<TableQueryState> = {}): UseTableQueryResult {
  const [state, setState] = useState<TableQueryState>({ ...INITIAL, ...initial })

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

  const reset = useCallback(() => setState(INITIAL), [])

  return { ...state, setPage, setPageSize, toggleSort, resetPage, reset }
}

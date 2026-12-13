import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  useReactTable,
  type ColumnDef,
  type ExpandedState,
  type RowData,
  type RowSelectionState,
} from '@tanstack/react-table'
import { ChevronRight, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

import type { SortState } from '@/api/types'
import { DataTableColumnToggle } from '@/components/common/data-table/data-table-column-toggle'
import { DataTableError } from '@/components/common/data-table/data-table-error'
import { DataTablePagination } from '@/components/common/data-table/data-table-pagination'
import { DataTableSkeleton } from '@/components/common/data-table/data-table-skeleton'
import { EmptyState } from '@/components/common/empty-state'
import { Surface } from '@/components/common/surface'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ariaSort, clampPage } from '@/lib/table'
import { cn } from '@/lib/utils'

// 让列定义可以写 meta.label（列设置菜单用它作为列名），且不影响其他列的写法
declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** 列在「列设置」里的名字，缺省时用 header 字符串或列 id */
    label?: string
    /**
     * 把列固定在右侧：表格横向滚动时这一列不动。
     * 操作列用它在窄屏/多列时保持可点，不用拖到最后才看见。
     */
    sticky?: 'right'
    /**
     * 树形表格的「名称列」：按层级做缩进。
     * 展开箭头在独立的展开列里，这一列只负责把文字推到正确的缩进位置。
     */
    indent?: boolean
  }
}

export interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<TData, unknown>[]
  /** 当前页数据；未加载完时为 `undefined` */
  data: TData[] | undefined
  /** 服务端返回的总条数，用于算页数与「共 N 条」 */
  total: number
  page: number
  pageSize: number
  sorting: SortState | null
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  /** 行唯一标识：选择状态、React key 都靠它，必须稳定 */
  getRowId: (row: TData) => string
  /** 首次加载（还没有数据）：显示骨架屏 */
  isLoading?: boolean
  /** 后台刷新（已有数据）：只降透明度，不闪骨架 */
  isFetching?: boolean
  /** 请求失败：显示错误态并给出重试 */
  error?: unknown
  onRetry?: () => void
  /** 工具栏左侧：搜索、筛选等页面自己的控件 */
  toolbar?: ReactNode
  /** 工具栏右侧：列设置左边的额外操作 */
  actions?: ReactNode
  /** 无数据时的占位，由页面区分「没有数据」与「筛不到」 */
  emptyState?: ReactNode
  /** 开启首列复选框与批量操作条 */
  enableSelection?: boolean
  /** 批量操作条右侧内容，入参是当前选中的行 */
  bulkActions?: (rows: TData[]) => ReactNode
  /** 表格最小宽度，窄屏时整块横向滚动，而不是把列挤成一团 */
  minWidth?: string
  /**
   * 树形表格：返回该行的子行。
   * 传了它就自动带出展开列与「默认全部展开」的行为；不传则是普通平铺表格。
   */
  getSubRows?: (row: TData) => TData[] | undefined
  /** 隐藏底部分页条：数据本身已经是树、条数不多时用 */
  hidePagination?: boolean
  className?: string
}

/**
 * 数据表格底座。
 *
 * 设计取舍：
 * 1. **分页 / 排序 / 筛选都走服务端**：组件不接管数据，只用 `manual*` 模式把状态交给页面，
 *    这样数据量从 57 条涨到 57 万条时组件不用改；
 * 2. **列显隐与行选择留在组件内部**：它们只影响这一屏，不需要持久化，也就不进全局 store；
 * 3. **三态由 props 决定**：组件不自己发请求，测试里可以直接构造加载/失败/空的场景。
 */
export function DataTable<TData extends RowData>({
  columns,
  data,
  total,
  page,
  pageSize,
  sorting,
  onPageChange,
  onPageSizeChange,
  getRowId,
  isLoading = false,
  isFetching = false,
  error,
  onRetry,
  toolbar,
  actions,
  emptyState,
  enableSelection = false,
  bulkActions,
  minWidth = '720px',
  getSubRows,
  hidePagination = false,
  className,
}: DataTableProps<TData>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  // 只记「收起了哪些行」：菜单是异步来的，记展开集合会让后到的行默认折叠
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  // 数据变少（筛选后停在高页码）时兜底修正，避免用户看到「第 5 / 1 页」的空表
  const safePage = clampPage(page, total, pageSize)

  const tableColumns = useMemo<ColumnDef<TData, unknown>[]>(() => {
    const expandColumn: ColumnDef<TData, unknown> | null = getSubRows
      ? {
          id: '__expand',
          header: () => null,
          cell: ({ row }) =>
            row.getCanExpand() ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={row.getIsExpanded() ? '收起子项' : '展开子项'}
                aria-expanded={row.getIsExpanded()}
                onClick={() =>
                  setCollapsed((current) => ({ ...current, [row.id]: !current[row.id] }))
                }
              >
                <ChevronRight
                  className={cn('size-4 transition-transform', row.getIsExpanded() && 'rotate-90')}
                  aria-hidden="true"
                />
              </Button>
            ) : null,
          enableSorting: false,
          enableHiding: false,
          size: 36,
        }
      : null

    const withExpand = (list: ColumnDef<TData, unknown>[]) =>
      expandColumn ? [expandColumn, ...list] : list

    if (!enableSelection) return withExpand(columns)

    const selectionColumn: ColumnDef<TData, unknown> = {
      id: '__select',
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllRowsSelected()
              ? true
              : table.getIsSomeRowsSelected()
                ? 'indeterminate'
                : false
          }
          onCheckedChange={(value) => table.toggleAllRowsSelected(Boolean(value))}
          aria-label="全选当前页"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
          aria-label={`选择第 ${row.index + 1} 行`}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
    }

    return withExpand([selectionColumn, ...columns])
  }, [columns, enableSelection, getSubRows])

  // 树形的展开状态：默认全展开，只把用户收起过的行标成 false。
  // TanStack 的展开模型只在 expanded 非空时才铺开子行，所以这里要显式列出全部 id。
  const expandedState = useMemo<ExpandedState>(() => {
    if (!getSubRows) return {}
    const out: Record<string, boolean> = {}
    const walk = (list: TData[] | undefined) => {
      for (const row of list ?? []) {
        out[getRowId(row)] = collapsed[getRowId(row)] !== true
        walk(getSubRows(row))
      }
    }
    walk(data)
    return out
  }, [data, getSubRows, getRowId, collapsed])

  const tableSorting = useMemo(
    () => (sorting ? [{ id: sorting.id, desc: sorting.direction === 'desc' }] : []),
    [sorting],
  )

  // TanStack Table 返回的函数无法被 React Compiler 安全 memo，官方建议让它跳过该组件
  // oxlint-disable-next-line react/incompatible-library
  const table = useReactTable({
    data: data ?? [],
    columns: tableColumns,
    getRowId,
    state: { rowSelection, sorting: tableSorting, expanded: expandedState },
    enableRowSelection: enableSelection,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSubRows,
    getExpandedRowModel: getExpandedRowModel(),
    // 展开状态由上面的 expandedState 决定，不让 TanStack 在数据变化时自己重置
    autoResetExpanded: false,
    // 分页与排序都由服务端完成，这里只提供交互状态
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  })

  const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original)
  const selectedCount = selectedRows.length
  const hasRows = (data?.length ?? 0) > 0
  const columnCount = table.getVisibleLeafColumns().length

  function clearSelection() {
    setRowSelection({})
    table.resetRowSelection()
  }

  function renderBody() {
    if (error) return <DataTableError error={error} onRetry={onRetry} />
    if (isLoading) return <DataTableSkeleton columnCount={columnCount} />
    if (!hasRows) {
      return (
        emptyState ?? (
          <EmptyState title="暂无数据" description="换个筛选条件，或稍后刷新页面再看看。" />
        )
      )
    }

    return (
      <div
        role="region"
        aria-label="数据表格，可横向滚动"
        tabIndex={0}
        className={cn(
          'overflow-x-auto rounded-sm transition-opacity focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          isFetching && 'opacity-60',
        )}
      >
        <table className="w-full text-sm" style={{ minWidth }}>
          <thead>
            <tr className="border-b text-left">
              {table.getHeaderGroups()[0]?.headers.map((header) => {
                const sortable = header.column.getCanSort()
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={sortable ? ariaSort(sorting, header.column.id) : undefined}
                    className={cn(
                      'px-4 py-3 font-medium text-muted-foreground',
                      // 复选框列不参与自动分配宽度，否则会被撑成最宽的一列
                      header.column.id === '__select' && 'w-10 pr-0',
                      header.column.id === '__expand' && 'w-9 pr-0',
                      // 固定列必须自带不透明背景，否则滚动内容会从下方穿过去
                      header.column.columnDef.meta?.sticky === 'right' &&
                        'sticky right-0 z-10 border-l bg-card',
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                data-state={row.getIsSelected() ? 'selected' : undefined}
                className="group border-b transition-colors last:border-0 hover:bg-muted/50 data-[state=selected]:bg-muted/60"
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn(
                      'px-4 py-3 align-middle',
                      cell.column.id === '__select' && 'w-10 pr-0',
                      cell.column.id === '__expand' && 'w-9 pr-0',
                      cell.column.columnDef.meta?.sticky === 'right' &&
                        'sticky right-0 z-10 border-l bg-card transition-colors group-hover:bg-muted/50 group-data-[state=selected]:bg-muted/60',
                    )}
                  >
                    {cell.column.columnDef.meta?.indent ? (
                      <div style={{ paddingLeft: `${row.depth * 1.25}rem` }}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </div>
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <Surface variant="solid" className={cn('overflow-hidden', className)}>
      {(toolbar ||
        actions ||
        enableSelection ||
        table.getAllLeafColumns().some((c) => c.getCanHide())) && (
        <div className="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:flex-wrap lg:items-center">
          {toolbar}
          <div className="flex items-center gap-2 lg:ml-auto">
            {actions}
            <DataTableColumnToggle table={table} />
          </div>
        </div>
      )}

      {enableSelection && selectedCount > 0 && (
        <div
          role="status"
          className="flex flex-col gap-2 border-b bg-muted/40 px-4 py-2 text-xs sm:flex-row sm:items-center"
        >
          <p className="tabular-nums">
            已选 <span className="font-medium text-foreground">{selectedCount}</span> 项
          </p>
          <div className="flex items-center gap-2 sm:ml-auto">
            {bulkActions?.(selectedRows)}
            <Button variant="ghost" size="sm" onClick={clearSelection}>
              <X className="size-4" aria-hidden="true" />
              清除
            </Button>
          </div>
        </div>
      )}

      {renderBody()}

      {!isLoading && !error && !hidePagination && (
        <DataTablePagination
          page={safePage}
          pageSize={pageSize}
          total={total}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          disabled={isFetching}
        />
      )}
    </Surface>
  )
}

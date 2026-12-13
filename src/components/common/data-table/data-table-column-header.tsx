import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

import type { SortState } from '@/api/types'
import { cn } from '@/lib/utils'

interface DataTableColumnHeaderProps {
  /** 表头文案 */
  title: string
  /** 排序字段名，与 `SortState.id` 一致 */
  columnId: string
  /** 当前排序状态，由页面持有并交给接口；不可排序列可省略 */
  sort?: SortState | null
  /** 点击表头时的三态切换；不可排序列可省略 */
  onSort?: (columnId: string) => void
  /** 不可排序列只渲染纯文本，不给出可点击的假象 */
  sortable?: boolean
  className?: string
}

/**
 * 可排序表头。
 *
 * 排序状态由 `useTableQuery` 持有（服务端排序），所以这里不接 TanStack 的 column 对象，
 * 只认 `columnId` 与当前 `sort`——这样表头组件也能用在非 DataTable 的场合。
 */
export function DataTableColumnHeader({
  title,
  columnId,
  sort,
  onSort,
  sortable = true,
  className,
}: DataTableColumnHeaderProps) {
  if (!sortable || !onSort) {
    return <span className={cn('text-sm font-medium', className)}>{title}</span>
  }

  const active = sort?.id === columnId
  const direction = active ? sort.direction : null
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown

  return (
    <button
      type="button"
      onClick={() => onSort(columnId)}
      title={`按${title}排序`}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm text-sm font-medium transition-colors',
        'hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        active ? 'text-foreground' : 'text-muted-foreground',
        className,
      )}
    >
      {title}
      <Icon className={cn('size-4', active ? 'opacity-100' : 'opacity-40')} aria-hidden="true" />
    </button>
  )
}

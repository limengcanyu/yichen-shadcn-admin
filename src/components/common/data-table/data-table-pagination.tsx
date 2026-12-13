import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { PAGE_SIZE_OPTIONS, formatRange, pageCount } from '@/lib/table'

interface DataTablePaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  /** 请求进行中：按钮禁用，避免连点把页码打乱 */
  disabled?: boolean
}

/**
 * 分页条。
 *
 * 只做「上一页 / 下一页」，不做页码跳转按钮：后台列表的页码往往几十上百，
 * 一排数字既占地方又不好点，真要跳转在 M6 的命令面板里做更合适。
 */
export function DataTablePagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  disabled = false,
}: DataTablePaginationProps) {
  const totalPages = pageCount(total, pageSize)

  return (
    <div className="flex flex-col gap-2 border-t px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p className="tabular-nums">{formatRange(page, pageSize, total)}</p>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 whitespace-nowrap">
          每页
          <select
            value={pageSize}
            disabled={disabled}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            aria-label="每页条数"
            className="h-7 rounded-md border bg-card px-1.5 text-xs text-foreground tabular-nums focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
          >
            {PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          条
        </label>

        <p className="whitespace-nowrap tabular-nums">
          第 {page} / {totalPages} 页
        </p>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="上一页"
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="下一页"
            disabled={disabled || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}

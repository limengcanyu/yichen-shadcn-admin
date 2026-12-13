interface DataTableSkeletonProps {
  /** 列数，与真实表格保持一致，否则加载完列宽会跳一下 */
  columnCount: number
  /** 骨架行数，默认与每页条数的视觉高度接近即可，不需要等于 pageSize */
  rowCount?: number
}

/**
 * 首次加载的骨架屏。
 *
 * 只在「还没有任何数据」时出现；翻页刷新走 `isFetching` 的半透明处理，
 * 不然每次翻页整张表都闪一下，阅读会被打断。
 */
export function DataTableSkeleton({ columnCount, rowCount = 6 }: DataTableSkeletonProps) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="px-4 py-3">
      <span className="sr-only">正在加载数据</span>
      <div className="space-y-3">
        {Array.from({ length: rowCount }, (_, rowIndex) => (
          <div key={rowIndex} className="flex items-center gap-4">
            {Array.from({ length: columnCount }, (_, columnIndex) => (
              <div
                key={columnIndex}
                className="h-4 flex-1 animate-pulse rounded-sm bg-muted"
                style={{ animationDelay: `${(rowIndex * columnCount + columnIndex) * 40}ms` }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

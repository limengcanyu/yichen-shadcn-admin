import { AlertTriangle, RotateCw } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface DataTableErrorProps {
  /** 任意错误对象：优先取 `ApiError.message`，其余兜底成统一文案 */
  error: unknown
  /** 重试回调，通常是 `query.refetch` */
  onRetry?: () => void
}

function resolveMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) return error.message
  return '数据加载失败，请稍后重试'
}

/**
 * 错误态。
 *
 * 文案由 `api/` 层决定（那里知道是超时、401 还是服务端异常），
 * 组件只负责「说清楚 + 给一个出口」，不自己猜原因。
 */
export function DataTableError({ error, onRetry }: DataTableErrorProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid size-10 place-items-center rounded-full bg-destructive/10">
        <AlertTriangle className="size-5 text-destructive" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-medium">没能加载数据</p>
        <p className="max-w-sm text-xs text-muted-foreground">{resolveMessage(error)}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw className="size-4" aria-hidden="true" />
          重试
        </Button>
      )}
    </div>
  )
}

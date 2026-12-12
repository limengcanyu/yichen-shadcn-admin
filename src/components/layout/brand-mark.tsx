import { cn } from '@/lib/utils'

interface BrandMarkProps {
  /** 只显示方形标识，用于折叠态与窄屏 */
  compact?: boolean
  className?: string
}

/**
 * 品牌标识：方形字标 + 两行文字。
 * 侧边栏和顶部导航都要用，抽出来避免两处各写一份、改一边忘另一边。
 */
export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-sm font-semibold text-primary-foreground"
      >
        易
      </span>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold">yichen admin</p>
          <p className="truncate text-xs text-muted-foreground">shadcn/ui 骨架</p>
        </div>
      )}
    </div>
  )
}

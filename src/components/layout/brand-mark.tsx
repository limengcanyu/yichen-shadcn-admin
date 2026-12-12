import { cn } from '@/lib/utils'

interface BrandMarkProps {
  /** 只显示方形标识，用于折叠态与窄屏 */
  compact?: boolean
  className?: string
}

/**
 * 品牌标识：方形字标 + 两行文字。
 * 侧边栏、顶部导航、登录页都要用，抽出来避免几处各写一份、改一边忘另一边。
 *
 * 方标用 `--accent-brand` 而不是 `--primary`：`--primary` 在亮色下是近黑色，
 * 会和按钮上的品牌渐变对不上；品牌相关的地方必须同源（见 docs/CODE_STYLE.md 11.8）。
 * 文字固定白色，与 `btn-primary` 的 0.99 白一致，避免暗色下 `--primary-foreground` 变深。
 */
export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-md bg-[var(--accent-brand)] text-sm font-semibold text-white"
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

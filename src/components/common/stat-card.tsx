import type { LucideIcon } from 'lucide-react'

import { Surface } from '@/components/common/surface'
import { cn } from '@/lib/utils'

export interface StatDelta {
  /** 已经格式化好的文案，例如 "+12.4%" */
  text: string
  direction: 'up' | 'down' | 'flat'
}

interface StatCardProps {
  label: string
  value: string
  unit?: string
  delta?: StatDelta
  /** 迷你柱条的数据，只做趋势暗示，不承担读数 */
  series?: number[]
  icon?: LucideIcon
  className?: string
}

const deltaTone: Record<StatDelta['direction'], string> = {
  up: 'text-success',
  down: 'text-destructive',
  flat: 'text-muted-foreground',
}

/**
 * 指标卡。
 *
 * 刻意只保留 label / value / delta / series 四个能力：
 * 变成"万能卡片"以后，每加一个视觉能力都会和别处重复。
 * 迷你柱条是纯装饰（aria-hidden），真实读数由 value 文本承担。
 */
export function StatCard({
  label,
  value,
  unit,
  delta,
  series,
  icon: Icon,
  className,
}: StatCardProps) {
  const max = series && series.length > 0 ? Math.max(...series) : 0

  return (
    <Surface variant="glass" className={cn('p-4', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
      </div>

      <div className="mt-2 flex items-baseline gap-1">
        {/* tabular-nums 让数字等宽，刷新时不会左右跳 */}
        <span className="text-xl font-semibold tracking-tight tabular-nums">{value}</span>
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        {delta ? (
          <span className={cn('text-xs tabular-nums', deltaTone[delta.direction])}>
            {delta.text}
            <span className="ml-1 text-muted-foreground">较上期</span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}

        {series && series.length > 1 && (
          <span aria-hidden="true" className="hidden h-6 items-end gap-0.5 sm:flex">
            {series.map((point, index) => (
              <span
                key={index}
                className="w-1 rounded-sm bg-[var(--accent-brand)]/45"
                style={{ height: `${max > 0 ? Math.max(15, (point / max) * 100) : 15}%` }}
              />
            ))}
          </span>
        )}
      </div>
    </Surface>
  )
}

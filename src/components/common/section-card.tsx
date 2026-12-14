import type { ReactNode } from 'react'

import { Surface } from '@/components/common/surface'
import { cn } from '@/lib/utils'

interface SectionCardProps {
  title: string
  description?: string
  /** 标题右侧的操作区，通常放筛选或「更多」 */
  actions?: ReactNode
  /** 概览类用 glass，数据类用 solid */
  variant?: 'glass' | 'solid'
  className?: string
  children: ReactNode
}

/**
 * 带标题的内容卡片。
 * 标题固定 16px，避免各页面自己写 18/20 抢了页面标题的层级。
 */
export function SectionCard({
  title,
  description,
  actions,
  variant = 'solid',
  className,
  children,
}: SectionCardProps) {
  return (
    <Surface variant={variant} className={cn('flex flex-col p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-medium">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      <div className="mt-4 flex-1">{children}</div>
    </Surface>
  )
}

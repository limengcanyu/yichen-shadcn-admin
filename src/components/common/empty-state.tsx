import { Inbox, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Surface } from '@/components/common/surface'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}

/**
 * 空状态占位。
 * 用 inset 材质而不是自己画虚线边框，保证全站空态样式统一；
 * 文案只描述事实，不在组件里写死业务措辞。
 */
export function EmptyState({ icon: Icon = Inbox, title, description, action }: EmptyStateProps) {
  return (
    <Surface
      variant="inset"
      className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center"
    >
      <Icon className="size-8 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="max-w-sm text-xs text-muted-foreground">{description}</p>}
      </div>
      {action}
    </Surface>
  )
}

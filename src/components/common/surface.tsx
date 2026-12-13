import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type SurfaceVariant = 'glass' | 'solid' | 'inset'

const variants: Record<SurfaceVariant, string> = {
  // 概览、仪表盘：半透明玻璃面，靠细边与上亮渐变和纯色画布区分
  glass: 'glass rounded-card',
  // 表格、表单、详情：实底，保证长时间阅读的对比度
  solid: 'rounded-card border bg-card text-card-foreground shadow-sm',
  // 空状态：更轻的虚线容器，不和内容抢注意力
  inset: 'rounded-card border border-dashed bg-muted/40',
}

interface SurfaceProps extends ComponentProps<'div'> {
  /** 材质层级：glass 概览 / solid 数据 / inset 空态，规则见 docs/CODE_STYLE.md */
  variant?: SurfaceVariant
}

/**
 * 统一的容器材质。
 * 为什么不直接在页面写 `bg-white/60 backdrop-blur`：
 * 材质是全局约定，散落在页面里就无法统一调整，也没法做降级。
 */
export function Surface({ variant = 'solid', className, ...props }: SurfaceProps) {
  return <div className={cn('min-w-0', variants[variant], className)} {...props} />
}

import type { ReactNode } from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  /** 确认按钮文案，写成动词（「删除」「停用」），比「确定」更容易读 */
  confirmText: string
  /** 提交中：两个按钮都禁用，防止重复提交或中途关闭 */
  pending?: boolean
  /** 默认危险操作；批量停用这类「可恢复」的动作可以传 `default` */
  variant?: 'destructive' | 'default'
  /** 前置条件不满足时禁用确认（例如角色还有用户在用），比让用户点完再报错更清楚 */
  confirmDisabled?: boolean
  onConfirm: () => void
}

/**
 * 二次确认弹窗的通用外壳。
 *
 * 所有「删/停用/覆盖」这类不可逆或影响多行的动作都走它：
 * 文案由调用方决定，交互与可访问性只写一份（焦点陷阱、Esc 关闭、读屏播报都靠 Radix）。
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  pending = false,
  variant = 'destructive',
  confirmDisabled = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => (!pending ? onOpenChange(next) : undefined)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>取消</AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            disabled={pending || confirmDisabled}
            onClick={onConfirm}
          >
            {pending ? '处理中…' : confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

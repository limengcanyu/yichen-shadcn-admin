import type { UserRecord } from '@/api/users'
import { ConfirmDialog } from '@/components/common/confirm-dialog'

interface UserDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 待删除的用户，`null` 时对话框不显示内容 */
  user: UserRecord | null
  pending?: boolean
  onConfirm: () => void
}

/**
 * 删除用户的二次确认。
 *
 * 不用 `window.confirm`：拦不住样式、不能被测试驱动、暗色主题下还是白底黑字。
 * 标题里带上用户名，避免「连点两下删错人」这种最常见的误操作。
 */
export function UserDeleteDialog({
  open,
  onOpenChange,
  user,
  pending = false,
  onConfirm,
}: UserDeleteDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      pending={pending}
      title={`删除用户 ${user?.name ?? ''}？`}
      description="删除后该账号立即失效，且无法恢复。确定要继续吗？"
      confirmText="删除"
      onConfirm={onConfirm}
    />
  )
}

import type { RoleRecord } from '@/api/roles'
import { countUsersByRole } from '@/api/roles'
import { ConfirmDialog } from '@/components/common/confirm-dialog'

interface RoleDeleteDialogProps {
  role: RoleRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  pending?: boolean
  onConfirm: () => void
}

/**
 * 删除角色前的确认。
 *
 * 「还有 N 个用户在用」在这里就算出来并禁用确认按钮：
 * 让用户点下去再收到服务端 409，是把已知信息浪费掉。
 */
export function RoleDeleteDialog({
  role,
  open,
  onOpenChange,
  pending = false,
  onConfirm,
}: RoleDeleteDialogProps) {
  const used = role ? countUsersByRole(role) : 0

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={role ? `删除角色 ${role.name}？` : '删除角色？'}
      description={
        used > 0
          ? `还有 ${used} 个用户属于该角色，先把这些用户改成其他角色才能删除。`
          : '删除后该角色的权限配置会一并移除，且无法恢复。'
      }
      confirmText="删除"
      pending={pending}
      confirmDisabled={used > 0}
      onConfirm={onConfirm}
    />
  )
}

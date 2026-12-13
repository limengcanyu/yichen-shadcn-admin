import type { MenuRecord } from '@/api/menus'
import { ConfirmDialog } from '@/components/common/confirm-dialog'

interface MenuDeleteDialogProps {
  menu: MenuRecord | null
  /** 全量菜单：用来判断它下面还有没有子项 */
  menus: MenuRecord[]
  open: boolean
  onOpenChange: (open: boolean) => void
  pending?: boolean
  onConfirm: () => void
}

/**
 * 删除菜单前的确认。
 *
 * 有子菜单时直接禁用确认：服务端也会返 40904，但让用户先看到原因更好，
 * 也避免「删完父级、子级变成孤儿」这种在树里很难看的状态。
 */
export function MenuDeleteDialog({
  menu,
  menus,
  open,
  onOpenChange,
  pending = false,
  onConfirm,
}: MenuDeleteDialogProps) {
  const childCount = menu ? menus.filter((item) => item.parentId === menu.id).length : 0

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={menu ? `删除菜单 ${menu.title}？` : '删除菜单？'}
      description={
        childCount > 0
          ? `它下面还有 ${childCount} 个子项，先把子项删掉或移走才能删除。`
          : '删除后它会从所有角色的权限里消失，且无法恢复。'
      }
      confirmText="删除"
      pending={pending}
      confirmDisabled={childCount > 0}
      onConfirm={onConfirm}
    />
  )
}

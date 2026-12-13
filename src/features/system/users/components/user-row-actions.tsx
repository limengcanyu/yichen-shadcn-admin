import { MoreHorizontal, Pencil, Play, Trash2 } from 'lucide-react'

import type { UserRecord } from '@/api/users'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface UserRowActionsProps {
  user: UserRecord
  onEdit: () => void
  onToggleStatus: () => void
  onDelete: () => void
  /** 有请求在跑时禁用，避免对同一行连点 */
  disabled?: boolean
}

/**
 * 行内操作：编辑按钮直接把抽屉打开，低频动作收进「更多」。
 *
 * 停用与启用合成一个菜单项，按当前状态决定文案——两个都放上去会让人每次都要先判断。
 */
export function UserRowActions({
  user,
  onEdit,
  onToggleStatus,
  onDelete,
  disabled = false,
}: UserRowActionsProps) {
  const isDisabled = user.status === 'disabled'

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        aria-label={`编辑 ${user.name}`}
        onClick={onEdit}
      >
        <Pencil className="size-4" aria-hidden="true" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            aria-label={`${user.name} 的更多操作`}
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onToggleStatus}>
            <Play className="size-4" aria-hidden="true" />
            {isDisabled ? '启用该用户' : '停用该用户'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 className="size-4" aria-hidden="true" />
            删除用户
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

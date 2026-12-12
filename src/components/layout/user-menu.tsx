import { LogOut, Settings } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/**
 * 右上角用户菜单（M1 占位）。
 * 退出登录在 M2 接入鉴权后替换成真实的清理逻辑，
 * 现在保持 disabled，避免给出「点了没反应」的错觉。
 */
export function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="用户菜单">
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-full bg-muted text-xs font-medium"
          >
            管
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>
          <span className="block text-sm font-medium">管理员</span>
          <span className="block text-xs text-muted-foreground">admin@yichen.local</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <Settings className="size-4" aria-hidden="true" />
          个人设置
        </DropdownMenuItem>
        <DropdownMenuItem disabled>
          <LogOut className="size-4" aria-hidden="true" />
          退出登录（M2 接入）
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

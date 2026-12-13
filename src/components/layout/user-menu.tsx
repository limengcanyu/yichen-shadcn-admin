import { LogOut, Settings } from 'lucide-react'
import { useNavigate } from 'react-router'

import { logout } from '@/api/auth'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuthStore } from '@/hooks/use-auth-store'

/**
 * 右上角用户菜单。
 *
 * 登出顺序有讲究：先请求登出（失败也继续），再清本地会话。
 * 反过来的话，请求失败时用户会卡在「已经登出但服务端会话还在」的状态。
 */
export function UserMenu() {
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  const navigate = useNavigate()

  async function handleSignOut() {
    try {
      await logout()
    } catch {
      // 服务端登出失败不阻塞本地清理，否则用户会「退不出去」
    }
    signOut()
    // replace：登出后按返回键不该回到已登录的页面
    navigate('/login', { replace: true })
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="用户菜单">
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-full bg-muted text-xs font-medium"
          >
            {user?.name.slice(0, 1) ?? '未'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>
          <span className="block text-sm font-medium">{user?.name ?? '未登录'}</span>
          <span className="block truncate text-xs text-muted-foreground">{user?.email ?? '—'}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <Settings className="size-4" aria-hidden="true" />
          个人设置
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

import { LogOut } from 'lucide-react'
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
  const initial = user?.name.slice(0, 1) ?? '未'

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
            className="grid size-7 place-items-center rounded-full bg-[var(--accent-brand)]/12 text-xs font-semibold text-[var(--accent-brand)] ring-1 ring-[var(--accent-brand)]/20"
          >
            {initial}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="py-2.5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--accent-brand)]/12 text-sm font-semibold text-[var(--accent-brand)] ring-1 ring-[var(--accent-brand)]/20"
            >
              {initial}
            </span>
            <div className="min-w-0">
              <span className="block truncate text-sm font-medium">{user?.name ?? '未登录'}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {user?.email ?? '—'}
              </span>
            </div>
          </div>
          {user?.roleName && (
            <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full border border-border bg-muted/50 px-1.5 py-0.5 text-[10px] text-muted-foreground">
              <span className="size-1 rounded-full bg-[var(--accent-brand)]" aria-hidden="true" />
              {user.roleName}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

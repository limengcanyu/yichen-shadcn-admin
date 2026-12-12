import { NavLink } from 'react-router'

import { navGroups } from '@/components/layout/nav-config'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface SidebarNavProps {
  /** 折叠时只显示图标，并用 Tooltip 补回文字 */
  collapsed?: boolean
  /** 抽屉里点击导航后收起抽屉 */
  onNavigate?: () => void
}

export function SidebarNav({ collapsed = false, onNavigate }: SidebarNavProps) {
  return (
    <nav aria-label="主导航" className="flex-1 overflow-y-auto px-2 py-3">
      {navGroups.map((group) => (
        <div key={group.label} className="mb-4 last:mb-0">
          {!collapsed && (
            <p className="px-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground">
              {group.label}
            </p>
          )}

          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon
              const link = (
                <NavLink
                  to={item.path}
                  // 只有根路径需要精确匹配，否则所有子路由都会点亮「工作台」
                  end={item.path === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'relative flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors',
                      'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      collapsed && 'justify-center',
                      isActive
                        ? 'bg-[var(--nav-active-bg)] font-medium text-[var(--nav-active-fg)]'
                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                    )
                  }
                >
                  {/* children 用函数形式才能拿到 isActive，指示条要和选中样式同源 */}
                  {({ isActive }) => (
                    <>
                      {/* 左侧指示条：折叠时隐藏，避免和居中的图标挤在一起 */}
                      {!collapsed && isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 left-0 h-4 w-1 -translate-y-1/2 rounded-full bg-[var(--nav-active-bar)]"
                        />
                      )}
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{item.title}</span>}
                    </>
                  )}
                </NavLink>
              )

              return (
                <li key={item.path}>
                  {collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>{link}</TooltipTrigger>
                      <TooltipContent side="right">{item.title}</TooltipContent>
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

import { NavLink } from 'react-router'

import { navGroups } from '@/components/layout/nav-config'
import { cn } from '@/lib/utils'

/**
 * 顶部导航：把菜单拍平成一排，组间用竖线分隔。
 *
 * 为什么不显示分组标题：56px 高的条里塞不下小标题，
 * 组信息靠分隔线表达；真正的层级留给面包屑。
 * 移动端不渲染（`hidden md:block`），统一走 SidebarSheet 抽屉。
 */
export function TopNav() {
  const items = navGroups.flatMap((group) => group.items)

  return (
    <nav
      aria-label="主导航"
      className={cn(
        'hidden min-w-0 flex-1 overflow-x-auto md:block',
        // 放不下时横向滚动，但不要出现滚动条破坏顶栏观感
        '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      )}
    >
      <ul className="flex h-14 items-stretch gap-0.5">
        {items.map((item, index) => {
          const Icon = item.icon
          return (
            <li key={item.path} className="flex items-stretch">
              {/* 组与组之间加一条竖线，避免所有菜单看起来是同一个层级 */}
              {index > 0 && isNewGroup(index) && (
                <span aria-hidden="true" className="my-4 w-px bg-border" />
              )}
              <NavLink
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-2 px-3 text-sm transition-colors',
                    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
                    isActive
                      ? 'bg-[var(--nav-active-bg)] font-medium text-[var(--nav-active-fg)]'
                      : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">{item.title}</span>
                    {/* 选中指示条：竖排是左侧竖条，横排改成底部横条，色 token 同源 */}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-1/2 h-1 w-6 -translate-x-1/2 rounded-t-full bg-[var(--nav-active-bar)]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** 当前项是不是某个分组的第一项（用来决定要不要画分隔线） */
function isNewGroup(flatIndex: number) {
  let cursor = 0
  for (const group of navGroups) {
    if (cursor === flatIndex) return true
    cursor += group.items.length
  }
  return false
}

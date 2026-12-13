import { RotateCcw } from 'lucide-react'
import { NavLink } from 'react-router'

import { Button } from '@/components/ui/button'
import { useNavGroups } from '@/hooks/use-nav-menus'
import { cn } from '@/lib/utils'

/**
 * 顶部导航：把菜单拍平成一排，组间用竖线分隔。
 *
 * 为什么不显示分组标题：56px 高的条里塞不下小标题，
 * 组信息靠分隔线表达；真正的层级留给面包屑。
 * 移动端不渲染（`hidden md:block`），统一走 SidebarSheet 抽屉。
 */
export function TopNav() {
  const { groups, isPending, isError, retry } = useNavGroups()
  const items = groups.flatMap((group) => group.items)

  // 每个分组第一项的下标：渲染时在它前面画一条竖线
  const groupStarts = new Set<number>()
  let cursor = 0
  for (const group of groups) {
    groupStarts.add(cursor)
    cursor += group.items.length
  }

  return (
    <nav
      aria-label="主导航"
      aria-busy={isPending}
      className={cn(
        'hidden min-w-0 flex-1 overflow-x-auto md:block',
        // 放不下时横向滚动，但不要出现滚动条破坏顶栏观感
        '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      )}
    >
      {isPending && (
        <div className="flex h-14 items-center gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-7 w-20 animate-pulse rounded-md bg-muted/60" />
          ))}
        </div>
      )}

      {isError && (
        <div className="flex h-14 items-center gap-2">
          <span className="text-xs text-muted-foreground">导航加载失败</span>
          <Button variant="ghost" size="sm" onClick={retry} aria-label="重新加载导航">
            <RotateCcw className="size-4" aria-hidden="true" />
            重试
          </Button>
        </div>
      )}

      {!isPending && !isError && (
        <ul className="flex h-14 items-stretch gap-0.5">
          {items.map((item, index) => {
            const Icon = item.icon
            return (
              <li key={item.path} className="flex items-stretch">
                {/* 组与组之间加一条竖线，避免所有菜单看起来是同一个层级 */}
                {index > 0 && groupStarts.has(index) && (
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
                      {/* 选中指示条：竖排是左侧竖条，横排改成贴底的整条下划线 */}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--nav-active-bar)]"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      )}
    </nav>
  )
}

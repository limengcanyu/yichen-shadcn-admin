import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'

import { SidebarNav } from '@/components/layout/sidebar-nav'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/hooks/use-ui-store'
import { cn } from '@/lib/utils'

/**
 * 桌面端侧边栏。
 * 移动端不渲染它（`hidden md:flex`），由 SidebarSheet 承担同一职责。
 */
export function Sidebar() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)

  return (
    <aside
      aria-label="侧边栏"
      data-collapsed={collapsed}
      className={cn(
        'sticky top-0 hidden h-svh shrink-0 flex-col border-r border-border/60 glass-panel glass-blur',
        'transition-[width] duration-200 ease-out md:flex',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex h-14 items-center gap-2 border-b px-3',
          collapsed && 'justify-center px-0',
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-sm font-semibold text-primary-foreground"
        >
          易
        </span>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">yichen admin</p>
            <p className="truncate text-xs text-muted-foreground">shadcn/ui 骨架</p>
          </div>
        )}
      </div>

      <SidebarNav collapsed={collapsed} />

      <div className={cn('border-t p-2', collapsed && 'flex justify-center')}>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          aria-expanded={!collapsed}
          aria-label={collapsed ? '展开侧边栏' : '折叠侧边栏'}
          className={cn('text-muted-foreground', !collapsed && 'w-full justify-start')}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
          {!collapsed && <span>折叠</span>}
        </Button>
      </div>
    </aside>
  )
}

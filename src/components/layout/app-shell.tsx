import { Outlet } from 'react-router'

import { Header } from '@/components/layout/header'
import { Sidebar } from '@/components/layout/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppearanceSync } from '@/hooks/use-appearance-sync'

/**
 * 后台布局壳：左侧导航 + 顶部工具条 + 内容区。
 * 所有登录后的页面都挂在这里，页面组件只负责内容，不重复写布局。
 */
export function AppShell() {
  useAppearanceSync()

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative flex min-h-svh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header />
          {/* min-w-0 让内部表格可以横向滚动，而不是把整个布局撑破 */}
          <main className="min-w-0 flex-1 p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}

import { Outlet } from 'react-router'

import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Header } from '@/components/layout/header'
import { Sidebar } from '@/components/layout/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppearanceSync } from '@/hooks/use-appearance-sync'
import { useUiStore } from '@/hooks/use-ui-store'

/**
 * 后台布局壳：导航 + 顶栏 + 内容区。
 * 所有登录后的页面都挂在这里，页面组件只负责内容，不重复写布局。
 *
 * 壳层形态唯一判定点在这里：导航是条件渲染而不是 CSS 隐藏，
 * 否则切到顶部形态后 `<aside>` 仍留在 DOM 里参与 Tab 顺序与读屏。
 */
export function AppShell() {
  useAppearanceSync()

  const navLayout = useUiStore((state) => state.navLayout)
  const isTop = navLayout === 'top'

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative flex min-h-svh">
        {/* 键盘用户第一下 Tab 就能跳过整排导航，直接进内容区 */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
        >
          跳到主内容
        </a>

        {!isTop && <Sidebar />}

        <div className="flex min-w-0 flex-1 flex-col">
          <Header />

          {/* min-w-0 让内部表格可以横向滚动，而不是把整个布局撑破 */}
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-4 md:p-6">
            {/* 顶部形态下顶栏被导航占满，层级信息放到内容区顶部 */}
            {isTop && (
              <div className="mb-4">
                <Breadcrumbs />
              </div>
            )}
            <Outlet />
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}

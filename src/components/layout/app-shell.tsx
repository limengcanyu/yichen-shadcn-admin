import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'

import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { CommandPalette } from '@/components/layout/command-palette'
import { Header } from '@/components/layout/header'
import { Sidebar } from '@/components/layout/sidebar'
import { TabsBar } from '@/components/layout/tabs-bar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppearanceSync } from '@/hooks/use-appearance-sync'
import { useScrollRestore } from '@/hooks/use-scroll-restore'
import { useTabsStore } from '@/hooks/use-tabs-store'
import { useUiStore } from '@/hooks/use-ui-store'
import { pushRecentPage } from '@/lib/recent-pages'
import { forgetScrollPosition } from '@/lib/scroll-positions'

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

  const [commandOpen, setCommandOpen] = useState(false)
  const commandReturnFocusRef = useRef<HTMLElement | null>(null)
  const { pathname } = useLocation()
  const tabs = useTabsStore((state) => state.tabs)
  // 刷新页签时 version 加一，换 key 让内容区重新挂载并取数
  const activeVersion = tabs.find((tab) => tab.path === pathname)?.version ?? 0

  // 页面切换记/还滚动位置；刷新页签（version 变）回顶部
  useScrollRestore(pathname, activeVersion)

  // 页签关掉后它的滚动位置也没意义了，顺手清掉避免 Map 越攒越大
  const tabPathsRef = useRef(new Set<string>())
  useEffect(() => {
    const paths = new Set(tabs.map((tab) => tab.path))
    for (const path of tabPathsRef.current) {
      if (!paths.has(path)) forgetScrollPosition(path)
    }
    tabPathsRef.current = paths
  }, [tabs])

  const openCommand = useCallback((trigger?: HTMLElement) => {
    const active = trigger ?? document.activeElement
    if (active instanceof HTMLElement && active !== document.body) {
      commandReturnFocusRef.current = active
    }
    setCommandOpen(true)
  }, [])

  const toggleCommand = useCallback(() => {
    if (commandOpen) setCommandOpen(false)
    else openCommand()
  }, [commandOpen, openCommand])

  // ⌘K / Ctrl+K：在输入框里也不拦（浏览器自身没有占用这个组合）
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      toggleCommand()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleCommand])

  // 记「最近访问」给命令面板用；只记壳层下的页面，登录页不在壳里
  useEffect(() => {
    pushRecentPage(pathname)
  }, [pathname])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative flex min-h-svh" inert={commandOpen ? true : undefined}>
        {/* 键盘用户第一下 Tab 就能跳过整排导航，直接进内容区 */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
        >
          跳到主内容
        </a>

        {!isTop && <Sidebar />}

        <div className="flex min-w-0 flex-1 flex-col">
          <Header onOpenCommand={openCommand} />
          <TabsBar />

          {/* min-w-0 让内部表格可以横向滚动，而不是把整个布局撑破 */}
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-4 md:p-6">
            {/* 顶部形态下顶栏被导航占满，层级信息放到内容区顶部 */}
            {isTop && (
              <div className="mb-4">
                <Breadcrumbs />
              </div>
            )}
            <div key={activeVersion}>
              <Outlet />
            </div>
          </main>
        </div>

        {/* 常驻挂载：关闭时才能把焦点还给触发按钮，搜索词在面板内部重置 */}
        <CommandPalette
          open={commandOpen}
          onOpenChange={setCommandOpen}
          returnFocusRef={commandReturnFocusRef}
        />
      </div>
    </TooltipProvider>
  )
}

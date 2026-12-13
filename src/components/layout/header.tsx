import { Menu, Search } from 'lucide-react'
import { useState } from 'react'

import { BrandMark } from '@/components/layout/brand-mark'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { SettingsDrawer } from '@/components/layout/settings-drawer'
import { SidebarSheet } from '@/components/layout/sidebar-sheet'
import { TopNav } from '@/components/layout/top-nav'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/hooks/use-ui-store'

/**
 * 顶栏。两种形态共用一条 56px 的条：
 * - 侧边形态：面包屑 + 工具区
 * - 顶部形态：品牌 + 横向导航 + 工具区（面包屑下移到内容区顶部，见 AppShell）
 */
export function Header({ onOpenCommand }: { onOpenCommand: () => void }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const navLayout = useUiStore((state) => state.navLayout)
  const isTop = navLayout === 'top'

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/60 bar-panel px-3 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="打开导航菜单"
        onClick={() => setMobileNavOpen(true)}
      >
        <Menu className="size-4" aria-hidden="true" />
      </Button>

      {isTop && <BrandMark compact className="md:hidden" />}
      {isTop && <BrandMark className="hidden md:flex" />}

      {isTop ? <TopNav /> : <Breadcrumbs />}

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenCommand}
          aria-label="搜索页面或命令（⌘K）"
          className="gap-2 text-muted-foreground"
        >
          <Search className="size-4" aria-hidden="true" />
          <span className="hidden lg:inline">搜索</span>
          <kbd className="hidden rounded border border-border/70 px-1.5 py-0.5 font-sans text-[11px] lg:inline">
            ⌘K
          </kbd>
        </Button>
        <SettingsDrawer />
        <UserMenu />
      </div>

      <SidebarSheet open={mobileNavOpen} onOpenChange={setMobileNavOpen} />
    </header>
  )
}

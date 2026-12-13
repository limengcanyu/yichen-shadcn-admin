import { Menu } from 'lucide-react'
import { useRef, useState } from 'react'

import { BrandMark } from '@/components/layout/brand-mark'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { HeaderTools } from '@/components/layout/header-tools'
import { SidebarSheet } from '@/components/layout/sidebar-sheet'
import { TopNav } from '@/components/layout/top-nav'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/hooks/use-ui-store'

/**
 * 顶栏。两种形态共用一条 56px 的条：
 * - 侧边形态：面包屑 + 工具区
 * - 顶部形态：品牌 + 横向导航 + 工具区（面包屑下移到内容区顶部，见 AppShell）
 */
export function Header({ onOpenCommand }: { onOpenCommand: (trigger?: HTMLElement) => void }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const navLayout = useUiStore((state) => state.navLayout)
  const isTop = navLayout === 'top'

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/60 bar-panel px-3 md:px-6">
      <Button
        ref={menuButtonRef}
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

      <HeaderTools onOpenCommand={onOpenCommand} />

      <SidebarSheet
        open={mobileNavOpen}
        onOpenChange={setMobileNavOpen}
        returnFocusRef={menuButtonRef}
      />
    </header>
  )
}

import { Menu } from 'lucide-react'
import { useState } from 'react'

import { AppearancePanel } from '@/components/layout/appearance-panel'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { SidebarSheet } from '@/components/layout/sidebar-sheet'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'

export function Header() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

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

      <Breadcrumbs />

      <div className="ml-auto flex items-center gap-1">
        <AppearancePanel />
        <UserMenu />
      </div>

      <SidebarSheet open={mobileNavOpen} onOpenChange={setMobileNavOpen} />
    </header>
  )
}

import { X } from 'lucide-react'
import type { RefObject } from 'react'

import { SidebarNav } from '@/components/layout/sidebar-nav'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { restoreFocusOnClose } from '@/lib/focus'

interface SidebarSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 受控打开时没有 Trigger，关闭后由 Header 指定焦点落点 */
  returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * 移动端导航抽屉。
 * 用受控模式而不是 SheetTrigger，是因为触发按钮在 Header 里，
 * 两处状态由 Header 统一持有，避免在抽屉里再放一个隐形按钮。
 */
export function SidebarSheet({ open, onOpenChange, returnFocusRef }: SidebarSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-72 gap-0 p-0"
        onCloseAutoFocus={(event) => restoreFocusOnClose(event, returnFocusRef)}
      >
        <SheetHeader className="border-b px-4 py-3 pr-12">
          <SheetTitle className="text-base">yichen admin</SheetTitle>
          <SheetDescription className="text-xs">shadcn/ui 管理后台骨架</SheetDescription>
        </SheetHeader>

        <SheetClose asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-3 right-3 focus:outline-2 focus:outline-offset-2 focus:outline-ring focus:outline-solid"
            aria-label="关闭导航菜单"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </SheetClose>
        <SidebarNav onNavigate={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  )
}

import { SidebarNav } from '@/components/layout/sidebar-nav'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface SidebarSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * 移动端导航抽屉。
 * 用受控模式而不是 SheetTrigger，是因为触发按钮在 Header 里，
 * 两处状态由 Header 统一持有，避免在抽屉里再放一个隐形按钮。
 */
export function SidebarSheet({ open, onOpenChange }: SidebarSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 gap-0 p-0">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle className="text-base">yichen admin</SheetTitle>
          <SheetDescription className="text-xs">shadcn/ui 管理后台骨架</SheetDescription>
        </SheetHeader>
        <SidebarNav onNavigate={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  )
}

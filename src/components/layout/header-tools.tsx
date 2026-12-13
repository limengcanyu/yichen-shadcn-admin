import { Ellipsis, Maximize, Minimize, Search, Settings } from 'lucide-react'
import { useRef, useState } from 'react'

import { FullscreenToggle } from '@/components/layout/fullscreen-toggle'
import { NotificationsMenu } from '@/components/layout/notifications-menu'
import { SettingsDrawer } from '@/components/layout/settings-drawer'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useFullscreen } from '@/hooks/use-fullscreen'

interface HeaderToolsProps {
  onOpenCommand: (trigger?: HTMLElement) => void
}

/**
 * 顶栏工具组，顺序固定：搜索 → 全屏 → 通知 → 设置 → 头像。
 *
 * 宽屏逐个摆出来；窄屏（< lg）把搜索 / 全屏 / 设置收进「更多」，
 * 通知和头像留在外面——未读点是状态，藏进二级菜单等于没有。
 */
export function HeaderTools({ onOpenCommand }: HeaderToolsProps) {
  const isNarrow = useMediaQuery('(max-width: 1023px)')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const settingsReturnFocusRef = useRef<HTMLElement | null>(null)
  const { supported: fullscreenSupported, isFullscreen, toggle: toggleFullscreen } = useFullscreen()

  return (
    <div className="ml-auto flex shrink-0 items-center gap-1">
      {isNarrow ? (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button ref={moreButtonRef} variant="ghost" size="icon" aria-label="更多工具">
                <Ellipsis className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onSelect={() => onOpenCommand(moreButtonRef.current ?? undefined)}>
                <Search className="size-4" aria-hidden="true" />
                搜索页面
                <DropdownMenuShortcut>⌘K</DropdownMenuShortcut>
              </DropdownMenuItem>
              {fullscreenSupported && (
                <DropdownMenuItem onSelect={() => void toggleFullscreen()}>
                  {isFullscreen ? (
                    <Minimize className="size-4" aria-hidden="true" />
                  ) : (
                    <Maximize className="size-4" aria-hidden="true" />
                  )}
                  {isFullscreen ? '退出全屏' : '进入全屏'}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onSelect={() => {
                  settingsReturnFocusRef.current = moreButtonRef.current
                  setSettingsOpen(true)
                }}
              >
                <Settings className="size-4" aria-hidden="true" />
                外观与布局
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <NotificationsMenu />
          <UserMenu />
        </>
      ) : (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={(event) => onOpenCommand(event.currentTarget)}
                aria-label="搜索 ⌘K"
                className="gap-2 text-muted-foreground"
              >
                <Search className="size-4" aria-hidden="true" />
                搜索
                <kbd
                  aria-hidden="true"
                  className="rounded border border-border/70 px-1.5 py-0.5 font-sans text-[11px]"
                >
                  ⌘K
                </kbd>
              </Button>
            </TooltipTrigger>
            <TooltipContent>搜索页面或命令</TooltipContent>
          </Tooltip>

          <FullscreenToggle />
          <NotificationsMenu />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="外观与布局设置"
                onClick={(event) => {
                  settingsReturnFocusRef.current = event.currentTarget
                  setSettingsOpen(true)
                }}
              >
                <Settings className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>外观与布局</TooltipContent>
          </Tooltip>

          <UserMenu />
        </>
      )}

      <SettingsDrawer
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        returnFocusRef={settingsReturnFocusRef}
      />
    </div>
  )
}

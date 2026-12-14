import { ChevronsRight, RefreshCw, X, XCircle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'

import { useQueryClient } from '@tanstack/react-query'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useNavGroups } from '@/hooks/use-nav-menus'
import { useTabsStore } from '@/hooks/use-tabs-store'
import { HOME_PATH } from '@/lib/tabs'
import { cn } from '@/lib/utils'

/**
 * 多页签条：把访问过的业务页留在顶栏下方。
 *
 * 语义用导航而不是 tablist：每个页签是链接，关闭是独立按钮，
 * `aria-current="page"` 标当前页；不要求实现方向键与 aria-controls。
 */
export function TabsBar() {
  const { groups, isPending, isError } = useNavGroups()
  const items = useMemo(() => groups.flatMap((group) => group.items), [groups])
  const meta = useMemo(() => new Map(items.map((item) => [item.path, item])), [items])
  const allowedPaths = useMemo(() => items.map((item) => item.path), [items])

  const tabs = useTabsStore((state) => state.tabs)
  const syncActive = useTabsStore((state) => state.syncActive)
  const close = useTabsStore((state) => state.close)
  const closeOthers = useTabsStore((state) => state.closeOthers)
  const closeRight = useTabsStore((state) => state.closeRight)
  const refresh = useTabsStore((state) => state.refresh)
  const queryClient = useQueryClient()

  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  const activeRef = useRef<HTMLAnchorElement | null>(null)
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>())
  const pendingFocus = useRef<string | null>(null)
  const menuPath = useRef<string | null>(null)
  const [menu, setMenu] = useState<{ path: string; x: number; y: number } | null>(null)

  // 地址变化时开签 / 更新 search；菜单未就绪前不开，避免拿不到标题和权限
  useEffect(() => {
    if (isPending || isError) return
    syncActive(pathname, search, allowedPaths)
  }, [pathname, search, allowedPaths, isPending, isError, syncActive])

  // 切页或新开签后，让当前页签留在可视区
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [pathname, tabs.length])

  // 关闭当前页后把焦点交给新激活的页签，键盘用户不丢位置
  useEffect(() => {
    const target = pendingFocus.current
    if (!target) return
    pendingFocus.current = null
    linkRefs.current.get(target)?.focus()
  }, [tabs, pathname])

  if (isPending) {
    // 占位保持高度，避免菜单加载完成后内容整体下跳
    return <div aria-hidden="true" className="h-9 border-b border-border/60 bar-panel" />
  }

  if (isError) return null

  const visibleTabs = tabs.filter((tab) => meta.has(tab.path))
  if (visibleTabs.length === 0) return null

  function goTo(path: string) {
    const target = visibleTabs.find((tab) => tab.path === path)
    navigate({ pathname: path, search: target?.search ?? '' })
  }

  function closeTab(path: string) {
    const wasActive = pathname === path
    const next = close(path)
    if (!wasActive) return

    pendingFocus.current = next
    if (!next) {
      navigate(HOME_PATH)
      return
    }
    goTo(next)
  }

  function openMenu(path: string, x: number, y: number) {
    menuPath.current = path
    setMenu({ path, x, y })
  }

  function handleMenuOpenChange(open: boolean) {
    if (open) return
    setMenu(null)
    // 菜单关闭后焦点回到对应页签，而不是停在 1px 的定位锚点上
    window.setTimeout(() => {
      const path = menuPath.current
      if (path) linkRefs.current.get(path)?.focus()
    }, 0)
  }

  function runMenuAction(action: 'refresh' | 'close' | 'close-others' | 'close-right') {
    const path = menu?.path
    if (!path) return

    if (action === 'refresh') {
      // 只刷新页面数据，菜单是壳层配置，不跟着重取
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== 'menus',
      })
      refresh(path)
      return
    }

    if (action === 'close') {
      closeTab(path)
      return
    }

    if (action === 'close-others') {
      closeOthers(path)
      if (pathname !== path) goTo(path)
      return
    }

    const targetIndex = visibleTabs.findIndex((tab) => tab.path === path)
    const activeIndex = visibleTabs.findIndex((tab) => tab.path === pathname)
    closeRight(path)
    if (activeIndex > targetIndex) goTo(path)
  }

  const menuTab = menu ? visibleTabs.find((tab) => tab.path === menu.path) : undefined
  const menuIndex = menu ? visibleTabs.findIndex((tab) => tab.path === menu.path) : -1
  const canCloseOthers = visibleTabs.some(
    (tab) => tab.path !== HOME_PATH && tab.path !== menu?.path,
  )

  return (
    <div className="sticky top-14 z-20 flex h-9 items-stretch border-b border-border/60 bar-panel">
      <nav
        aria-label="已打开的页面"
        className="flex min-w-0 flex-1 [scrollbar-width:none] items-stretch gap-1 overflow-x-auto px-2 [&::-webkit-scrollbar]:hidden"
      >
        {visibleTabs.map((tab) => {
          const item = meta.get(tab.path)
          if (!item) return null

          const Icon = item.icon
          const active = pathname === tab.path
          const closable = tab.path !== HOME_PATH

          return (
            <div
              key={tab.path}
              className={cn(
                'group relative flex max-w-[12.5rem] min-w-[7.5rem] items-center rounded-t-md transition-colors',
                active
                  ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
              onContextMenu={(event) => {
                event.preventDefault()
                openMenu(tab.path, event.clientX, event.clientY)
              }}
              onKeyDown={(event) => {
                if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                  event.preventDefault()
                  const rect = event.currentTarget.getBoundingClientRect()
                  openMenu(tab.path, rect.left + 8, rect.bottom - 4)
                }
              }}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-0.5 rounded-full bg-[var(--accent-brand)]"
                />
              )}

              <Link
                ref={(node) => {
                  if (node) {
                    linkRefs.current.set(tab.path, node)
                    if (active) activeRef.current = node
                  } else {
                    linkRefs.current.delete(tab.path)
                    if (active && activeRef.current === node) activeRef.current = null
                  }
                }}
                to={{ pathname: tab.path, search: tab.search }}
                aria-current={active ? 'page' : undefined}
                aria-haspopup="menu"
                className="flex min-w-0 flex-1 items-center gap-1.5 py-2 pr-1 pl-2.5 text-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onMouseDown={(event) => {
                  if (event.button === 1) event.preventDefault()
                }}
                onClick={() => {
                  // 点在当前页签上不会再导航，但「回到顶部」是用户预期
                  if (active) window.scrollTo(0, 0)
                }}
                onAuxClick={(event) => {
                  if (event.button !== 1) return
                  event.preventDefault()
                  if (closable) closeTab(tab.path)
                }}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.title}</span>
              </Link>

              {closable && (
                <button
                  type="button"
                  aria-label={`关闭 ${item.title}`}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    closeTab(tab.path)
                  }}
                  className={cn(
                    'mr-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded transition-opacity hover:bg-muted focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    active ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-100',
                  )}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )
        })}
      </nav>

      <button
        type="button"
        aria-label="页签操作"
        aria-haspopup="menu"
        aria-expanded={menu !== null}
        disabled={!visibleTabs.some((tab) => tab.path === pathname)}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          openMenu(pathname, rect.left, rect.bottom - 4)
        }}
        className="flex shrink-0 items-center border-l border-border/60 px-2 text-muted-foreground hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 md:hidden"
      >
        <ChevronsRight className="size-4" aria-hidden="true" />
      </button>

      <DropdownMenu open={menu !== null} onOpenChange={handleMenuOpenChange}>
        <DropdownMenuTrigger asChild>
          <span
            aria-hidden="true"
            className="fixed size-px"
            style={{ left: menu?.x ?? 0, top: menu?.y ?? 0 }}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-44"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <DropdownMenuItem onSelect={() => runMenuAction('refresh')}>
            <RefreshCw aria-hidden="true" />
            刷新
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!menuTab || menuTab.path === HOME_PATH}
            onSelect={() => runMenuAction('close')}
          >
            <X aria-hidden="true" />
            关闭
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={!canCloseOthers}
            onSelect={() => runMenuAction('close-others')}
          >
            <XCircle aria-hidden="true" />
            关闭其他
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={menuIndex === -1 || menuIndex === visibleTabs.length - 1}
            onSelect={() => runMenuAction('close-right')}
          >
            <ChevronsRight aria-hidden="true" />
            关闭右侧
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

import { X } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'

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

  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  const activeRef = useRef<HTMLAnchorElement | null>(null)
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>())
  const pendingFocus = useRef<string | null>(null)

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

  function handleClose(event: React.MouseEvent, path: string) {
    event.preventDefault()
    event.stopPropagation()

    const wasActive = pathname === path
    const next = close(path)
    if (!wasActive) return

    pendingFocus.current = next
    if (!next) {
      navigate(HOME_PATH)
      return
    }

    const target = visibleTabs.find((tab) => tab.path === next)
    navigate({ pathname: next, search: target?.search ?? '' })
  }

  return (
    <nav
      aria-label="已打开的页面"
      className="sticky top-14 z-20 flex h-9 [scrollbar-width:none] items-stretch gap-1 overflow-x-auto border-b border-border/60 bar-panel px-2 [&::-webkit-scrollbar]:hidden"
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
              'group relative flex max-w-[200px] min-w-[120px] items-center rounded-t-md transition-colors',
              active
                ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
            )}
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
              className="flex min-w-0 flex-1 items-center gap-1.5 py-2 pr-1 pl-2.5 text-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.title}</span>
            </Link>

            {closable && (
              <button
                type="button"
                aria-label={`关闭 ${item.title}`}
                onClick={(event) => handleClose(event, tab.path)}
                className={cn(
                  'mr-1 rounded p-0.5 transition-opacity hover:bg-muted focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-100',
                )}
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            )}
          </div>
        )
      })}
    </nav>
  )
}

import { LogOut, Monitor, Moon, Palette, Rows3, Search, Sun, type LucideIcon } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { useNavigate } from 'react-router'

import { logout } from '@/api/auth'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useAppearanceStore } from '@/hooks/use-appearance-store'
import { useAuthStore } from '@/hooks/use-auth-store'
import { useNavGroups } from '@/hooks/use-nav-menus'
import { ACCENT_OPTIONS, DENSITY_OPTIONS } from '@/lib/appearance'
import { restoreFocusOnClose } from '@/lib/focus'
import { readRecentPages } from '@/lib/recent-pages'
import type { ThemeMode } from '@/lib/theme'
import { cn } from '@/lib/utils'

const MODE_OPTIONS: { value: ThemeMode; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
  { value: 'system', label: '跟随系统', icon: Monitor },
]

interface Command {
  id: string
  group: string
  title: string
  /** 右侧灰字：页面给路径，外观项给当前值，一眼看出会改什么 */
  hint?: string
  icon: LucideIcon
  run: () => void
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 关闭后焦点回到哪：受控弹层没有 Trigger，需要调用方记下打开它的按钮 */
  returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * 命令面板（⌘K）。
 *
 * 自研而不引 `cmdk`：这里只需要「分组 + 包含匹配 + ↑↓ + 回车」，
 * 键盘语义用 listbox/option 手写清楚，比多一个依赖更好维护。
 *
 * 页面列表来自 `useNavGroups()`，也就是当前账号的菜单——没有权限的页面
 * 不会出现在面板里，跳过去也只会看到 403。
 */
export function CommandPalette({ open, onOpenChange, returnFocusRef }: CommandPaletteProps) {
  const navigate = useNavigate()
  const { groups, isPending } = useNavGroups()
  const setMode = useAppearanceStore((state) => state.setMode)
  const setAccent = useAppearanceStore((state) => state.setAccent)
  const setDensity = useAppearanceStore((state) => state.setDensity)
  const signOut = useAuthStore((state) => state.signOut)

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const optionRefs = useRef(new Map<string, HTMLButtonElement>())

  const handleOpenChange = useCallback(
    (next: boolean) => {
      // 壳层让面板常驻（关闭后才能把焦点还给触发按钮），搜索词要在关闭时手动清掉
      if (!next) {
        setQuery('')
        setActiveIndex(0)
      }
      onOpenChange(next)
    },
    [onOpenChange],
  )

  const close = useCallback(() => {
    handleOpenChange(false)
  }, [handleOpenChange])

  const pageCommands = useMemo<Command[]>(
    () =>
      groups.flatMap((group) =>
        group.items.map((item) => ({
          id: `page:${item.path}`,
          group: group.label || '页面',
          title: item.title,
          hint: item.path,
          icon: item.icon,
          run: () => {
            navigate(item.path)
            close()
          },
        })),
      ),
    [groups, navigate, close],
  )

  const recentCommands = useMemo<Command[]>(() => {
    if (!open) return []

    const byPath = new Map(
      pageCommands.filter((item) => item.hint).map((item) => [item.hint, item]),
    )
    return readRecentPages().flatMap((path) => {
      const page = byPath.get(path)
      return page ? [{ ...page, id: `recent:${path}`, group: '最近访问' }] : []
    })
  }, [open, pageCommands])

  const appearanceCommands = useMemo<Command[]>(() => {
    const modes = MODE_OPTIONS.map((option) => ({
      id: `mode:${option.value}`,
      group: '外观',
      title: `明暗：${option.label}`,
      hint: '外观',
      icon: option.icon,
      run: () => {
        setMode(option.value)
        close()
      },
    }))

    const accents = ACCENT_OPTIONS.map((option) => ({
      id: `accent:${option.value}`,
      group: '主题色',
      title: option.label,
      hint: '主题色',
      icon: Palette,
      run: () => {
        setAccent(option.value)
        close()
      },
    }))

    const densities = DENSITY_OPTIONS.map((option) => ({
      id: `density:${option.value}`,
      group: '外观',
      title: `密度：${option.label}`,
      hint: '外观',
      icon: Rows3,
      run: () => {
        setDensity(option.value)
        close()
      },
    }))

    return [...modes, ...densities, ...accents]
  }, [setMode, setAccent, setDensity, close])

  const accountCommands = useMemo<Command[]>(
    () => [
      {
        id: 'account:logout',
        group: '账号',
        title: '退出登录',
        icon: LogOut,
        run: () => {
          close()
          // 服务端登出失败不阻塞本地清理，和顶栏用户菜单保持一致
          void logout()
            .catch(() => undefined)
            .then(() => {
              signOut()
              navigate('/login', { replace: true })
            })
        },
      },
    ],
    [navigate, signOut, close],
  )

  const commands = useMemo(
    () => [...recentCommands, ...pageCommands, ...appearanceCommands, ...accountCommands],
    [recentCommands, pageCommands, appearanceCommands, accountCommands],
  )

  const filtered = useMemo(() => {
    // 空格分词后逐个要求命中：「主题色 青」能同时靠 hint 和标题匹配
    const keywords = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (keywords.length === 0) return commands

    return commands.filter((command) => {
      const haystack = `${command.title} ${command.hint ?? ''} ${command.group}`.toLowerCase()
      return keywords.every((keyword) => haystack.includes(keyword))
    })
  }, [commands, query])

  /** 过滤后条目变少时把高亮拉回范围内，避免「回车打开了看不见的那条」 */
  const safeIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1)
  const activeCommand = filtered[safeIndex]

  const grouped = useMemo(() => {
    const result: { label: string; items: { command: Command; index: number }[] }[] = []

    filtered.forEach((command, index) => {
      const last = result[result.length - 1]
      if (last && last.label === command.group) {
        last.items.push({ command, index })
      } else {
        result.push({ label: command.group, items: [{ command, index }] })
      }
    })

    return result
  }, [filtered])

  function moveActive(delta: number) {
    if (filtered.length === 0) return

    const next = (safeIndex + delta + filtered.length) % filtered.length
    setActiveIndex(next)
    optionRefs.current.get(filtered[next]?.id ?? '')?.scrollIntoView({ block: 'nearest' })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(event.key === 'ArrowDown' ? 1 : -1)
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      activeCommand?.run()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
        onCloseAutoFocus={(event) => restoreFocusOnClose(event, returnFocusRef)}
      >
        <DialogTitle className="sr-only">命令面板</DialogTitle>
        <DialogDescription className="sr-only">
          搜索页面、切换主题与密度，或退出登录
        </DialogDescription>

        <div className="flex items-center gap-2 border-b border-border/60 px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            ref={inputRef}
            role="combobox"
            aria-label="搜索命令"
            aria-expanded="true"
            aria-controls="command-list"
            aria-autocomplete="list"
            aria-activedescendant={activeCommand ? `command-option-${activeCommand.id}` : undefined}
            placeholder="搜索页面或命令…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={handleKeyDown}
            className="h-11 border-0 bg-transparent shadow-none focus-visible:ring-0"
          />
          <kbd className="hidden shrink-0 rounded border border-border/70 px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground sm:block">
            Esc
          </kbd>
        </div>

        <div className="max-h-[min(60vh,26rem)] overflow-y-auto p-2">
          {isPending && (
            <p role="status" className="px-3 py-6 text-center text-sm text-muted-foreground">
              正在加载菜单…
            </p>
          )}

          {!isPending && filtered.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">没有匹配的命令</p>
          )}

          <div id="command-list" role="listbox" aria-label="命令列表">
            {grouped.map((group) => (
              <div
                key={group.label}
                role="group"
                aria-label={group.label}
                className="mb-1 last:mb-0"
              >
                <p
                  aria-hidden="true"
                  className="px-2 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground"
                >
                  {group.label}
                </p>
                <ul role="presentation">
                  {group.items.map(({ command, index }) => {
                    const Icon = command.icon
                    const isActive = index === safeIndex

                    return (
                      <li key={command.id} role="presentation">
                        <button
                          type="button"
                          id={`command-option-${command.id}`}
                          role="option"
                          aria-selected={isActive}
                          ref={(node) => {
                            if (node) optionRefs.current.set(command.id, node)
                            else optionRefs.current.delete(command.id)
                          }}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => command.run()}
                          className={cn(
                            'flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm transition-colors',
                            isActive
                              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]'
                              : 'text-foreground/80 hover:bg-muted',
                          )}
                        >
                          <Icon className="size-4 shrink-0 opacity-80" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate">{command.title}</span>
                          {command.hint && (
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {command.hint}
                            </span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-border/60 px-3 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ 选择</span>
          <span>↵ 打开</span>
          <span className="sm:hidden">Esc 关闭</span>
          <span className="ml-auto hidden sm:inline">⌘K 打开 / 关闭</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

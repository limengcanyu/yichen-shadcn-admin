import { ChevronRight } from 'lucide-react'
import { useMemo, useRef, useState, type KeyboardEvent } from 'react'

import type { MenuRecord } from '@/api/menus'
import { Checkbox } from '@/components/ui/checkbox'
import { buildTree, collectLeafIds, deriveCheckStates, type TreeNode } from '@/lib/tree'
import { cn } from '@/lib/utils'

interface PermissionTreeProps {
  /** 扁平菜单（含目录），内部自己建树 */
  items: MenuRecord[]
  /** 已勾选的叶子菜单 id；父级的勾选/半选由子级推导 */
  value: string[]
  onChange: (leafIds: string[]) => void
  disabled?: boolean
  /** 读屏用的树名，例如「角色权限」 */
  label?: string
}

/**
 * 权限树。
 *
 * 三个刻意的决定：
 * 1. **只交叶子**：勾父级等于勾它的全部子级，父级自身不进 `value`，
 *    所以不会出现「父勾了、子没勾」这种需要清理的矛盾状态；
 * 2. **半选用推导**：`deriveCheckStates` 现算三态，组件不存第二份状态；
 * 3. **键盘可达**：↑↓ 移动、→ 展开/进子级、← 收起/回父级、空格勾选。
 *    树形控件是键盘用户最容易卡住的地方，这条不能省。
 */
export function PermissionTree({
  items,
  value,
  onChange,
  disabled = false,
  label = '权限树',
}: PermissionTreeProps) {
  const tree = useMemo(() => buildTree(items), [items])
  const checked = useMemo(() => new Set(value), [value])
  const states = useMemo(() => deriveCheckStates(tree, checked), [tree, checked])

  // 存「收起了哪些目录」而不是「展开了哪些」：菜单是异步来的，
  // 首次渲染时 items 还是空数组，存展开集合会让后到的目录全是折叠态
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [focusedId, setFocusedId] = useState<string | null>(items[0]?.id ?? null)
  const rowRefs = useRef(new Map<string, HTMLDivElement>())

  /** 当前可见行：折叠的子树不参与键盘上下移动 */
  const rows = useMemo(() => {
    const out: { item: MenuRecord; depth: number }[] = []
    const walk = (nodes: TreeNode<MenuRecord>[], depth: number) => {
      for (const node of nodes) {
        out.push({ item: node.item, depth })
        if (node.children.length > 0 && !collapsed.has(node.item.id)) walk(node.children, depth + 1)
      }
    }
    walk(tree, 0)
    return out
  }, [tree, collapsed])

  /** 目录 → 它的全部叶子；菜单 → 它自己。勾选动作只操作这份集合 */
  function leavesOf(item: MenuRecord): string[] {
    return item.type === 'dir' ? collectLeafIds(items, item.id) : [item.id]
  }

  function toggle(item: MenuRecord) {
    if (disabled) return
    const leaves = leavesOf(item)
    const next = new Set(value)
    const allChecked = leaves.every((id) => next.has(id))

    for (const id of leaves) {
      if (allChecked) next.delete(id)
      else next.add(id)
    }
    onChange([...next])
  }

  function toggleExpanded(item: MenuRecord) {
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(item.id)) next.delete(item.id)
      else next.add(item.id)
      return next
    })
  }

  function focusRow(id: string) {
    setFocusedId(id)
    rowRefs.current.get(id)?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>, item: MenuRecord, index: number) {
    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault()
        const next = rows[index + 1]
        if (next) focusRow(next.item.id)
        break
      }
      case 'ArrowUp': {
        event.preventDefault()
        const previous = rows[index - 1]
        if (previous) focusRow(previous.item.id)
        break
      }
      case 'ArrowRight': {
        event.preventDefault()
        if (item.type === 'dir' && collapsed.has(item.id)) toggleExpanded(item)
        break
      }
      case 'ArrowLeft': {
        event.preventDefault()
        if (item.type === 'dir' && !collapsed.has(item.id)) toggleExpanded(item)
        break
      }
      case ' ':
      case 'Enter': {
        event.preventDefault()
        toggle(item)
        break
      }
      default:
        break
    }
  }

  return (
    <ul
      role="tree"
      aria-label={label}
      aria-multiselectable="true"
      aria-disabled={disabled || undefined}
      className="max-h-72 overflow-y-auto rounded-md border border-border/60 p-1"
    >
      {rows.map(({ item, depth }, index) => {
        const state = states.get(item.id) ?? 'unchecked'
        const hasChildren = item.type === 'dir'
        const isExpanded = !collapsed.has(item.id)

        return (
          <li key={item.id} role="none">
            <div
              role="treeitem"
              aria-checked={
                state === 'checked' ? true : state === 'indeterminate' ? 'mixed' : false
              }
              aria-level={depth + 1}
              aria-expanded={hasChildren ? isExpanded : undefined}
              aria-disabled={disabled || undefined}
              tabIndex={focusedId === item.id ? 0 : -1}
              ref={(element) => {
                if (element) rowRefs.current.set(item.id, element)
                else rowRefs.current.delete(item.id)
              }}
              onFocus={() => setFocusedId(item.id)}
              onKeyDown={(event) => handleKeyDown(event, item, index)}
              onClick={() => toggle(item)}
              className={cn(
                'flex cursor-pointer items-center gap-1.5 rounded-sm py-1.5 pr-2 text-sm outline-none',
                'hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/60',
                disabled && 'cursor-not-allowed opacity-60 hover:bg-transparent',
              )}
              style={{ paddingLeft: `${depth * 1.25 + 0.25}rem` }}
            >
              {hasChildren ? (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={(event) => {
                    event.stopPropagation()
                    toggleExpanded(item)
                  }}
                  className="grid size-4 shrink-0 place-items-center rounded-sm text-muted-foreground hover:text-foreground"
                >
                  <ChevronRight
                    className={cn('size-3.5 transition-transform', isExpanded && 'rotate-90')}
                  />
                </button>
              ) : (
                <span aria-hidden="true" className="size-4 shrink-0" />
              )}

              <Checkbox
                checked={
                  state === 'checked' ? true : state === 'indeterminate' ? 'indeterminate' : false
                }
                disabled={disabled}
                tabIndex={-1}
                aria-hidden="true"
                className="pointer-events-none"
              />

              <span className={cn('truncate', item.type === 'dir' && 'font-medium')}>
                {item.title}
              </span>
              {item.type === 'menu' && (
                <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
                  {item.path}
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

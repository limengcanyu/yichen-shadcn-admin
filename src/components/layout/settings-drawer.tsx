import { Check, RotateCcw, Settings, X } from 'lucide-react'
import { useState, type RefObject } from 'react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useAppearanceStore } from '@/hooks/use-appearance-store'
import { useUiStore } from '@/hooks/use-ui-store'
import type { AccentName, Density } from '@/lib/appearance'
import { ACCENT_OPTIONS, DENSITY_OPTIONS, DEFAULT_ACCENT, DEFAULT_DENSITY } from '@/lib/appearance'
import { restoreFocusOnClose } from '@/lib/focus'
import type { NavLayout } from '@/lib/nav-layout'
import { DEFAULT_NAV_LAYOUT, NAV_LAYOUT_OPTIONS } from '@/lib/nav-layout'
import type { ThemeMode } from '@/lib/theme'
import { cn } from '@/lib/utils'

const modeOptions: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: '亮色' },
  { value: 'dark', label: '暗色' },
  { value: 'system', label: '跟随系统' },
]

interface SegmentProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/**
 * 分段控件。
 * 手写而不是引 radio-group：消费者只有几个枚举档位，
 * 引一个组件库反而多一层依赖和样式覆盖。
 */
function Segment<T extends string>({ label, options, value, onChange }: SegmentProps<T>) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted-foreground">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-md bg-muted p-0.5">
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={cn(
                'h-7 flex-1 rounded-sm text-xs transition-colors',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                active
                  ? 'bg-[var(--segment-active-bg)] font-medium text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * 外观与布局设置抽屉（右侧滑出）。
 *
 * 为什么不继续用 Popover：选项会越来越多（主题/布局/密度，后续还有标签栏等），
 * 浮层撑不下，抽屉能竖着分组、加项不改结构，手机上也不会被挤出屏幕。
 * 改动即时生效，没有「保存」按钮，状态由两个 store 各自持久化。
 */
interface SettingsDrawerProps {
  /** 受控打开：顶栏工具组要在「更多」菜单里打开同一个抽屉 */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** 受控打开时没有 Trigger，关闭后由调用方指定焦点落点 */
  returnFocusRef?: RefObject<HTMLElement | null>
}

export function SettingsDrawer({
  open: controlledOpen,
  onOpenChange,
  returnFocusRef,
}: SettingsDrawerProps = {}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const open = controlledOpen ?? uncontrolledOpen
  const setOpen = onOpenChange ?? setUncontrolledOpen

  const mode = useAppearanceStore((state) => state.mode)
  const accent = useAppearanceStore((state) => state.accent)
  const density = useAppearanceStore((state) => state.density)
  const setMode = useAppearanceStore((state) => state.setMode)
  const setAccent = useAppearanceStore((state) => state.setAccent)
  const setDensity = useAppearanceStore((state) => state.setDensity)

  const navLayout = useUiStore((state) => state.navLayout)
  const setNavLayout = useUiStore((state) => state.setNavLayout)

  const reset = () => {
    setMode('system')
    setAccent(DEFAULT_ACCENT)
    setDensity(DEFAULT_DENSITY)
    setNavLayout(DEFAULT_NAV_LAYOUT)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && (
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="外观与布局设置">
            <Settings className="size-4" aria-hidden="true" />
          </Button>
        </SheetTrigger>
      )}

      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-80 gap-0 p-0 sm:max-w-sm"
        onCloseAutoFocus={(event) => restoreFocusOnClose(event, returnFocusRef)}
      >
        <SheetHeader className="border-b px-4 py-3 pr-12">
          <SheetTitle className="text-base">外观与布局</SheetTitle>
          <SheetDescription className="text-xs">改动即时生效，只保存在本机浏览器</SheetDescription>
        </SheetHeader>

        {/* 自建关闭按钮：sheet 自带的可读名是英文 "Close" */}
        <SheetClose asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-3 right-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
            aria-label="关闭设置"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </SheetClose>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <Segment label="模式" options={modeOptions} value={mode} onChange={setMode} />

          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">主题色</p>
            <div role="radiogroup" aria-label="主题色" className="grid grid-cols-3 gap-2">
              {ACCENT_OPTIONS.map((option) => {
                const active = option.value === accent
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={option.label}
                    onClick={() => setAccent(option.value as AccentName)}
                    className={cn(
                      'flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition-colors',
                      'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      active
                        ? 'border-[var(--accent-brand)] bg-[var(--nav-active-bg)] font-medium text-[var(--nav-active-fg)]'
                        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: option.swatch }}
                      className="grid size-5 shrink-0 place-items-center rounded-full"
                    >
                      {active && <Check className="size-3 text-white" />}
                    </span>
                    <span className="truncate">{option.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-3 border-t pt-4">
            <Segment<NavLayout>
              label="导航形态"
              options={NAV_LAYOUT_OPTIONS}
              value={navLayout}
              onChange={setNavLayout}
            />
            <p className="text-xs text-muted-foreground">
              顶部形态下导航在顶栏，面包屑移到内容区顶部；窄屏两种形态都收进抽屉。
            </p>

            <Segment<Density>
              label="密度"
              options={DENSITY_OPTIONS}
              value={density}
              onChange={setDensity}
            />
          </div>
        </div>

        <div className="border-t p-3">
          <Button variant="secondary" size="sm" className="w-full" onClick={reset}>
            <RotateCcw className="size-3.5" aria-hidden="true" />
            恢复默认
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

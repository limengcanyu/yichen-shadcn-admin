import { Check, Palette } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAppearanceStore } from '@/hooks/use-appearance-store'
import type { AccentName, Density } from '@/lib/appearance'
import { ACCENT_OPTIONS, DENSITY_OPTIONS } from '@/lib/appearance'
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
 * 手写而不是引 radio-group：只有两个消费者（模式、密度），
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
 * 外观面板：明暗 + 主题色 + 密度。
 * 改动即时生效，不需要「保存」按钮；状态由 useAppearanceStore 持久化。
 */
export function AppearancePanel() {
  const mode = useAppearanceStore((state) => state.mode)
  const accent = useAppearanceStore((state) => state.accent)
  const density = useAppearanceStore((state) => state.density)
  const setMode = useAppearanceStore((state) => state.setMode)
  const setAccent = useAppearanceStore((state) => state.setAccent)
  const setDensity = useAppearanceStore((state) => state.setDensity)

  const currentAccent = ACCENT_OPTIONS.find((option) => option.value === accent)

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`外观设置，当前主题色${currentAccent?.label ?? ''}`}
        >
          <Palette className="size-4" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 space-y-4">
        <Segment label="模式" options={modeOptions} value={mode} onChange={setMode} />

        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">主题色</p>
          <div role="radiogroup" aria-label="主题色" className="flex items-center gap-2">
            {ACCENT_OPTIONS.map((option) => {
              const active = option.value === accent
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={option.label}
                  title={option.label}
                  onClick={() => setAccent(option.value as AccentName)}
                  style={{ backgroundColor: option.swatch }}
                  className={cn(
                    'grid size-6 place-items-center rounded-full transition-transform',
                    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
                    active ? 'ring-2 ring-foreground/40 ring-offset-2 ring-offset-background' : '',
                    'hover:scale-110',
                  )}
                >
                  {active && <Check className="size-3.5 text-white" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>

        <Segment<Density>
          label="密度"
          options={DENSITY_OPTIONS}
          value={density}
          onChange={setDensity}
        />
      </PopoverContent>
    </Popover>
  )
}

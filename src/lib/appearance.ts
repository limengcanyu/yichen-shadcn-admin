/**
 * 外观（主题色 + 密度）的定义与落地函数。
 *
 * ⚠️ index.html 的防闪烁内联脚本硬编码了这里的 key、默认值和 data 属性名，
 * 改动本文件时必须同步 index.html，否则刷新会先闪默认色。
 * `src/lib/appearance.test.ts` 里有断言，改漏了会红。
 */
export type AccentName = 'indigo' | 'teal' | 'violet' | 'amber' | 'rose' | 'wine'
export type Density = 'comfortable' | 'compact'

export const DEFAULT_ACCENT: AccentName = 'indigo'
export const DEFAULT_DENSITY: Density = 'comfortable'

/**
 * 品牌色给 6 档，刻意不含绿色：绿色在本系统里表示「成功」，
 * 让品牌色占用它会让状态语义混乱。
 * 数值需与 src/index.css 的 [data-accent] 段一致（有测试断言，漏一边会红）。
 */
export const ACCENT_OPTIONS: { value: AccentName; label: string; swatch: string }[] = [
  { value: 'indigo', label: '靛蓝', swatch: 'oklch(0.58 0.18 262)' },
  { value: 'teal', label: '青', swatch: 'oklch(0.6 0.13 195)' },
  { value: 'violet', label: '紫', swatch: 'oklch(0.6 0.16 292)' },
  { value: 'amber', label: '琥珀', swatch: 'oklch(0.7 0.14 82)' },
  { value: 'rose', label: '玫红', swatch: 'oklch(0.6 0.16 350)' },
  // 酒红比玫红深一档、彩度更低，靠 --brand-l-shift 整体压暗，否则会看成砖红
  { value: 'wine', label: '酒红', swatch: 'oklch(0.475 0.14 8)' },
]

export const DENSITY_OPTIONS: { value: Density; label: string }[] = [
  { value: 'comfortable', label: '标准' },
  { value: 'compact', label: '紧凑' },
]

/**
 * 把主题色与密度写到 <html> 上。
 * 真正的配色全在 CSS 的 [data-accent] / [data-density] 里，这里只负责挂属性，
 * 所以切换是同步的，不需要重新挂载组件。
 */
export function applyAppearance(accent: AccentName, density: Density): void {
  const root = document.documentElement
  root.dataset.accent = accent
  root.dataset.density = density
}

/**
 * 把存储里读到的值收成合法枚举。
 * 老版本可能存着已下线的色板（例如曾经的 emerald），或者被人手工改坏，
 * 这里统一兜回默认值，避免属性挂上去却没有对应 CSS 规则、面板显示不出选中项。
 */
export function normalizeAccent(value: unknown): AccentName {
  return ACCENT_OPTIONS.some((option) => option.value === value)
    ? (value as AccentName)
    : DEFAULT_ACCENT
}

export function normalizeDensity(value: unknown): Density {
  return DENSITY_OPTIONS.some((option) => option.value === value)
    ? (value as Density)
    : DEFAULT_DENSITY
}

/**
 * 主题相关的纯函数与常量。
 *
 * 这里的 localStorage key 也被 index.html 的防闪烁内联脚本读取，
 * 改动时必须同步修改 index.html，否则刷新会闪白。
 */
export type ThemeMode = 'light' | 'dark' | 'system'

export const THEME_STORAGE_KEY = 'yichen-admin.theme'

/** 与 index.html 的内联防闪烁脚本保持一致；浏览器地址栏用它跟随画布色 */
export const THEME_BACKGROUND = { light: '#f8f9fb', dark: '#0a0a0a' } as const

/** 把三态主题解析成最终生效的两态，`system` 交给操作系统决定 */
export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * 把主题写到 <html> 上。
 * Tailwind 的 `dark:` 变体和 shadcn 的 CSS 变量都依赖这个 class，
 * 所以切换主题只需要改这里，不需要逐组件处理。
 */
export function applyTheme(mode: ThemeMode): void {
  const resolved = resolveTheme(mode)
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  // 让原生控件（滚动条、输入框）跟随主题
  root.style.colorScheme = resolved

  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColor) themeColor.content = THEME_BACKGROUND[resolved]
}

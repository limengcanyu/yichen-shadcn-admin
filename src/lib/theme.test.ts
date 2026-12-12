import { afterEach, describe, expect, it, vi } from 'vitest'

import { applyTheme, resolveTheme } from '@/lib/theme'

afterEach(() => {
  applyTheme('light')
  vi.restoreAllMocks()
})

describe('theme', () => {
  it('applyTheme 把解析结果写到 html 上', () => {
    applyTheme('dark')
    expect(document.documentElement).toHaveClass('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')

    applyTheme('light')
    expect(document.documentElement).not.toHaveClass('dark')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('system 模式跟随 matchMedia 的偏好', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: true,
          media: query,
          onchange: null,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          addListener: () => undefined,
          removeListener: () => undefined,
          dispatchEvent: () => false,
        }) as MediaQueryList,
    )

    expect(resolveTheme('system')).toBe('dark')
  })
})

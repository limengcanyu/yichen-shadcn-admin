import { describe, expect, it } from 'vitest'

import { DEFAULT_NAV_LAYOUT, NAV_LAYOUT_OPTIONS, normalizeNavLayout } from '@/lib/nav-layout'

describe('nav-layout', () => {
  it('默认形态是侧边', () => {
    expect(DEFAULT_NAV_LAYOUT).toBe('sidebar')
    expect(NAV_LAYOUT_OPTIONS.map((option) => option.value)).toContain(DEFAULT_NAV_LAYOUT)
  })

  it('非法值兜回默认形态', () => {
    expect(normalizeNavLayout('left')).toBe(DEFAULT_NAV_LAYOUT)
    expect(normalizeNavLayout(undefined)).toBe(DEFAULT_NAV_LAYOUT)
    expect(normalizeNavLayout(null)).toBe(DEFAULT_NAV_LAYOUT)
    expect(normalizeNavLayout('top')).toBe('top')
  })
})

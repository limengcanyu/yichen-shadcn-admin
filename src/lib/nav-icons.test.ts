import { describe, expect, it } from 'vitest'

import { FALLBACK_NAV_ICON, isNavIconName, NAV_ICONS, resolveNavIcon } from '@/lib/nav-icons'

describe('nav-icons', () => {
  it('白名单里的名字能解析到组件', () => {
    for (const name of Object.keys(NAV_ICONS)) {
      expect(resolveNavIcon(name)).toBe(NAV_ICONS[name as keyof typeof NAV_ICONS])
    }
  })

  it('未知名字、空值退回兜底图标，而不是抛错', () => {
    expect(resolveNavIcon('not-exist')).toBe(FALLBACK_NAV_ICON)
    expect(resolveNavIcon(null)).toBe(FALLBACK_NAV_ICON)
    expect(resolveNavIcon(undefined)).toBe(FALLBACK_NAV_ICON)
  })

  it('isNavIconName 能拦住原型链上的键', () => {
    expect(isNavIconName('dashboard')).toBe(true)
    expect(isNavIconName('toString')).toBe(false)
    expect(isNavIconName(1)).toBe(false)
  })
})

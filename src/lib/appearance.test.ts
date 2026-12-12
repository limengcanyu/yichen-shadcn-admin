import { afterEach, describe, expect, it } from 'vitest'

import indexHtml from '../../index.html?raw'
import {
  ACCENT_OPTIONS,
  DEFAULT_ACCENT,
  DEFAULT_DENSITY,
  applyAppearance,
  normalizeAccent,
  normalizeDensity,
} from '@/lib/appearance'
import { THEME_STORAGE_KEY } from '@/lib/theme'

afterEach(() => {
  applyAppearance(DEFAULT_ACCENT, DEFAULT_DENSITY)
})

describe('appearance', () => {
  it('applyAppearance 把主题色与密度写到 html 上', () => {
    applyAppearance('teal', 'compact')

    expect(document.documentElement.dataset.accent).toBe('teal')
    expect(document.documentElement.dataset.density).toBe('compact')

    applyAppearance(DEFAULT_ACCENT, DEFAULT_DENSITY)
    expect(document.documentElement.dataset.accent).toBe('indigo')
    expect(document.documentElement.dataset.density).toBe('comfortable')
  })

  it('色板默认值在候选列表里', () => {
    expect(ACCENT_OPTIONS.map((item) => item.value)).toContain(DEFAULT_ACCENT)
  })

  it('存储里的非法值会收回默认值', () => {
    // 曾经的 emerald 已下线，读到就要兜回靛蓝
    expect(normalizeAccent('emerald')).toBe(DEFAULT_ACCENT)
    expect(normalizeAccent(undefined)).toBe(DEFAULT_ACCENT)
    expect(normalizeAccent('teal')).toBe('teal')

    expect(normalizeDensity('loose')).toBe(DEFAULT_DENSITY)
    expect(normalizeDensity('compact')).toBe('compact')
  })

  /**
   * 防闪烁脚本是纯字符串，TypeScript 管不到它。
   * 这里用 `?raw` 读进源码直接比对关键片段，改漏了会立刻红。
   */
  it('index.html 的防闪烁脚本与 TS 常量保持一致', () => {
    expect(indexHtml).toContain(`localStorage.getItem('${THEME_STORAGE_KEY}')`)
    expect(indexHtml).toContain(`state.accent || '${DEFAULT_ACCENT}'`)
    expect(indexHtml).toContain(`state.density || '${DEFAULT_DENSITY}'`)
    expect(indexHtml).toContain('dataset.accent')
    expect(indexHtml).toContain('dataset.density')
  })
})

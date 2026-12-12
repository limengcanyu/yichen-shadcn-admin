import { afterEach, describe, expect, it } from 'vitest'

import indexHtml from '../../index.html?raw'
import indexCss from '../index.css?raw'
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
    expect(document.documentElement.dataset.accent).toBe('teal')
    expect(document.documentElement.dataset.density).toBe('comfortable')
  })

  it('色板默认值在候选列表里', () => {
    expect(ACCENT_OPTIONS.map((item) => item.value)).toContain(DEFAULT_ACCENT)
  })

  it('存储里的非法值会收回默认值', () => {
    // 曾经的 emerald 已下线，读到就要兜回默认色（青）
    expect(normalizeAccent('emerald')).toBe(DEFAULT_ACCENT)
    expect(normalizeAccent(undefined)).toBe(DEFAULT_ACCENT)
    expect(normalizeAccent('wine')).toBe('wine')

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

  /**
   * 色板定义分散在 TS（面板用）和 CSS（配色用）两处，
   * 只改一边就会出现「面板有色点但点了没反应」或「CSS 有颜色但选不到」。
   */
  it('每个色板在 index.css 里都有对应的 data-accent 规则', () => {
    for (const option of ACCENT_OPTIONS) {
      expect(indexCss).toContain(`[data-accent='${option.value}']`)
    }

    const rules = indexCss.match(/\[data-accent='[^']+'\]/g) ?? []
    expect(new Set(rules).size).toBe(ACCENT_OPTIONS.length)
  })
})

import { describe, expect, it } from 'vitest'

import { formatDateTime } from '@/lib/format'

describe('formatDateTime', () => {
  it('把 ISO 时间格式化成 24 小时制，并用短横线日期', () => {
    const result = formatDateTime('2026-12-12T01:30:00.000Z')
    expect(result).toMatch(/^2026-12-12 \d{2}:\d{2}$/)
  })

  it('空值与非法值都回落到兜底文案', () => {
    expect(formatDateTime(null)).toBe('从未登录')
    expect(formatDateTime(undefined)).toBe('从未登录')
    expect(formatDateTime('not-a-date')).toBe('从未登录')
  })
})

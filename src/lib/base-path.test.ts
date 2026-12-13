import { describe, expect, it } from 'vitest'

import { toBasename } from '@/lib/base-path'

describe('toBasename', () => {
  it('根路径部署不设 basename', () => {
    expect(toBasename('/')).toBeUndefined()
    expect(toBasename('')).toBeUndefined()
    // 只有斜杠的异常输入不应把 basename 变成空串
    expect(toBasename('//')).toBeUndefined()
  })

  it('子路径部署去掉尾部斜杠', () => {
    expect(toBasename('/yichen-shadcn-admin/')).toBe('/yichen-shadcn-admin')
    expect(toBasename('/admin/')).toBe('/admin')
  })

  it('没有尾部斜杠时原样返回', () => {
    expect(toBasename('/yichen-shadcn-admin')).toBe('/yichen-shadcn-admin')
  })
})

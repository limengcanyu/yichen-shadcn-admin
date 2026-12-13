import { afterEach, describe, expect, it } from 'vitest'

import {
  clearScrollPositions,
  forgetScrollPosition,
  recallScrollPosition,
  rememberScrollPosition,
} from '@/lib/scroll-positions'

afterEach(clearScrollPositions)

describe('scroll positions', () => {
  it('记住并取回某个路径的滚动位置', () => {
    rememberScrollPosition('/system/users', 320)
    expect(recallScrollPosition('/system/users')).toBe(320)
  })

  it('位置为 0 时直接清掉记录，不占内存', () => {
    rememberScrollPosition('/system/users', 320)
    rememberScrollPosition('/system/users', 0)
    expect(recallScrollPosition('/system/users')).toBeUndefined()
  })

  it('关闭页签后忘掉对应位置', () => {
    rememberScrollPosition('/system/users', 120)
    forgetScrollPosition('/system/users')
    expect(recallScrollPosition('/system/users')).toBeUndefined()
  })
})

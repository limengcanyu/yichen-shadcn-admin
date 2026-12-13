import { fireEvent, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useScrollRestore } from '@/hooks/use-scroll-restore'
import {
  clearScrollPositions,
  recallScrollPosition,
  rememberScrollPosition,
} from '@/lib/scroll-positions'

let scrollY = 0

beforeEach(() => {
  scrollY = 0
  clearScrollPositions()
  // jsdom 的 scrollY 是只读 0，用 getter 模拟真实滚动
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrollY })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
  clearScrollPositions()
})

describe('useScrollRestore', () => {
  it('进入有记录的页面时恢复滚动位置', () => {
    rememberScrollPosition('/system/users', 240)
    renderHook(() => useScrollRestore('/system/users', 0))

    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 240)
  })

  it('没有记录时回顶部；切走时把当前位置留给自己', () => {
    const { rerender } = renderHook(({ path }) => useScrollRestore(path, 0), {
      initialProps: { path: '/system/users' },
    })
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0)

    scrollY = 500
    // 真实页面滚动会派发 scroll，hook 靠它实时记录
    fireEvent.scroll(window)
    rerender({ path: '/system/roles' })

    expect(recallScrollPosition('/system/users')).toBe(500)
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0)
  })

  it('刷新页签时作废记录并回顶部', () => {
    rememberScrollPosition('/system/users', 300)
    const { rerender } = renderHook(({ version }) => useScrollRestore('/system/users', version), {
      initialProps: { version: 0 },
    })
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 300)

    scrollY = 200
    rerender({ version: 1 })

    expect(recallScrollPosition('/system/users')).toBeUndefined()
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0)
  })
})

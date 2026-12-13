import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { safeStorage } from '@/lib/storage'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('safeStorage', () => {
  it('存储正常时读写删都走 localStorage', () => {
    safeStorage.setItem('yc:key', 'value')

    expect(window.localStorage.getItem('yc:key')).toBe('value')
    expect(safeStorage.getItem('yc:key')).toBe('value')

    safeStorage.removeItem('yc:key')
    expect(window.localStorage.getItem('yc:key')).toBeNull()
  })

  it('写入抛异常（配额满）时退回内存，本次会话仍读得到', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError')
    })

    expect(() => safeStorage.setItem('yc:quota', 'kept')).not.toThrow()
    expect(safeStorage.getItem('yc:quota')).toBe('kept')
    // 没写进真实存储，刷新后会丢——这是预期降级
    expect(window.localStorage.getItem('yc:quota')).toBeNull()
  })

  it('读取抛异常时返回 null，而不是让页面崩掉', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('SecurityError')
    })

    expect(() => safeStorage.getItem('yc:broken')).not.toThrow()
    expect(safeStorage.getItem('yc:broken')).toBeNull()
  })

  it('没有存过的 key 返回 null', () => {
    expect(safeStorage.getItem('yc:missing')).toBeNull()
  })
})

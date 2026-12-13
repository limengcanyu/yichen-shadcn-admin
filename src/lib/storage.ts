import type { StateStorage } from 'zustand/middleware'

/**
 * 带降级的 localStorage。
 *
 * 为什么需要：Safari 隐私模式、存储配额满、浏览器禁用 Cookie 时，
 * `localStorage.setItem` 会直接抛异常；不包一层的话整个应用白屏，
 * 而且这类问题在开发机上永远复现不了。
 *
 * 降级策略：读不到/写不进去就退回内存，本次会话内依然可用，
 * 只是刷新后偏好丢失——比白屏好得多。
 */
const memoryStorage = new Map<string, string>()

function canUseWebStorage(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage)
  } catch {
    return false
  }
}

export const safeStorage: StateStorage = {
  getItem: (name) => {
    if (canUseWebStorage()) {
      try {
        const value = window.localStorage.getItem(name)
        // 写入曾经失败（配额满）时值只在内存里，这里必须回落，否则写成功过、读却是 null
        if (value !== null) return value
      } catch {
        // 读也可能抛（部分浏览器的隐私设置），落到内存兜底
      }
    }
    return memoryStorage.get(name) ?? null
  },
  setItem: (name, value) => {
    if (canUseWebStorage()) {
      try {
        window.localStorage.setItem(name, value)
        // 写成功就不需要内存副本，避免降级期间的旧值在下次读时干扰
        memoryStorage.delete(name)
        return
      } catch {
        // 配额满或隐私模式：继续写内存，页面不报错
      }
    }
    memoryStorage.set(name, value)
  },
  removeItem: (name) => {
    if (canUseWebStorage()) {
      try {
        window.localStorage.removeItem(name)
      } catch {
        // 同上，忽略即可
      }
    }
    memoryStorage.delete(name)
  },
}

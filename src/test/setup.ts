import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

// 并行跑全量时 CPU 竞争 + 懒加载路由会让 1s 默认超时偶发失败；统一放宽到 5s
configure({ asyncUtilTimeout: 5000 })

/**
 * jsdom 没有实现 matchMedia，主题与断点相关的代码都依赖它。
 * 默认「跟随系统 = 亮色」，需要暗色的用例自己在测试里覆盖。
 */
if (!window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })
}

/**
 * jsdom 缺失的浏览器 API。
 *
 * Radix 的下拉/选择框依赖指针捕获与尺寸观察，jsdom 一个都没有实现：
 * 不补的话 `Select` 一点就抛 `hasPointerCapture is not a function`，
 * 而这类错误看起来像业务 bug，排查成本很高。
 */
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => undefined
  Element.prototype.releasePointerCapture = () => undefined
}

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => undefined
}

// jsdom 的 window.scrollTo 是「未实现」占位，调用会打错误日志；滚动恢复的测试只需要它存在
Object.defineProperty(window, 'scrollTo', { value: () => undefined, writable: true })

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

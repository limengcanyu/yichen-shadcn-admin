import '@testing-library/jest-dom/vitest'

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

/**
 * Mock 层的开关。
 *
 * 存在的理由：加载态、错误态如果只靠「拔网线」才能复现，就没人会去验证。
 * 页面上的「模拟失败」按钮（仅开发环境）改的就是这里。
 * 接真实后端时整个 `api/mock` 目录可以一起删掉。
 */
export const mockToggles = {
  /**
   * 置 true 后每次列表请求都失败，直到手动关掉。
   * 不做「只失败一次」：请求层默认带一次重试，一次性的失败会被重试吞掉，
   * 页面上根本看不到错误态。模拟要像真的服务端异常一样持续。
   */
  failList: false,
  /** 模拟网络往返，保证 loading 态可见；测试里设 0 */
  latencyMs: 320,
}

/** 本次请求是否应该失败 */
export function shouldFailList(): boolean {
  return mockToggles.failList
}

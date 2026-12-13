/**
 * 页签滚动位置：按 pathname 记在内存里，不写 storage。
 *
 * 不持久化是刻意的：刷新浏览器后页面内容可能已经变化，
 * 记住上次的像素位置反而会落到一个奇怪的地方。
 */
const positions = new Map<string, number>()

export function rememberScrollPosition(path: string, y: number) {
  if (y > 0) positions.set(path, y)
  else positions.delete(path)
}

export function recallScrollPosition(path: string): number | undefined {
  return positions.get(path)
}

export function forgetScrollPosition(path: string) {
  positions.delete(path)
}

/** 只给测试用：清掉模块级缓存，避免用例之间互相影响 */
export function clearScrollPositions() {
  positions.clear()
}

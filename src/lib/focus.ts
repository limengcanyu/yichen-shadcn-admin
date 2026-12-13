import type { RefObject } from 'react'

/**
 * 受控弹层关闭时把焦点还给「打开它的元素」。
 *
 * Radix 只在有 Trigger 时自动还原；命令面板、设置抽屉、移动端导航都是
 * 受控打开、没有 Trigger，默认会落到 body，键盘用户等于丢失位置。
 * 目标已被卸载（例如退出登录跳走）时不动，交回 Radix 默认行为。
 */
export function restoreFocusOnClose(
  event: Event,
  target: RefObject<HTMLElement | null> | undefined,
) {
  const element = target?.current
  if (!element?.isConnected) return

  event.preventDefault()
  element.focus()
}

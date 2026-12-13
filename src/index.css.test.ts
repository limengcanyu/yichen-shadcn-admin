import { describe, expect, it } from 'vitest'

// 直接读源码：这两条是「全局生效但组件测不到」的规则，只能对文件断言
import css from '@/index.css?raw'

describe('全局可访问性样式', () => {
  it('焦点环跟随品牌色，不再用对比度不足的中性灰', () => {
    expect(css).toContain('--ring: var(--accent-brand)')
    expect(css).toContain('--sidebar-ring: var(--accent-brand)')
  })

  it('系统开启减少动效时把动画压到一帧，但不设为 none', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toContain('animation-duration: 0.01ms !important')
    // animation: none 会让 Radix 的 Presence 等不到 animationend
    expect(css).not.toContain('animation: none !important')
  })

  it('没有 ring 工具类的原生链接也有兜底焦点轮廓', () => {
    expect(css).toContain(":where(a, summary, [tabindex]:not([tabindex='-1'])):focus-visible")
  })
})

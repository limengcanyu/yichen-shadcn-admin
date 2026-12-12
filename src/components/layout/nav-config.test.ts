import { describe, expect, it } from 'vitest'

import { navGroups } from '@/components/layout/nav-config'

describe('nav-config', () => {
  const items = navGroups.flatMap((group) => group.items)

  it('路径不重复，避免两个菜单指向同一页面', () => {
    const paths = items.map((item) => item.path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('所有路径都是绝对路径，且根路径只出现一次', () => {
    for (const item of items) {
      expect(item.path.startsWith('/')).toBe(true)
    }
    expect(items.filter((item) => item.path === '/')).toHaveLength(1)
  })
})

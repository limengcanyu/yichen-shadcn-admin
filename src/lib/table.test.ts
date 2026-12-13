import { describe, expect, it } from 'vitest'

import { ariaSort, clampPage, formatRange, nextSort, pageCount } from '@/lib/table'

describe('table 纯函数', () => {
  it('页数至少为 1，total 为 0 时也不会出现 0 页', () => {
    expect(pageCount(0, 20)).toBe(1)
    expect(pageCount(57, 20)).toBe(3)
    expect(pageCount(60, 20)).toBe(3)
    expect(pageCount(61, 20)).toBe(4)
  })

  it('页码越界时夹回有效范围', () => {
    expect(clampPage(9, 57, 20)).toBe(3)
    expect(clampPage(0, 57, 20)).toBe(1)
    expect(clampPage(-3, 57, 20)).toBe(1)
    expect(clampPage(Number.NaN, 57, 20)).toBe(1)
  })

  it('分页文案按 1 起算，并给出当前区间', () => {
    expect(formatRange(1, 20, 57)).toBe('第 1-20 条，共 57 条')
    expect(formatRange(3, 20, 57)).toBe('第 41-57 条，共 57 条')
    expect(formatRange(1, 20, 0)).toBe('共 0 条')
  })

  it('排序按 升序 → 降序 → 取消 循环，换列则重新从升序开始', () => {
    expect(nextSort(null, 'name')).toEqual({ id: 'name', direction: 'asc' })
    expect(nextSort({ id: 'name', direction: 'asc' }, 'name')).toEqual({
      id: 'name',
      direction: 'desc',
    })
    expect(nextSort({ id: 'name', direction: 'desc' }, 'name')).toBeNull()
    expect(nextSort({ id: 'name', direction: 'desc' }, 'role')).toEqual({
      id: 'role',
      direction: 'asc',
    })
  })

  it('aria-sort 与排序状态同源', () => {
    expect(ariaSort(null, 'name')).toBe('none')
    expect(ariaSort({ id: 'name', direction: 'asc' }, 'name')).toBe('ascending')
    expect(ariaSort({ id: 'name', direction: 'desc' }, 'name')).toBe('descending')
    expect(ariaSort({ id: 'role', direction: 'asc' }, 'name')).toBe('none')
  })
})

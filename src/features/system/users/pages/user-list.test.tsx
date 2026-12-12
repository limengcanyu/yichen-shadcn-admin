import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { UserListPage } from '@/features/system/users/pages/user-list'

afterEach(cleanup)

/** 表格里的每一行都以姓名开头，用它判断过滤结果 */
function visibleNames() {
  const table = screen.getByRole('table')
  return within(table)
    .getAllByRole('row')
    .slice(1) // 跳过表头
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent ?? '')
}

describe('用户列表样板', () => {
  it('默认展示全部示例用户', () => {
    render(<UserListPage />)

    expect(visibleNames()).toHaveLength(6)
  })

  it('按关键词过滤姓名与邮箱', () => {
    render(<UserListPage />)

    fireEvent.change(screen.getByLabelText('搜索用户'), { target: { value: '张' } })

    const names = visibleNames()
    expect(names).toHaveLength(1)
    expect(names[0]).toContain('张三丰')
  })

  it('按状态过滤，并可与关键词叠加', () => {
    render(<UserListPage />)

    fireEvent.click(screen.getByRole('radio', { name: '停用' }))
    expect(visibleNames()).toHaveLength(1)
    expect(visibleNames()[0]).toContain('王砚')

    // 关键词与状态同时生效，命中不到就落到空状态
    fireEvent.change(screen.getByLabelText('搜索用户'), { target: { value: '林' } })
    expect(screen.getByText('没有符合条件的用户')).toBeInTheDocument()
  })
})

import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import type { MenuRecord } from '@/api/menus'
import { PermissionTree } from '@/components/common/permission-tree'

function menu(patch: Partial<MenuRecord> & Pick<MenuRecord, 'id' | 'title'>): MenuRecord {
  return {
    parentId: null,
    path: '',
    type: 'menu',
    icon: null,
    order: 1,
    permission: null,
    ...patch,
  }
}

const ITEMS: MenuRecord[] = [
  menu({ id: 'g1', title: '总览', type: 'dir' }),
  menu({ id: 'm1', title: '工作台', path: '/', parentId: 'g1' }),
  menu({ id: 'm2', title: '样式指南', path: '/styleguide', parentId: 'g1', order: 2 }),
  menu({ id: 'g2', title: '系统管理', type: 'dir', order: 2 }),
  menu({ id: 'm3', title: '用户管理', path: '/system/users', parentId: 'g2' }),
]

/** 受控组件要外部持有 value，这里用一个最小壳子代替真实表单 */
function Harness({ disabled = false, initial = [] as string[] }) {
  const [value, setValue] = useState<string[]>(initial)
  return (
    <div>
      <PermissionTree items={ITEMS} value={value} onChange={setValue} disabled={disabled} />
      <output data-testid="value">{value.join(',')}</output>
    </div>
  )
}

afterEach(cleanup)

describe('PermissionTree', () => {
  it('勾选目录等于勾选它的全部叶子', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(screen.getByRole('treeitem', { name: /总览/ }))

    expect(screen.getByTestId('value')).toHaveTextContent('m1,m2')
  })

  it('叶子只勾一部分时父级是半选', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(screen.getByRole('treeitem', { name: /工作台/ }))

    expect(screen.getByRole('treeitem', { name: /总览/ })).toHaveAttribute('aria-checked', 'mixed')
  })

  it('全部勾选后父级变成 checked，再点一次清空', async () => {
    const user = userEvent.setup()
    render(<Harness initial={['m1', 'm2']} />)

    const parent = screen.getByRole('treeitem', { name: /总览/ })
    expect(parent).toHaveAttribute('aria-checked', 'true')

    await user.click(parent)
    expect(screen.getByTestId('value')).toHaveTextContent('')
    expect(parent).toHaveAttribute('aria-checked', 'false')
  })

  it('只提交叶子：目录 id 不会出现在 value 里', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(screen.getByRole('treeitem', { name: /系统管理/ }))

    expect(screen.getByTestId('value')).toHaveTextContent('m3')
    expect(screen.getByTestId('value')).not.toHaveTextContent('g2')
  })

  it('禁用时点击不改变取值', async () => {
    const user = userEvent.setup()
    render(<Harness disabled />)

    await user.click(screen.getByRole('treeitem', { name: /总览/ }))

    expect(screen.getByTestId('value')).toHaveTextContent('')
  })

  it('键盘空格可以勾选当前行', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    screen.getByRole('treeitem', { name: /工作台/ }).focus()
    await user.keyboard(' ')

    expect(screen.getByTestId('value')).toHaveTextContent('m1')
  })
})

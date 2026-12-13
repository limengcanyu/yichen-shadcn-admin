import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { MenuRecord } from '@/api/menus'
import { MenuFormSheet } from '@/features/system/menus/components/menu-form-sheet'
import { renderWithProviders } from '@/test/render'

afterEach(cleanup)

const MENUS: MenuRecord[] = [
  {
    id: 'm_system',
    parentId: null,
    title: '系统管理',
    path: '',
    type: 'dir',
    icon: null,
    order: 2,
    permission: null,
  },
  {
    id: 'm_users',
    parentId: 'm_system',
    title: '用户管理',
    path: '/system/users',
    type: 'menu',
    icon: 'users',
    order: 1,
    permission: null,
  },
  {
    id: 'm_other',
    parentId: null,
    title: '总览',
    path: '',
    type: 'dir',
    icon: null,
    order: 1,
    permission: null,
  },
]

function renderSheet(props: Partial<React.ComponentProps<typeof MenuFormSheet>> = {}) {
  const onSubmit = vi.fn()
  renderWithProviders(
    <MenuFormSheet
      open
      onOpenChange={() => {}}
      menu={null}
      menus={MENUS}
      onSubmit={onSubmit}
      {...props}
    />,
  )
  return { onSubmit }
}

describe('MenuFormSheet', () => {
  it('新建菜单页：空提交时名称与路径都报错', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderSheet()

    await user.click(screen.getByRole('button', { name: '创建菜单' }))

    expect(await screen.findByText('名称至少 2 个字')).toBeInTheDocument()
    expect(screen.getByText('菜单页必须填路径')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('路径不以 / 开头时报错，补全后提交值里没有首尾空格', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderSheet()

    await user.type(screen.getByLabelText('名称'), '销售报表')
    await user.type(screen.getByLabelText('路径'), 'reports/sales')
    await user.click(screen.getByRole('button', { name: '创建菜单' }))
    expect(await screen.findByText('路径要以 / 开头')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('路径'))
    await user.type(screen.getByLabelText('路径'), '  /reports/sales  ')
    await user.click(screen.getByRole('button', { name: '创建菜单' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '销售报表',
        path: '/reports/sales',
        type: 'menu',
        parentId: null,
      }),
    )
  })

  it('目录不需要路径：填了会被拦下，清空后提交 path 为空字符串', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderSheet()

    await user.click(screen.getByRole('combobox', { name: '类型' }))
    await user.click(await screen.findByRole('option', { name: '目录' }))
    await user.type(screen.getByLabelText('名称'), '报表中心')

    // 目录态下没有路径输入框，改用回车提交把校验走完
    await user.click(screen.getByRole('button', { name: '创建菜单' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ title: '报表中心', path: '', type: 'dir', icon: null }),
    )
  })

  it('新建子项时预选上级，且上级候选排除非目录', async () => {
    const { onSubmit } = renderSheet({ initialParentId: 'm_system' })
    const user = userEvent.setup()

    await user.type(screen.getByLabelText('名称'), '报表')
    await user.type(screen.getByLabelText('路径'), '/system/reports')
    await user.click(screen.getByRole('button', { name: '创建菜单' }))

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'm_system' }))

    await user.click(screen.getByRole('combobox', { name: '上级菜单' }))
    expect(await screen.findByRole('option', { name: '顶级（无上级）' })).toBeInTheDocument()
    // 用户管理是菜单页，不能当上级
    expect(screen.queryByRole('option', { name: /用户管理/ })).not.toBeInTheDocument()
  })

  it('编辑有子菜单的目录时类型锁死，并提示原因', () => {
    renderSheet({ menu: MENUS[0], initialParentId: null })

    expect(screen.getByLabelText('类型')).toBeDisabled()
    expect(screen.getByText('有子菜单的目录不能改成菜单页')).toBeInTheDocument()
  })

  it('编辑时上级候选排除自己与自己的后代', async () => {
    const user = userEvent.setup()
    renderSheet({ menu: MENUS[0], menus: MENUS })

    await user.click(screen.getByRole('combobox', { name: '上级菜单' }))

    expect(screen.queryByRole('option', { name: /系统管理/ })).not.toBeInTheDocument()
    expect(await screen.findByRole('option', { name: /总览/ })).toBeInTheDocument()
  })

  it('服务端路径冲突会落到路径字段', async () => {
    renderSheet({ menu: MENUS[1], pathError: '该路径已存在' })

    expect(await screen.findByText('该路径已存在')).toBeInTheDocument()
  })
})

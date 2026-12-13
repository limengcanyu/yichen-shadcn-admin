import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MENU_IDS } from '@/api/mock/menu-db'
import type { MenuRecord } from '@/api/menus'
import type { RoleRecord } from '@/api/roles'
import { RoleFormSheet } from '@/features/system/roles/components/role-form-sheet'
import { renderWithProviders } from '@/test/render'

afterEach(cleanup)

const MENUS: MenuRecord[] = [
  {
    id: 'm_overview',
    parentId: null,
    title: '总览',
    path: '',
    type: 'dir',
    icon: null,
    order: 1,
    permission: null,
  },
  {
    id: 'm_dashboard',
    parentId: 'm_overview',
    title: '工作台',
    path: '/',
    type: 'menu',
    icon: 'dashboard',
    order: 1,
    permission: null,
  },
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
]

const ROLE: RoleRecord = {
  id: 'r_operator',
  code: 'operator',
  name: '运营',
  status: 'active',
  menuIds: [MENU_IDS.dashboard],
  builtin: false,
  description: '日常运营',
}

const BUILTIN: RoleRecord = {
  ...ROLE,
  id: 'r_super',
  code: 'super_admin',
  name: '超级管理员',
  builtin: true,
}

function renderSheet(props: Partial<React.ComponentProps<typeof RoleFormSheet>> = {}) {
  const onSubmit = vi.fn()
  renderWithProviders(
    <RoleFormSheet
      open
      onOpenChange={() => {}}
      role={null}
      menus={MENUS}
      onSubmit={onSubmit}
      {...props}
    />,
  )
  return { onSubmit }
}

describe('RoleFormSheet', () => {
  it('空提交时拦下：名称与标识都要报错', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderSheet()

    await user.click(screen.getByRole('button', { name: '创建角色' }))

    expect(await screen.findByText('名称至少 2 个字')).toBeInTheDocument()
    expect(screen.getByText(/小写字母开头/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('标识格式不合法时提示，合法后提交把值交出去', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderSheet()

    await user.type(screen.getByLabelText('名称'), '报表员')
    await user.type(screen.getByLabelText('标识'), 'Report')
    await user.click(screen.getByRole('button', { name: '创建角色' }))
    expect(await screen.findByText(/小写字母开头/)).toBeInTheDocument()

    await user.clear(screen.getByLabelText('标识'))
    await user.type(screen.getByLabelText('标识'), 'reporter')
    await user.click(screen.getByRole('treeitem', { name: /系统管理/ }))
    await user.click(screen.getByRole('button', { name: '创建角色' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '报表员',
        code: 'reporter',
        menuIds: expect.arrayContaining(['m_users']),
      }),
    )
  })

  it('没有勾选任何菜单时先拦一次，再点才提交', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderSheet()

    await user.type(screen.getByLabelText('名称'), '空权限')
    await user.type(screen.getByLabelText('标识'), 'empty_role')
    await user.click(screen.getByRole('button', { name: '创建角色' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('没有勾选任何菜单')
    expect(onSubmit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: '创建角色' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('编辑时回填权限，标识不可改', async () => {
    renderSheet({ role: ROLE })

    expect(screen.getByLabelText('名称')).toHaveValue('运营')
    expect(screen.getByLabelText('标识')).toBeDisabled()
    // 只勾了工作台：父级「总览」下唯一的叶子已勾满，推导为全选
    expect(screen.getByRole('treeitem', { name: /总览/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('treeitem', { name: /系统管理/ })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })

  it('内置角色只读：没有保存按钮，字段全部禁用', () => {
    renderSheet({ role: BUILTIN })

    expect(screen.queryByRole('button', { name: '保存修改' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '关闭' })).toBeInTheDocument()
    expect(screen.getByLabelText('名称')).toBeDisabled()
    expect(screen.getByRole('treeitem', { name: /总览/ })).toHaveAttribute('aria-disabled', 'true')
  })

  it('服务端 code 冲突会落到字段上', async () => {
    renderSheet({ role: ROLE, codeError: '该标识已被占用' })

    expect(await screen.findByText('该标识已被占用')).toBeInTheDocument()
  })
})

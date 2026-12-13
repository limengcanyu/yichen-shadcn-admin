import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { resetMenuDb } from '@/api/mock/menu-db'
import { resetRoleDb } from '@/api/mock/role-db'
import { resetUserDb } from '@/api/mock/user-db'
import { mockToggles } from '@/api/mock/toggles'
import { RoleListPage } from '@/features/system/roles/pages/role-list'
import { renderWithProviders } from '@/test/render'

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failList = false
  mockToggles.failWrite = false
  // 增删改都落在内存库，用例之间必须复位
  resetMenuDb()
  resetRoleDb()
  resetUserDb()
})

afterEach(cleanup)

async function expectRange(text: string) {
  await waitFor(() => expect(screen.getByText(text)).toBeInTheDocument())
}

describe('角色管理', () => {
  it('加载后列出四个种子角色，内置角色带标记且菜单数为「全部」', async () => {
    renderWithProviders(<RoleListPage />)

    await expectRange('第 1-4 条，共 4 条')
    expect(screen.getByText('超级管理员')).toBeInTheDocument()
    expect(screen.getByText('内置')).toBeInTheDocument()
    expect(screen.getByText('全部')).toBeInTheDocument()
    // 运营与审计都是 3 项
    expect(screen.getAllByText('3 项')).toHaveLength(2)
    // 内置角色不能删
    expect(screen.queryByRole('button', { name: '删除 超级管理员' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '删除 只读' })).toBeInTheDocument()
  })

  it('按标识搜索只留匹配的那一行，重置后回全量', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RoleListPage />)
    await expectRange('第 1-4 条，共 4 条')

    await user.type(screen.getByLabelText('搜索角色'), 'auditor')
    await user.click(screen.getByRole('button', { name: '查询' }))
    await expectRange('第 1-1 条，共 1 条')

    await user.click(screen.getByRole('button', { name: '重置' }))
    await expectRange('第 1-4 条，共 4 条')
  })

  it('新建角色：勾选菜单后提交，列表多出一条', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RoleListPage />)
    await expectRange('第 1-4 条，共 4 条')

    await user.click(screen.getByRole('button', { name: '新建角色' }))
    const sheet = await screen.findByRole('dialog')
    await user.type(within(sheet).getByLabelText('名称'), '报表员')
    await user.type(within(sheet).getByLabelText('标识'), 'reporter')
    await user.type(within(sheet).getByLabelText('说明'), '只能看报表')

    // 勾「系统管理」目录 = 勾上它下面全部菜单
    await user.click(within(sheet).getByRole('treeitem', { name: /系统管理/ }))
    await user.click(within(sheet).getByRole('button', { name: '创建角色' }))

    await expectRange('第 1-5 条，共 5 条')
    expect(screen.getByText('reporter')).toBeInTheDocument()
  })

  it('标识重复时错误落回抽屉字段，不新增行', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RoleListPage />)
    await expectRange('第 1-4 条，共 4 条')

    await user.click(screen.getByRole('button', { name: '新建角色' }))
    const sheet = await screen.findByRole('dialog')
    await user.type(within(sheet).getByLabelText('名称'), '重复标识')
    await user.type(within(sheet).getByLabelText('标识'), 'operator')
    await user.click(within(sheet).getByRole('treeitem', { name: /总览/ }))
    await user.click(within(sheet).getByRole('button', { name: '创建角色' }))

    expect(await within(sheet).findByText(/标识已被占用/)).toBeInTheDocument()
    await expectRange('第 1-4 条，共 4 条')
  })

  it('编辑自己的角色会提示侧边栏已同步', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RoleListPage />)
    await expectRange('第 1-4 条，共 4 条')

    await user.click(screen.getByRole('button', { name: '编辑 只读' }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByLabelText('标识')).toBeDisabled()

    // 菜单是抽屉打开后才拉的，等树出来再点
    const styleguide = await within(sheet).findByRole('treeitem', { name: /样式指南/ })
    await user.click(styleguide)
    await user.click(within(sheet).getByRole('button', { name: '保存修改' }))

    expect(await screen.findByText('角色「只读」已更新')).toBeInTheDocument()
  })

  it('被用户引用的角色删除按钮禁用，空角色可删', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RoleListPage />)
    await expectRange('第 1-4 条，共 4 条')

    await user.click(screen.getByRole('button', { name: '删除 运营' }))
    let dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/还有 \d+ 个用户属于该角色/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '删除' })).toBeDisabled()
    await user.click(within(dialog).getByRole('button', { name: '取消' }))

    // 新建一个没有用户引用的角色，再删掉它
    await user.click(screen.getByRole('button', { name: '新建角色' }))
    let sheet = await screen.findByRole('dialog')
    await user.type(within(sheet).getByLabelText('名称'), '临时角色')
    await user.type(within(sheet).getByLabelText('标识'), 'temp_role')
    await user.click(await within(sheet).findByRole('treeitem', { name: /总览/ }))
    await user.click(within(sheet).getByRole('button', { name: '创建角色' }))
    await expectRange('第 1-5 条，共 5 条')

    await user.click(screen.getByRole('button', { name: '删除 临时角色' }))
    dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: '删除' }))

    await expectRange('第 1-4 条，共 4 条')
    expect(screen.queryByText('临时角色')).not.toBeInTheDocument()
  })
})

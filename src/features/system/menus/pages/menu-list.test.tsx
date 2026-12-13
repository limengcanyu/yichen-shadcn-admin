import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { resetMenuDb } from '@/api/mock/menu-db'
import { resetRoleDb } from '@/api/mock/role-db'
import { mockToggles } from '@/api/mock/toggles'
import { MenuListPage } from '@/features/system/menus/pages/menu-list'
import { renderWithProviders } from '@/test/render'

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failList = false
  mockToggles.failWrite = false
  resetMenuDb()
  resetRoleDb()
})

afterEach(cleanup)

/** 表格行数（含表头）：7 条种子菜单默认全展开 */
async function expectRowCount(count: number) {
  await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(count + 1))
}

describe('菜单管理', () => {
  it('首屏按树展开七条种子菜单，目录行才有「下新建」', async () => {
    renderWithProviders(<MenuListPage />)

    await expectRowCount(7)
    expect(screen.getByText('工作台')).toBeInTheDocument()
    expect(screen.getByText('/system/menus')).toBeInTheDocument()
    // 目录能挂子项，菜单页不能
    expect(screen.getByRole('button', { name: '在 系统管理 下新建' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '在 用户管理 下新建' })).not.toBeInTheDocument()
  })

  it('新建菜单页后树里多一条', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MenuListPage />)
    await expectRowCount(7)

    await user.click(screen.getByRole('button', { name: '新建菜单' }))
    const sheet = await screen.findByRole('dialog')
    await user.type(within(sheet).getByLabelText('名称'), '销售报表')
    await user.type(within(sheet).getByLabelText('路径'), '/reports/sales')
    await user.click(within(sheet).getByRole('button', { name: '创建菜单' }))

    await expectRowCount(8)
    expect(screen.getByText('销售报表')).toBeInTheDocument()
    expect(screen.getByText('/reports/sales')).toBeInTheDocument()
  })

  it('路径重复时错误落在字段上，树不变', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MenuListPage />)
    await expectRowCount(7)

    await user.click(screen.getByRole('button', { name: '新建菜单' }))
    const sheet = await screen.findByRole('dialog')
    await user.type(within(sheet).getByLabelText('名称'), '重复路径')
    await user.type(within(sheet).getByLabelText('路径'), '/system/users')
    await user.click(within(sheet).getByRole('button', { name: '创建菜单' }))

    expect(await within(sheet).findByText('该路径已存在')).toBeInTheDocument()
    // 抽屉是模态的，背后表格对 a11y 查询不可见；关掉再数
    await user.click(within(sheet).getByRole('button', { name: '取消' }))
    await expectRowCount(7)
  })

  it('在目录下新建：上级预选该目录，保存后挂在它下面', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MenuListPage />)
    await expectRowCount(7)

    await user.click(screen.getByRole('button', { name: '在 系统管理 下新建' }))
    const sheet = await screen.findByRole('dialog')
    await user.type(within(sheet).getByLabelText('名称'), '报表中心')
    await user.type(within(sheet).getByLabelText('路径'), '/system/reports')
    await user.click(within(sheet).getByRole('button', { name: '创建菜单' }))

    await expectRowCount(8)
    expect(screen.getByText('/system/reports')).toBeInTheDocument()
  })

  it('有子项的目录删除按钮禁用并说明原因，叶子可以删', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MenuListPage />)
    await expectRowCount(7)

    await user.click(screen.getByRole('button', { name: '删除 系统管理' }))
    let dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/还有 3 个子项/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '删除' })).toBeDisabled()
    await user.click(within(dialog).getByRole('button', { name: '取消' }))

    await user.click(screen.getByRole('button', { name: '删除 样式指南' }))
    dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: '删除' }))

    await expectRowCount(6)
    expect(screen.queryByText('/styleguide')).not.toBeInTheDocument()
  })

  it('编辑菜单页时类型可选，路径必填', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MenuListPage />)
    await expectRowCount(7)

    await user.click(screen.getByRole('button', { name: '编辑 工作台' }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByLabelText('名称')).toHaveValue('工作台')
    expect(within(sheet).getByLabelText('路径')).toHaveValue('/')
    expect(within(sheet).getByLabelText('类型')).toBeEnabled()
  })
})

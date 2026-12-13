import { cleanup, configure, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { resetUserDb } from '@/api/mock/user-db'
import { mockToggles } from '@/api/mock/toggles'
import { UserListPage } from '@/features/system/users/pages/user-list'
import { renderWithProviders } from '@/test/render'

// 并行跑全量时 CPU 竞争会让 1s 默认超时偶发失败；这个文件请求多，统一放宽
configure({ asyncUtilTimeout: 3000 })

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failList = false
  mockToggles.failWrite = false
  // 增删改会改内存库：每个用例都从 57 条重新开始，否则「共 57 条」会随机失败
  resetUserDb()
})

afterEach(cleanup)

/** 页面现在从地址读筛选/分页，测试也走真实 Router */
function renderPage(entries: string[] = ['/system/users']) {
  const router = createMemoryRouter([{ path: '/system/users', element: <UserListPage /> }], {
    initialEntries: entries,
  })
  renderWithProviders(<RouterProvider router={router} />)
  return router
}

/** 分页条左侧的统计文案，用于断言「过滤/分页后到底有多少条」 */
async function expectRange(text: string) {
  await waitFor(() => expect(screen.getByText(text)).toBeInTheDocument())
}

describe('用户管理（DataTable 落地）', () => {
  it('首次加载后显示第一页与总数', async () => {
    renderPage()

    await expectRange('第 1-10 条，共 57 条')
    expect(screen.getByText('user01@yichen.local')).toBeInTheDocument()
  })

  it('输入关键词后点查询才发请求，并回到第一页', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.type(screen.getByLabelText('搜索用户'), 'user05')
    await userEvent.click(screen.getByRole('button', { name: '查询' }))

    await expectRange('第 1-1 条，共 1 条')
  })

  it('状态筛选立即生效，写进地址，重置后回到全量', async () => {
    const router = renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('radio', { name: '停用' }))
    await waitFor(() => expect(screen.getByText(/共 \d+ 条/)).not.toHaveTextContent('共 57 条'))
    expect(router.state.location.search).toContain('status=disabled')

    await userEvent.click(screen.getByRole('button', { name: '重置' }))
    await expectRange('第 1-10 条，共 57 条')
    expect(router.state.location.search).not.toContain('status=')
    expect(router.state.location.search).not.toContain('keyword=')
  })

  it('翻页请求下一页，并禁用上一页按钮之外的状态一致', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '下一页' }))

    await expectRange('第 11-20 条，共 57 条')
    expect(screen.getByText('第 2 / 6 页')).toBeInTheDocument()
  })

  it('改每页条数后回到第 1 页', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '下一页' }))
    await expectRange('第 11-20 条，共 57 条')

    await userEvent.selectOptions(screen.getByLabelText('每页条数'), '20')

    await expectRange('第 1-20 条，共 57 条')
  })

  it('点表头排序走三态循环，表头 aria-sort 与地址同步', async () => {
    const router = renderPage()
    await expectRange('第 1-10 条，共 57 条')

    const header = screen.getByRole('columnheader', { name: /角色/ })
    expect(header).toHaveAttribute('aria-sort', 'none')

    // 每次点击后重新查询：列定义随排序状态重建，旧节点会被替换成新节点
    await userEvent.click(within(header).getByRole('button', { name: /角色/ }))
    await waitFor(() => expect(header).toHaveAttribute('aria-sort', 'ascending'))
    expect(router.state.location.search).toContain('sort=role.asc')

    await userEvent.click(within(header).getByRole('button', { name: /角色/ }))
    await waitFor(() => expect(header).toHaveAttribute('aria-sort', 'descending'))

    await userEvent.click(within(header).getByRole('button', { name: /角色/ }))
    await waitFor(() => expect(header).toHaveAttribute('aria-sort', 'none'))
    expect(router.state.location.search).not.toContain('sort=')
  })

  it('带参数直达时还原页码、每页条数与排序', async () => {
    renderPage(['/system/users?page=2&size=20&sort=name.desc'])

    await expectRange('第 21-40 条，共 57 条')
    expect(screen.getByLabelText('每页条数')).toHaveValue('20')
    expect(screen.getByRole('columnheader', { name: /用户/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
  })

  it('地址里的页码越界时纠正到最后一页', async () => {
    const router = renderPage(['/system/users?page=99'])

    await expectRange('第 51-57 条，共 57 条')
    await waitFor(() => expect(router.state.location.search).toContain('page=6'))
  })

  it('翻页与筛选写回地址，筛选后页码回到第一页', async () => {
    const router = renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '下一页' }))
    await expectRange('第 11-20 条，共 57 条')
    await waitFor(() => expect(router.state.location.search).toContain('page=2'))

    await userEvent.type(screen.getByLabelText('搜索用户'), 'user05')
    await userEvent.click(screen.getByRole('button', { name: '查询' }))

    await expectRange('第 1-1 条，共 1 条')
    await waitFor(() => expect(router.state.location.search).toContain('keyword=user05'))
    expect(router.state.location.search).not.toContain('page=')
  })

  it('模拟失败后展示错误态，重试可恢复', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '模拟失败' }))
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())

    // 重试仍失败：模拟的是服务端持续异常，这样才验证得到「重试入口存在且可用」
    await userEvent.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: '关闭模拟' }))
    await expectRange('第 1-10 条，共 57 条')
  })

  it('新建用户：抽屉填完提交后关闭，列表出现新行并提示', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '新建用户' }))

    await userEvent.type(await screen.findByLabelText('姓名'), '测试用户')
    await userEvent.type(screen.getByLabelText('邮箱'), 'test@yichen.local')
    await userEvent.click(screen.getByRole('combobox', { name: '角色' }))
    await userEvent.click(await screen.findByRole('option', { name: '运营' }))

    await userEvent.click(screen.getByRole('button', { name: '创建用户' }))

    // toast 与列表各自验证：只断言 toast 会漏掉「列表没刷新」这种问题
    expect(await screen.findByText('用户「测试用户」已创建')).toBeInTheDocument()
    await expectRange('第 1-10 条，共 58 条')
    expect(await screen.findByText('test@yichen.local')).toBeInTheDocument()
  })

  it('邮箱重复时留在抽屉里，把错误落在邮箱字段上', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '新建用户' }))
    await userEvent.type(await screen.findByLabelText('姓名'), '重复邮箱')
    await userEvent.type(screen.getByLabelText('邮箱'), 'user01@yichen.local')
    await userEvent.click(screen.getByRole('combobox', { name: '角色' }))
    await userEvent.click(await screen.findByRole('option', { name: '只读' }))
    await userEvent.click(screen.getByRole('button', { name: '创建用户' }))

    expect(await screen.findByText('该邮箱已被使用')).toBeInTheDocument()
    // 抽屉没关：还能看到表单本身
    expect(screen.getByRole('button', { name: '创建用户' })).toBeInTheDocument()
    await expectRange('第 1-10 条，共 57 条')
  })

  it('编辑用户：抽屉带出当前行，保存后行内更新', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '编辑 林山' }))

    const nameInput = await screen.findByLabelText('姓名')
    expect(nameInput).toHaveValue('林山')
    await userEvent.clear(nameInput)
    await userEvent.type(nameInput, '林山改')
    await userEvent.click(screen.getByRole('button', { name: '保存修改' }))

    expect(await screen.findByText('用户「林山改」已更新')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '编辑 林山改' })).toBeInTheDocument()
  })

  it('删除用户：更多菜单里确认后总数减一', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '林山 的更多操作' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: '删除用户' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('删除用户 林山？')).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: '删除' }))

    expect(await screen.findByText('用户「林山」已删除')).toBeInTheDocument()
    await expectRange('第 1-10 条，共 56 条')
  })

  it('批量停用：勾选两行确认后提示改动条数', async () => {
    renderPage()
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('checkbox', { name: '选择第 1 行' }))
    await userEvent.click(screen.getByRole('checkbox', { name: '选择第 2 行' }))
    await userEvent.click(screen.getByRole('button', { name: '批量停用' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('把 2 个用户设为「停用」？')).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: '批量停用' }))

    expect(await screen.findByText('已停用 2 个用户')).toBeInTheDocument()
  })
})

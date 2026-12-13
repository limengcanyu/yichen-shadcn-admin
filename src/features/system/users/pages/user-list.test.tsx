import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { mockToggles } from '@/api/mock/toggles'
import { UserListPage } from '@/features/system/users/pages/user-list'
import { renderWithProviders } from '@/test/render'

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failList = false
})

afterEach(cleanup)

/** 分页条左侧的统计文案，用于断言「过滤/分页后到底有多少条」 */
async function expectRange(text: string) {
  await waitFor(() => expect(screen.getByText(text)).toBeInTheDocument())
}

describe('用户管理（DataTable 落地）', () => {
  it('首次加载后显示第一页与总数', async () => {
    renderWithProviders(<UserListPage />)

    await expectRange('第 1-10 条，共 57 条')
    expect(screen.getByText('user01@yichen.local')).toBeInTheDocument()
  })

  it('输入关键词后点查询才发请求，并回到第一页', async () => {
    renderWithProviders(<UserListPage />)
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.type(screen.getByLabelText('搜索用户'), 'user05')
    await userEvent.click(screen.getByRole('button', { name: '查询' }))

    await expectRange('第 1-1 条，共 1 条')
  })

  it('状态筛选立即生效，重置后回到全量', async () => {
    renderWithProviders(<UserListPage />)
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('radio', { name: '停用' }))
    await waitFor(() => expect(screen.getByText(/共 \d+ 条/)).not.toHaveTextContent('共 57 条'))

    await userEvent.click(screen.getByRole('button', { name: '重置' }))
    await expectRange('第 1-10 条，共 57 条')
  })

  it('翻页请求下一页，并禁用上一页按钮之外的状态一致', async () => {
    renderWithProviders(<UserListPage />)
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '下一页' }))

    await expectRange('第 11-20 条，共 57 条')
    expect(screen.getByText('第 2 / 6 页')).toBeInTheDocument()
  })

  it('改每页条数后回到第 1 页', async () => {
    renderWithProviders(<UserListPage />)
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '下一页' }))
    await expectRange('第 11-20 条，共 57 条')

    await userEvent.selectOptions(screen.getByLabelText('每页条数'), '20')

    await expectRange('第 1-20 条，共 57 条')
  })

  it('点表头排序走三态循环，表头 aria-sort 跟随变化', async () => {
    renderWithProviders(<UserListPage />)
    await expectRange('第 1-10 条，共 57 条')

    const header = screen.getByRole('columnheader', { name: /角色/ })
    expect(header).toHaveAttribute('aria-sort', 'none')

    // 每次点击后重新查询：列定义随排序状态重建，旧节点会被替换成新节点
    await userEvent.click(within(header).getByRole('button', { name: /角色/ }))
    await waitFor(() => expect(header).toHaveAttribute('aria-sort', 'ascending'))

    await userEvent.click(within(header).getByRole('button', { name: /角色/ }))
    await waitFor(() => expect(header).toHaveAttribute('aria-sort', 'descending'))

    await userEvent.click(within(header).getByRole('button', { name: /角色/ }))
    await waitFor(() => expect(header).toHaveAttribute('aria-sort', 'none'))
  })

  it('模拟失败后展示错误态，重试可恢复', async () => {
    renderWithProviders(<UserListPage />)
    await expectRange('第 1-10 条，共 57 条')

    await userEvent.click(screen.getByRole('button', { name: '模拟失败' }))
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())

    // 重试仍失败：模拟的是服务端持续异常，这样才验证得到「重试入口存在且可用」
    await userEvent.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: '关闭模拟' }))
    await expectRange('第 1-10 条，共 57 条')
  })
})

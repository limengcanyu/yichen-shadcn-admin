import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { UserRecord } from '@/api/users'
import { UserDeleteDialog } from '@/features/system/users/components/user-delete-dialog'
import { renderWithProviders } from '@/test/render'

afterEach(cleanup)

const target: UserRecord = {
  id: 'u_01',
  name: '林山',
  email: 'user01@yichen.local',
  role: '运营',
  status: 'active',
  lastLoginAt: null,
}

describe('UserDeleteDialog', () => {
  it('标题带用户名，避免删错人', () => {
    renderWithProviders(
      <UserDeleteDialog open onOpenChange={() => {}} user={target} onConfirm={() => {}} />,
    )

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText('删除用户 林山？')).toBeInTheDocument()
  })

  it('点取消只关闭，不触发删除', async () => {
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    renderWithProviders(
      <UserDeleteDialog open onOpenChange={onOpenChange} user={target} onConfirm={onConfirm} />,
    )

    await userEvent.click(screen.getByRole('button', { name: '取消' }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('点删除触发确认回调', async () => {
    const onConfirm = vi.fn()
    renderWithProviders(
      <UserDeleteDialog open onOpenChange={() => {}} user={target} onConfirm={onConfirm} />,
    )

    await userEvent.click(screen.getByRole('button', { name: '删除' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('提交中两个按钮都禁用，防止重复删除', () => {
    renderWithProviders(
      <UserDeleteDialog open onOpenChange={() => {}} user={target} pending onConfirm={() => {}} />,
    )

    expect(screen.getByRole('button', { name: '处理中…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '取消' })).toBeDisabled()
  })
})

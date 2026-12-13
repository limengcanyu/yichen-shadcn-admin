import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { UserRecord } from '@/api/users'
import { UserFormSheet } from '@/features/system/users/components/user-form-sheet'
import { renderWithProviders } from '@/test/render'

afterEach(cleanup)

const existingUser: UserRecord = {
  id: 'u_01',
  name: '林山',
  email: 'user01@yichen.local',
  role: '运营',
  status: 'active',
  lastLoginAt: null,
}

function renderSheet(overrides: Partial<Parameters<typeof UserFormSheet>[0]> = {}) {
  return renderWithProviders(
    <UserFormSheet open onOpenChange={() => {}} onSubmit={() => {}} {...overrides} />,
  )
}

/** 选择 Radix Select 的一项：先点触发器，再点列表里的选项 */
async function chooseOption(triggerName: string, optionName: string) {
  const user = userEvent.setup()
  await user.click(screen.getByRole('combobox', { name: triggerName }))
  await user.click(await screen.findByRole('option', { name: optionName }))
}

describe('UserFormSheet', () => {
  it('新建态：空提交被拦下，给出姓名与邮箱的提示', async () => {
    const onSubmit = vi.fn()
    renderSheet({ onSubmit })

    await userEvent.click(screen.getByRole('button', { name: '创建用户' }))

    expect(await screen.findByText('姓名至少 2 个字')).toBeInTheDocument()
    expect(screen.getByText('请输入邮箱')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('邮箱格式不对时不提交', async () => {
    const onSubmit = vi.fn()
    renderSheet({ onSubmit })

    await userEvent.type(screen.getByLabelText('姓名'), '测试用户')
    await userEvent.type(screen.getByLabelText('邮箱'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: '创建用户' }))

    expect(await screen.findByText('邮箱格式不正确')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('填完整后把去掉首尾空格的值交给 onSubmit', async () => {
    const onSubmit = vi.fn()
    renderSheet({ onSubmit })

    await userEvent.type(screen.getByLabelText('姓名'), '  测试用户  ')
    await userEvent.type(screen.getByLabelText('邮箱'), 'test@yichen.local ')
    await chooseOption('角色', '运营')

    await userEvent.click(screen.getByRole('button', { name: '创建用户' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        name: '测试用户',
        email: 'test@yichen.local',
        role: '运营',
        // 新建默认「待激活」：还没登录过的账号不该直接是启用态
        status: 'pending',
      }),
    )
  })

  it('编辑态：标题与按钮文案变化，字段带出当前行', () => {
    renderSheet({ user: existingUser })

    expect(screen.getByText('编辑用户')).toBeInTheDocument()
    expect(screen.getByLabelText('姓名')).toHaveValue('林山')
    expect(screen.getByLabelText('邮箱')).toHaveValue('user01@yichen.local')
    expect(screen.getByRole('button', { name: '保存修改' })).toBeInTheDocument()
  })

  it('提交中按钮禁用，文案变成「保存中…」', () => {
    renderSheet({ submitting: true })

    const submit = screen.getByRole('button', { name: '保存中…' })
    expect(submit).toBeDisabled()
    expect(screen.getByRole('button', { name: '取消' })).toBeDisabled()
  })

  it('服务端返回的邮箱冲突落到字段上，并标记 aria-invalid', async () => {
    renderSheet({ emailError: '该邮箱已被使用' })

    expect(await screen.findByText('该邮箱已被使用')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText('邮箱')).toHaveAttribute('aria-invalid', 'true'),
    )
  })
})

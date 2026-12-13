import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { resetRoleDb } from '@/api/mock/role-db'
import { resetUserDb } from '@/api/mock/user-db'
import type { RoleRecord } from '@/api/roles'
import { RoleDeleteDialog } from '@/features/system/roles/components/role-delete-dialog'
import { renderWithProviders } from '@/test/render'

beforeEach(() => {
  resetUserDb()
  resetRoleDb()
})

afterEach(cleanup)

const ROLE: RoleRecord = {
  id: 'r_viewer',
  code: 'viewer',
  name: '只读',
  status: 'active',
  menuIds: [],
  builtin: false,
  description: '',
}

function renderDialog(role: RoleRecord | null, onConfirm = vi.fn()) {
  renderWithProviders(
    <RoleDeleteDialog open onOpenChange={() => {}} role={role} onConfirm={onConfirm} />,
  )
  return { onConfirm }
}

describe('RoleDeleteDialog', () => {
  it('没有用户引用时可以直接删', async () => {
    const user = userEvent.setup()
    const { onConfirm } = renderDialog({ ...ROLE, name: '临时角色' })

    expect(await screen.findByText('删除角色 临时角色？')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '删除' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('还有用户在用：说明里给出人数，确认按钮禁用', async () => {
    const user = userEvent.setup()
    const { onConfirm } = renderDialog({
      ...ROLE,
      id: 'r_operator',
      code: 'operator',
      name: '运营',
    })

    expect(await screen.findByText(/还有 \d+ 个用户属于该角色/)).toBeInTheDocument()
    const confirm = screen.getByRole('button', { name: '删除' })
    expect(confirm).toBeDisabled()

    await user.click(confirm)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})

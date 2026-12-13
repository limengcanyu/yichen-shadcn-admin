import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AuthUser } from '@/api/types'
import { SidebarSheet } from '@/components/layout/sidebar-sheet'
import { useAuthStore } from '@/hooks/use-auth-store'
import { renderWithProviders } from '@/test/render'

const ADMIN: AuthUser = {
  id: 'u_1001',
  name: '管理员',
  email: 'admin@yichen.local',
  roleId: 'r_super',
  roleName: '超级管理员',
}

function Harness() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
        打开导航
      </button>
      <SidebarSheet open={open} onOpenChange={setOpen} returnFocusRef={triggerRef} />
    </>
  )
}

beforeEach(() => {
  useAuthStore.setState({ token: 'yc_test', user: ADMIN })
})

afterEach(() => {
  cleanup()
  useAuthStore.setState({ token: null, user: null })
})

describe('移动端导航抽屉', () => {
  it('关闭后焦点回到打开它的按钮', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    )

    const trigger = screen.getByRole('button', { name: '打开导航' })
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('yichen admin')

    await user.keyboard('{Escape}')

    await waitFor(() => expect(trigger).toHaveFocus())
  })
})

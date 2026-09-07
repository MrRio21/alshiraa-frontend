import type { ComponentProps } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { USER_PROTECTION_COPY } from '../utils/privilegedUserProtection'
import { UserDeleteControl } from './UserDeleteControl'

function renderDelete(props: Partial<ComponentProps<typeof UserDeleteControl>> = {}) {
  const onConfirmDelete = vi.fn()
  render(
    <UserDeleteControl
      currentUserId={1}
      targetUserId={2}
      targetRoles={['viewer']}
      targetName="أحمد"
      variant="icon"
      onConfirmDelete={onConfirmDelete}
      {...props}
    />
  )
  return { onConfirmDelete }
}

describe('UserDeleteControl', () => {
  it('does not let a normal user delete themselves', () => {
    renderDelete({ currentUserId: 10, targetUserId: 10, targetRoles: ['viewer'] })
    const button = screen.getByRole('button', { name: USER_PROTECTION_COPY.cannotDeleteSelf })
    expect(button).toBeDisabled()
  })

  it('does not let a manager delete themselves', () => {
    renderDelete({ currentUserId: 2, targetUserId: 2, targetRoles: ['manager'] })
    expect(screen.getByRole('button', { name: USER_PROTECTION_COPY.cannotDeleteSelf })).toBeDisabled()
  })

  it('does not let an admin delete themselves', () => {
    renderDelete({ currentUserId: 3, targetUserId: 3, targetRoles: ['admin'] })
    expect(screen.getByRole('button', { name: USER_PROTECTION_COPY.cannotDeleteSelf })).toBeDisabled()
  })

  it('does not let a Super Admin delete themselves', () => {
    renderDelete({
      currentUserId: 1,
      targetUserId: 1,
      targetRoles: ['super-admin'],
      variant: 'button',
    })
    expect(screen.getByRole('button', { name: 'حذف' })).toBeDisabled()
    expect(screen.getByText(USER_PROTECTION_COPY.cannotDeleteSelf)).toBeInTheDocument()
  })

  it('does not let a Developer delete themselves', () => {
    renderDelete({ currentUserId: 4, targetUserId: 4, targetRoles: ['developer'] })
    expect(screen.getByRole('button', { name: USER_PROTECTION_COPY.cannotDeleteSelf })).toBeDisabled()
  })

  it('does not let another privileged user delete a Super Admin target', () => {
    renderDelete({
      currentUserId: 4,
      targetUserId: 1,
      targetRoles: ['super-admin'],
      variant: 'button',
    })
    expect(screen.getByRole('button', { name: 'حذف' })).toBeDisabled()
    expect(screen.getByText(USER_PROTECTION_COPY.cannotDeleteSuperAdmin)).toBeInTheDocument()
  })

  it('still shows an enabled delete action for a normal deletable user', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { onConfirmDelete } = renderDelete({
      currentUserId: 1,
      targetUserId: 20,
      targetRoles: ['viewer'],
    })
    const button = screen.getByRole('button', { name: 'حذف' })
    expect(button).toBeEnabled()
    await user.click(button)
    expect(onConfirmDelete).toHaveBeenCalledTimes(1)
  })
})

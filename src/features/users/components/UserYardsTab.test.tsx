import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'

const save = vi.fn()
let access = { sees_all: false, yards: [{ id: 1, code: 'A', name: 'ساحة أ', is_active: true }] }

vi.mock('../hooks/useUserYards', () => ({
  useUserYards: () => ({ data: access }),
  useUpdateUserYards: () => ({ mutate: save, isPending: false }),
}))
vi.mock('@/features/yards/hooks/useYards', () => ({
  useYards: () => ({
    data: { data: [{ id: 1, code: 'A', name: 'ساحة أ' }, { id: 2, code: 'B', name: 'ساحة ب' }] },
    isLoading: false,
  }),
}))

import { UserYardsTab } from './UserYardsTab'

describe('UserYardsTab', () => {
  beforeEach(() => {
    save.mockClear()
    access = { ...access, sees_all: false }
    seedAuthUser({ roles: ['admin'], permissions: ['user-yards.show', 'user-yards.update', 'yards.view-all'] })
  })

  it('saves the chosen yards', () => {
    render(<UserYardsTab userId={5} locked={false} />)
    expect(screen.getByRole('checkbox', { name: /ساحة أ/ })).toBeChecked()
    fireEvent.click(screen.getByRole('checkbox', { name: /ساحة أ/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /ساحة ب/ }))
    fireEvent.click(screen.getByRole('button', { name: 'حفظ الساحات' }))
    expect(save).toHaveBeenCalledWith([2])
  })

  it('is read-only without the permission to assign yards', () => {
    seedAuthUser({ roles: ['viewer'], permissions: ['user-yards.show'] })
    render(<UserYardsTab userId={5} locked={false} />)
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    expect(screen.getByRole('checkbox')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'حفظ الساحات' })).not.toBeInTheDocument()
  })

  it('says when the user sees every yard anyway', () => {
    access = { ...access, sees_all: true }
    render(<UserYardsTab userId={5} locked={false} />)
    expect(screen.getByText(/كل الساحات/)).toBeInTheDocument()
  })
})

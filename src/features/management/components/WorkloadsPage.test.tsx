import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { MANAGEMENT_PERMISSIONS, workloadsFixture } from '../test/fixtures'
import { sortEmployees } from '../utils/workloads'

const workloadsState = vi.hoisted(() => ({
  data: null as unknown,
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../hooks/useManagementWorkloads', () => ({
  useManagementWorkloads: () => workloadsState,
}))

import { WorkloadsPage } from './WorkloadsPage'

describe('WorkloadsPage', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS, 'users.show'] })
    workloadsState.data = workloadsFixture
    workloadsState.isLoading = false
    workloadsState.isError = false
  })

  it('groups employees by department and shows capacity metrics', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <WorkloadsPage />
      </MemoryRouter>
    )

    expect(screen.getByText('أحمال العمل')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /التشغيل/ })).toBeInTheDocument()
    expect(screen.getByText('أحمد العمليات')).toBeInTheDocument()
    expect(screen.getByText(/غير نشط — ما زالت لديه .* معاملات مسندة/)).toBeInTheDocument()
    expect(screen.queryByText(/أفضل موظف/)).not.toBeInTheDocument()
    expect(screen.queryByText(/درجة الإنتاجية/)).not.toBeInTheDocument()
    expect(screen.queryByText(/أداء ضعيف/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /الإدخال/ }))
    expect(screen.getByText('سارة الإدخال')).toBeInTheDocument()
    expect(screen.queryByText('أحمد العمليات')).not.toBeInTheDocument()
  })

  it('surfaces inactive employees first without ranking by performance', () => {
    const sorted = sortEmployees(workloadsFixture.employees.filter((item) => item.department.code === 'operation'))
    expect(sorted[0]?.name).toBe('خالد المتوقف')
    expect(sorted.map((item) => item.name)).not.toContain('ترتيب')
  })
})

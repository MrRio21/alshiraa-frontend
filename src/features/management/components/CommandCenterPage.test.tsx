import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { renderManagement } from '../test/render'
import { commandCenterFixture, emptyCommandCenterFixture, MANAGEMENT_PERMISSIONS } from '../test/fixtures'

const commandCenterState = vi.hoisted(() => ({
  data: null as unknown,
  isLoading: false,
  isError: false,
  isFetching: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

const exceptionsState = vi.hoisted(() => ({
  data: {
    items: [] as unknown[],
    pagination: { total: 0, per_page: 6, current_page: 1, last_page: 1, from: null, to: null },
  },
  isLoading: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

vi.mock('../hooks/useCommandCenter', () => ({
  useCommandCenter: () => commandCenterState,
}))

vi.mock('../hooks/useManagementExceptions', () => ({
  useManagementExceptions: () => exceptionsState,
}))

import { CommandCenterPage } from './CommandCenterPage'

describe('CommandCenterPage', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS] })
    commandCenterState.data = commandCenterFixture
    commandCenterState.isLoading = false
    commandCenterState.isError = false
    exceptionsState.data = {
      items: [],
      pagination: { total: 0, per_page: 6, current_page: 1, last_page: 1, from: null, to: null },
    }
  })

  it('renders stage metrics, Arabic labels, aging, and unassigned count', () => {
    renderManagement(<CommandCenterPage />)

    expect(screen.getByText('مركز التحكم')).toBeInTheDocument()
    expect(screen.getByText('الشحنات النشطة')).toBeInTheDocument()
    expect(screen.getByText('بدون موظف مسؤول')).toBeInTheDocument()
    expect(screen.getAllByText('التشغيل').length).toBeGreaterThan(0)
    expect(screen.getAllByText('الإدخال').length).toBeGreaterThan(0)
    expect(screen.getAllByText('المتابعة').length).toBeGreaterThan(0)
    expect(screen.getByText(/أقدم معاملة يومان/)).toBeInTheDocument()
    expect(screen.queryByText(/2880/)).not.toBeInTheDocument()
    expect(screen.getByText('فتح TXN-13')).toBeInTheDocument()
    expect(screen.getByText('عرض تفاصيل الأحمال')).toBeInTheDocument()
  })

  it('shows a positive empty state when there are no exceptions', () => {
    renderManagement(<CommandCenterPage />)
    expect(screen.getByText('لا توجد حالات تحتاج إلى تدخل حاليًا')).toBeInTheDocument()
  })

  it('shows empty department copy when the snapshot has no departments', () => {
    commandCenterState.data = emptyCommandCenterFixture
    renderManagement(<CommandCenterPage />)
    expect(screen.getByText('لا توجد ملخصات أقسام للعرض حاليًا')).toBeInTheDocument()
  })
})

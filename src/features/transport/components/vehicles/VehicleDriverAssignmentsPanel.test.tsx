import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { seedAuthUser } from '@/test/authFixtures'
import { transportVehicleService } from '../../api/transportVehicleService'
import { transportDriverService } from '../../api/transportDriverService'
import type { TransportVehicleDriverAssignment } from '../../types/transportVehicle.types'
import { VehicleDriverAssignmentsPanel } from './VehicleDriverAssignmentsPanel'

const period = (extra: Partial<TransportVehicleDriverAssignment> = {}): TransportVehicleDriverAssignment => ({
  id: 1, vehicle_id: 5, driver_id: 9, driver: { id: 9, driver_code: 'DRV-9', name: 'أحمد', phone: null },
  started_at: '2026-11-01T05:00:00Z', ended_at: '2026-11-15T09:30:00Z', is_open: false, notes: null,
  created_at: null, updated_at: null, ...extra,
})

function renderPanel(permissions: string[]) {
  seedAuthUser({ roles: ['admin'], permissions })
  vi.spyOn(transportDriverService, 'getAll').mockResolvedValue({ items: [], pagination: { total: 0, per_page: 50, current_page: 1, last_page: 1, from: null, to: null } } as never)
  vi.spyOn(transportDriverService, 'getById').mockResolvedValue({ id: 9, name_ar: 'أحمد', driver_code: 'DRV-9' } as never)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <VehicleDriverAssignmentsPanel vehicleId={5} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

afterEach(() => vi.restoreAllMocks())

describe('VehicleDriverAssignmentsPanel', () => {
  it('lists periods in Riyadh time and marks the open one', async () => {
    vi.spyOn(transportVehicleService, 'listDriverAssignments').mockResolvedValue([
      period({ id: 2, driver_id: 9, started_at: '2026-11-15T09:30:00Z', ended_at: null, is_open: true }),
      period(),
    ])
    renderPanel(['transport-vehicles.show', 'transport-vehicles.update'])

    const open = await screen.findByTestId('driver-period-2')
    expect(within(open).getByText('حتى الآن')).toBeInTheDocument()
    // The open period follows the vehicle form: no delete.
    expect(within(open).queryByRole('button', { name: 'حذف الفترة' })).not.toBeInTheDocument()

    const past = screen.getByTestId('driver-period-1')
    expect(past).toHaveTextContent('08:00')
    expect(past).toHaveTextContent('12:30')
    expect(within(past).getByRole('button', { name: 'حذف الفترة' })).toBeInTheDocument()
  })

  it('edits a past period, sending Riyadh times with their offset', async () => {
    vi.spyOn(transportVehicleService, 'listDriverAssignments').mockResolvedValue([period()])
    const update = vi.spyOn(transportVehicleService, 'updateDriverAssignment').mockResolvedValue(period())
    const user = userEvent.setup()
    renderPanel(['transport-vehicles.show', 'transport-vehicles.update'])

    await user.click(await screen.findByRole('button', { name: 'تعديل الفترة' }))
    expect(screen.getByLabelText('من')).toHaveValue('2026-11-01T08:00')
    await user.type(screen.getByLabelText('ملاحظات'), 'تصحيح')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(5, 1, {
        driver_id: 9, started_at: '2026-11-01T08:00:00+03:00', ended_at: '2026-11-15T12:30:00+03:00', notes: 'تصحيح',
      })
    )
  })

  it('requires a driver and an end for a new past period', async () => {
    vi.spyOn(transportVehicleService, 'listDriverAssignments').mockResolvedValue([])
    const create = vi.spyOn(transportVehicleService, 'createDriverAssignment')
    const user = userEvent.setup()
    renderPanel(['transport-vehicles.show', 'transport-vehicles.update'])

    expect(await screen.findByText('لا توجد فترات سائقين')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'إضافة فترة سابقة' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    expect(screen.getAllByText('هذا الحقل مطلوب')).toHaveLength(3)
    expect(create).not.toHaveBeenCalled()
  })

  it('hides the actions without the vehicle update permission', async () => {
    vi.spyOn(transportVehicleService, 'listDriverAssignments').mockResolvedValue([period()])
    renderPanel(['transport-vehicles.show'])

    await screen.findByTestId('driver-period-1')
    expect(screen.queryByRole('button', { name: 'إضافة فترة سابقة' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تعديل الفترة' })).not.toBeInTheDocument()
  })
})

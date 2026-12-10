import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { seedAuthUser } from '@/test/authFixtures'
import { settingsService } from '../../api/settingsService'
import type { AppSetting } from '../../types/settings.type'
import { SettingsGroupForm } from './SettingsGroupForm'

const settings: AppSetting[] = [
  { key: 'purchase_tax_rate', type: 'decimal', value: 15 },
  { key: 'sales_tax_rate', type: 'decimal', value: 15 },
]

function renderForm(permissions: string[]) {
  seedAuthUser({ roles: ['manager'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <SettingsGroupForm group="accounting" />
    </QueryClientProvider>
  )
}

describe('SettingsGroupForm (accounting)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(settingsService, 'getGroup').mockResolvedValue(settings)
  })

  it('loads the accounting group and shows both tax rates', async () => {
    renderForm(['settings.show'])

    expect(screen.getByText('إعدادات الحسابات')).toBeInTheDocument()
    expect(await screen.findByLabelText('نسبة ضريبة المشتريات')).toHaveValue('15')
    expect(settingsService.getGroup).toHaveBeenCalledWith('accounting')
    expect(screen.getByLabelText('نسبة ضريبة المبيعات')).toHaveValue('15')
  })

  it('is read-only without settings.update', async () => {
    renderForm(['settings.show'])

    expect(await screen.findByLabelText('نسبة ضريبة المبيعات')).toHaveAttribute('readonly')
    expect(screen.queryByRole('button', { name: /حفظ/ })).not.toBeInTheDocument()
  })

  it('accepts Arabic digits and the Arabic decimal mark, and saves only the changed setting', async () => {
    const user = userEvent.setup()
    const update = vi
      .spyOn(settingsService, 'updateGroup')
      .mockResolvedValue([settings[0], { ...settings[1], value: 5.5 }])
    renderForm(['settings.show', 'settings.update'])

    const sales = await screen.findByLabelText('نسبة ضريبة المبيعات')
    const save = screen.getByRole('button', { name: /حفظ/ })
    expect(save).toBeDisabled()

    await user.clear(sales)
    await user.type(sales, '٥٫٥')
    expect(sales).toHaveValue('5.5')
    await user.click(save)

    await waitFor(() => expect(update).toHaveBeenCalledWith('accounting', { sales_tax_rate: 5.5 }))
  })

  it('refuses a rate above 100 before sending', async () => {
    const user = userEvent.setup()
    const update = vi.spyOn(settingsService, 'updateGroup')
    renderForm(['settings.show', 'settings.update'])

    const sales = await screen.findByLabelText('نسبة ضريبة المبيعات')
    await user.clear(sales)
    await user.type(sales, '150')
    await user.click(screen.getByRole('button', { name: /حفظ/ }))

    expect(screen.getByText('أدخل رقماً من 0 إلى 100')).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })
})

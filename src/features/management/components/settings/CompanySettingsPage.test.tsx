import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { seedAuthUser } from '@/test/authFixtures'
import { settingsService } from '../../api/settingsService'
import type { AppSetting } from '../../types/settings.type'
import { CompanySettingsPage } from './CompanySettingsPage'

const settings: AppSetting[] = [
  { key: 'name_ar', type: 'string', value: 'جي إس ترانس' },
  { key: 'name_en', type: 'string', value: '' },
  { key: 'vat_number', type: 'string', value: '' },
  { key: 'email', type: 'string', value: 'old@example.com' },
  { key: 'logo', type: 'file', value: false },
  { key: 'letterhead', type: 'file', value: false },
]

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['manager'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <CompanySettingsPage />
    </QueryClientProvider>
  )
}

describe('CompanySettingsPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(settingsService, 'getGroup').mockResolvedValue(settings)
  })

  it('saves only what changed; an emptied field is sent as null', async () => {
    const update = vi.spyOn(settingsService, 'updateGroup').mockResolvedValue(settings)
    const user = userEvent.setup()
    renderPage(['settings.show', 'settings.update'])

    expect(await screen.findByLabelText(/اسم الشركة بالعربي/)).toHaveValue('جي إس ترانس')
    await user.type(screen.getByLabelText(/الرقم الضريبي/), '310123456700003')
    await user.clear(screen.getByLabelText(/الإيميل/))
    await user.click(screen.getByRole('button', { name: /حفظ البيانات/ }))

    await waitFor(() => expect(update).toHaveBeenCalledWith('company', { vat_number: '310123456700003', email: null }))
  })

  it('needs the Arabic name', async () => {
    const update = vi.spyOn(settingsService, 'updateGroup')
    const user = userEvent.setup()
    renderPage(['settings.show', 'settings.update'])

    await user.clear(await screen.findByLabelText(/اسم الشركة بالعربي/))
    await user.click(screen.getByRole('button', { name: /حفظ البيانات/ }))
    expect(screen.getByText('اسم الشركة بالعربي مطلوب')).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it('uploads the logo at once', async () => {
    const upload = vi.spyOn(settingsService, 'uploadFile').mockResolvedValue(settings)
    const user = userEvent.setup()
    renderPage(['settings.show', 'settings.update'])

    const file = new File(['png'], 'logo.png', { type: 'image/png' })
    await user.upload(await screen.findByLabelText('لوجو الشركة'), file)
    await waitFor(() => expect(upload).toHaveBeenCalledWith('company', 'logo', file))
  })

  it('is read-only without settings.update', async () => {
    renderPage(['settings.show'])

    expect(await screen.findByLabelText(/اسم الشركة بالعربي/)).toHaveAttribute('readonly')
    expect(screen.queryByRole('button', { name: /حفظ البيانات/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /رفع صورة/ })).not.toBeInTheDocument()
  })
})

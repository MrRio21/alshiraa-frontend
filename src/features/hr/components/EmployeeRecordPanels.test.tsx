import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { seedAuthUser } from '@/test/authFixtures'
import { employeeDocumentService, employeeServiceStatus } from '../api/hrServices'
import type { Employee } from '../types/hr.types'
import { EmployeeDocumentsPanel } from './EmployeeDocumentsPanel'
import { EmployeeServicePanel } from './EmployeeServicePanel'

const employee: Employee = {
  id: 7, employee_number: 'EMP-0007', name_ar: 'سارة', name_en: null, name: 'سارة', phone: '0500000000', nationality: null,
  job_title_id: 1, hire_date: '2024-05-01', iqama_number: '2123456789', iqama_expiry_date: '2027-01-01', basic_salary: '6000.00',
  currency_code: 'SAR', status: 'active', user_id: null, notes: null, created_at: '', updated_at: '',
}

function renderWith(node: ReactNode, permissions: string[]) {
  seedAuthUser({ roles: ['admin'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
}

afterEach(() => vi.restoreAllMocks())

describe('EmployeeServicePanel', () => {
  it('ends the service with a date and a required reason', async () => {
    const terminate = vi.spyOn(employeeServiceStatus, 'terminate').mockResolvedValue({ ...employee, status: 'terminated' })
    const user = userEvent.setup()
    renderWith(<EmployeeServicePanel employee={employee} />, ['employees.terminate'])

    await user.click(screen.getByRole('button', { name: 'إنهاء خدمة' }))
    const date = screen.getByLabelText('تاريخ إنهاء الخدمة')
    await user.clear(date)
    await user.type(date, '2026-12-15')
    await user.click(screen.getByRole('button', { name: 'تأكيد إنهاء الخدمة' }))
    expect(screen.getByText('اختر سبب إنهاء الخدمة')).toBeInTheDocument()
    expect(terminate).not.toHaveBeenCalled()

    await user.selectOptions(screen.getByLabelText('السبب'), 'resignation')
    await user.type(screen.getByLabelText('ملاحظات'), 'استقالة مقدمة')
    await user.click(screen.getByRole('button', { name: 'تأكيد إنهاء الخدمة' }))

    await waitFor(() =>
      expect(terminate).toHaveBeenCalledWith(7, { termination_date: '2026-12-15', termination_reason: 'resignation', termination_notes: 'استقالة مقدمة' })
    )
  })

  it('shows the termination details and no actions without the permission', () => {
    renderWith(
      <EmployeeServicePanel employee={{ ...employee, status: 'terminated', termination_date: '2026-12-15', termination_reason: 'dismissal' }} />,
      []
    )

    expect(screen.getByTestId('termination-details')).toHaveTextContent('إقالة')
    expect(screen.getByTestId('termination-details')).toHaveTextContent('2026-12-15')
    expect(screen.queryByRole('button', { name: 'إعادة للخدمة' })).not.toBeInTheDocument()
  })
})

describe('EmployeeDocumentsPanel', () => {
  it('uploads a named file and lists the documents', async () => {
    vi.spyOn(employeeDocumentService, 'list').mockResolvedValue([
      { id: 1, name: 'صورة الإقامة', original_name: 'iqama.pdf', mime_type: 'application/pdf', size: 20480, uploaded_by: 'أحمد', created_at: '2026-12-12T10:00:00Z' },
    ])
    const upload = vi.spyOn(employeeDocumentService, 'upload').mockResolvedValue({
      id: 2, name: 'الشهادة', original_name: 'cert.pdf', mime_type: 'application/pdf', size: 100, created_at: '2026-12-12T11:00:00Z',
    })
    const user = userEvent.setup()
    renderWith(<EmployeeDocumentsPanel employeeId={7} />, ['employees.documents'])

    expect(await screen.findByText('صورة الإقامة')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'رفع' }))
    expect(screen.getByText('اكتب اسم المستند')).toBeInTheDocument()
    expect(upload).not.toHaveBeenCalled()

    const file = new File(['pdf'], 'cert.pdf', { type: 'application/pdf' })
    await user.type(screen.getByLabelText('اسم المستند'), 'الشهادة')
    await user.upload(screen.getByLabelText('الملف'), file)
    await user.click(screen.getByRole('button', { name: 'رفع' }))

    await waitFor(() => expect(upload).toHaveBeenCalledWith(7, 'الشهادة', file))
  })

  it('is hidden without the documents permission', () => {
    const list = vi.spyOn(employeeDocumentService, 'list')
    const { container } = renderWith(<EmployeeDocumentsPanel employeeId={7} />, ['employees.update'])

    expect(container).toBeEmptyDOMElement()
    expect(list).not.toHaveBeenCalled()
  })
})

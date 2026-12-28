import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { EmployeeFormPage } from './EmployeeFormPage'
import type { Employee } from '../types/hr.types'

const createEmployee = vi.fn()
const updateEmployee = vi.fn()
let currentEmployee: Partial<Employee> | undefined

const titles = [
  { id: 1, code: 'ACC', name: 'محاسب', name_ar: 'محاسب', is_active: true, created_at: '', updated_at: '' },
  { id: 2, code: 'DRIVER', name: 'سائق', name_ar: 'سائق', is_active: true, created_at: '', updated_at: '' },
]

vi.mock('../hooks/useHr', () => ({
  useEmployee: () => ({ data: currentEmployee, isLoading: false }),
  useCreateEmployee: () => ({ mutate: createEmployee, isPending: false }),
  useUpdateEmployee: () => ({ mutate: updateEmployee, isPending: false }),
  useJobTitles: () => ({ data: { data: titles }, isLoading: false }),
}))

vi.mock('./EmployeeAccountSection', () => ({
  NewEmployeeAccountSection: () => null,
  EmployeeAccountPanel: () => null,
}))

vi.mock('@/features/places/hooks/usePlaceOptions', () => ({
  usePlaceOptions: () => ({ data: [{ id: 90, type: 'yard', source_id: 3, city_id: 1, name: 'ساحة جدة' }], isLoading: false }),
}))
vi.mock('./EmployeeServicePanel', () => ({ EmployeeServicePanel: () => null }))
vi.mock('./EmployeeContractsPanel', () => ({ EmployeeContractsPanel: () => null }))
vi.mock('./EmployeeDocumentList', () => ({ EmployeeDocumentList: () => <p>stored-documents</p> }))
vi.mock('@/features/countries/components/CountrySelect', () => ({ CountrySelect: () => null }))

function renderPage(path = '/hr/employees/create') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/hr/employees/create" element={<EmployeeFormPage />} />
        <Route path="/hr/employees/:id/edit" element={<EmployeeFormPage />} />
      </Routes>
    </MemoryRouter>
  )
}

function titleSelect(): HTMLSelectElement {
  return screen.getByRole('option', { name: 'سائق' }).closest('select') as HTMLSelectElement
}

function compensationSelect(): HTMLSelectElement {
  return screen.getByRole('option', { name: 'راتب + رد سائق' }).closest('select') as HTMLSelectElement
}

describe('EmployeeFormPage', () => {
  beforeEach(() => {
    currentEmployee = undefined
    createEmployee.mockReset()
    updateEmployee.mockReset()
  })

  it('shows the compensation section only after picking the driver job title', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.queryAllByText('طريقة الحساب')).toHaveLength(0)

    await user.selectOptions(titleSelect(), '2')
    expect(screen.getAllByText('طريقة الحساب').length).toBeGreaterThan(0)
    // Two choices only: salary, or salary + رد سائق.
    expect(Array.from(compensationSelect().options).map((o) => o.value)).toEqual(['', 'salary', 'salary_and_trip_allowance'])

    await user.selectOptions(titleSelect(), '1')
    expect(screen.queryAllByText('طريقة الحساب')).toHaveLength(0)
  })

  it('edits a driver on the employee form: compensation shown, job title locked', () => {
    currentEmployee = {
      id: 7,
      name_ar: 'محمد السائق',
      phone: '0551234567',
      job_title_id: 2,
      hire_date: '2025-01-01',
      iqama_number: '2111111111',
      iqama_expiry_date: '2027-01-01',
      status: 'active',
      is_driver: true,
      driver: { id: 3, driver_code: 'EMP-0007', compensation_type: 'salary_and_trip_allowance', alternative_phone: null, email: null },
    }
    renderPage('/hr/employees/7/edit')

    expect(titleSelect()).toBeDisabled()
    expect(titleSelect().value).toBe('2')
    expect(compensationSelect().value).toBe('salary_and_trip_allowance')
  })

  it('an existing employee can be turned into a driver', async () => {
    const user = userEvent.setup()
    currentEmployee = {
      id: 8,
      name_ar: 'سارة',
      phone: '0500000000',
      job_title_id: 1,
      hire_date: '2024-05-01',
      iqama_number: '2123456789',
      iqama_expiry_date: '2027-01-01',
      status: 'active',
      is_driver: false,
      driver: null,
    }
    renderPage('/hr/employees/8/edit')

    expect(titleSelect()).not.toBeDisabled()
    expect(screen.queryAllByText('طريقة الحساب')).toHaveLength(0)

    await user.selectOptions(titleSelect(), '2')
    await user.selectOptions(compensationSelect(), 'salary')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateEmployee).toHaveBeenCalledTimes(1)
    expect(updateEmployee.mock.calls[0][0]).toMatchObject({
      id: 8,
      data: { job_title_id: 2, compensation_type: 'salary' },
    })
  })

  it('saves passport and insurance data with a new copy; the stored copy is listed', async () => {
    const user = userEvent.setup()
    currentEmployee = {
      id: 9,
      name_ar: 'أحمد',
      phone: '0500000001',
      job_title_id: 1,
      hire_date: '2024-05-01',
      iqama_number: '2123456780',
      iqama_expiry_date: '2027-01-01',
      iqama_file_name: 'iqama.jpg',
      status: 'active',
      is_driver: false,
      driver: null,
    }
    const { container } = renderPage('/hr/employees/9/edit')

    expect(screen.getByText('iqama.jpg')).toBeInTheDocument()

    // One card open at a time: the iqama starts open; opening the passport closes it.
    const header = (title: string) => screen.getByRole('button', { name: new RegExp(title) })
    const body = (kind: string) => container.querySelector(`#paper-${kind}`) as HTMLElement
    expect(header('الهوية / الإقامة')).toHaveAttribute('aria-expanded', 'true')
    expect(body('passport')).not.toBeVisible()
    await user.click(header('الجواز'))
    expect(body('passport')).toBeVisible()
    expect(body('iqama')).not.toBeVisible()
    expect(header('الهوية / الإقامة')).toHaveAttribute('aria-expanded', 'false')

    const textbox = (label: string) =>
      screen.getByText(label).closest('div')?.querySelector('input') as HTMLInputElement
    await user.type(textbox('رقم الجواز'), 'A1234567')
    await user.type(textbox('تاريخ انتهاء الجواز'), '30/06/2030')
    const passportCopy = new File(['pdf'], 'passport.pdf', { type: 'application/pdf' })
    await user.upload(container.querySelector('#passport_file') as HTMLInputElement, passportCopy)

    await user.click(header('التأمين الطبي'))
    expect(body('passport')).not.toBeVisible()
    // Closed cards keep what was typed in them.
    expect(textbox('رقم الجواز').value).toBe('A1234567')
    await user.type(textbox('رقم التأمين الطبي'), 'MI-99')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    const data = updateEmployee.mock.calls[0][0].data
    expect(data).toMatchObject({
      passport_number: 'A1234567',
      passport_expiry_date: '2030-06-30',
      medical_insurance_number: 'MI-99',
      medical_insurance_expiry_date: null,
      passport_file: passportCopy,
    })
    // An untouched copy is not re-sent.
    expect(data).not.toHaveProperty('iqama_file')
  })

  it('adds more named files in the fourth card; each row needs a name and a file', async () => {
    seedAuthUser({ permissions: ['employees.documents'] })
    const user = userEvent.setup()
    currentEmployee = {
      id: 11,
      name_ar: 'منى',
      phone: '0500000003',
      job_title_id: 1,
      hire_date: '2024-05-01',
      iqama_number: '2123456781',
      iqama_expiry_date: '2027-01-01',
      status: 'active',
      is_driver: false,
      driver: null,
    }
    const { container } = renderPage('/hr/employees/11/edit')

    await user.click(screen.getByRole('button', { name: /مستندات إضافية/ }))
    expect(container.querySelector('#paper-iqama')).not.toBeVisible()
    // Editing also lists the files already saved.
    expect(screen.getByText('stored-documents')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'إضافة ملف' }))
    await user.click(screen.getByRole('button', { name: 'إضافة ملف' }))
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    expect(updateEmployee).not.toHaveBeenCalled()
    expect(screen.getAllByText('اكتب اسم المستند')).toHaveLength(2)

    // The second row is dropped; the first gets a name and a file.
    await user.click(screen.getAllByRole('button', { name: 'إزالة الملف' })[1])
    const cert = new File(['pdf'], 'cert.pdf', { type: 'application/pdf' })
    await user.type(screen.getByLabelText(/اسم المستند/), 'شهادة الخبرة')
    await user.upload(container.querySelector('[id="documents.0.file"]') as HTMLInputElement, cert)
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))

    expect(updateEmployee).toHaveBeenCalledTimes(1)
    expect(updateEmployee.mock.calls[0][0].data.documents).toEqual([{ name: 'شهادة الخبرة', file: cert }])
  })

  it('hides the extra documents card without the documents permission', () => {
    seedAuthUser({ permissions: [] })
    renderPage()

    expect(screen.queryByRole('button', { name: /مستندات إضافية/ })).not.toBeInTheDocument()
  })

  it('a missing required iqama field reopens the iqama card on save', async () => {
    const user = userEvent.setup()
    currentEmployee = {
      id: 10,
      name_ar: 'خالد',
      phone: '0500000002',
      job_title_id: 1,
      hire_date: '2024-05-01',
      iqama_number: '',
      iqama_expiry_date: '2027-01-01',
      status: 'active',
      is_driver: false,
      driver: null,
    }
    const { container } = renderPage('/hr/employees/10/edit')

    await user.click(screen.getByRole('button', { name: /الجواز/ }))
    expect(container.querySelector('#paper-iqama')).not.toBeVisible()

    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    expect(updateEmployee).not.toHaveBeenCalled()
    expect(container.querySelector('#paper-iqama')).toBeVisible()
    expect(container.querySelector('#paper-passport')).not.toBeVisible()
  })

  it('puts an employee on a yard, but not a driver', async () => {
    const user = userEvent.setup()
    currentEmployee = { id: 5, name_ar: 'عامل', phone: '05', job_title_id: 1, hire_date: '2026-01-01', iqama_number: '1', iqama_expiry_date: '2030-01-01', iqama_file_name: 'a.pdf', status: 'active', yard_id: null }
    renderPage('/hr/employees/5/edit')
    await user.selectOptions(screen.getByLabelText('يعمل في'), 'ساحة جدة')
    await user.click(screen.getByRole('button', { name: 'حفظ التعديلات' }))
    await vi.waitFor(() => expect(updateEmployee).toHaveBeenCalled())
    expect(updateEmployee.mock.calls[0][0].data.yard_id).toBe(3)

    await user.selectOptions(titleSelect(), '2')
    expect(screen.queryByLabelText('يعمل في')).not.toBeInTheDocument()
  })
})

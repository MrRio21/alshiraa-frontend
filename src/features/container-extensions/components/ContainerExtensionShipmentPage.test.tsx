import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import ContainerExtensionShipmentPage from './ContainerExtensionShipmentPage'
import { extensionContainer, extensionRequest, shipmentDetails } from '../test/fixtures'

const markRequested = vi.fn()
const createRequest = vi.fn()
const uploadInvoice = vi.fn()
const confirmEmptyReturn = vi.fn()

vi.mock('@/features/shipments/components/activity/ShipmentActivityTimeline', () => ({
  ShipmentActivityTimeline: () => <div>activity</div>,
}))

vi.mock('../hooks/useContainerExtensions', () => ({
  useContainerExtensionShipment: () => ({
    data: shipmentDetails({
      containers: [
        extensionContainer({ id: 21, container_number: 'MSCU1234567', return_due_date: '2026-09-22' }),
        extensionContainer({ id: 23, container_number: 'MSCU5555555', return_due_date: '2026-09-24' }),
        extensionContainer({
          id: 22,
          container_number: 'MSCU7654321',
          return_due_date: '2026-10-01',
          empty_returned: true,
          empty_returned_on: '2026-09-20',
          empty_returned_by: { id: 3, name: 'سالم' },
          return_confirmation: {
            id: 91,
            returned_on: '2026-09-20',
            file: { download_url: '/api/v1/shipment-containers/22/empty-return/file' },
          },
        }),
      ],
      extension_requests: [
        extensionRequest({
          status: 'new',
          created_at: '2026-09-22T14:00:00.000000Z',
          requested_at: '2026-09-22T14:00:00.000000Z',
          requested_by: { id: 1, name: 'موظف' },
          confirmations: [
            {
              id: 71,
              confirmed_until: '2026-10-12',
              confirmed_by: { id: 2, name: 'مندوب' },
              created_at: '2026-09-22T14:00:00.000000Z',
              file: { download_url: '/api/v1/container-extension-requests/31/confirmations/71/file' },
            },
            {
              id: 72,
              confirmed_until: '2026-10-20',
              confirmed_by: { id: 2, name: 'مندوب' },
              created_at: '2026-09-19T10:00:00.000Z',
              file: { download_url: '/api/v1/container-extension-requests/31/confirmations/72/file' },
            },
          ],
          invoices: [
            {
              id: 81,
              original_name: 'inv-1.pdf',
              amount: 120,
              payment_responsibility: 'company',
              payment_status: 'payment_requested',
              payment_request: { id: 5, status: 'pending' },
              created_at: '2026-09-22T14:00:00.000000Z',
              download_url: '/api/v1/container-extension-requests/31/invoices/81/file',
            },
            {
              id: 82,
              original_name: 'inv-2.pdf',
              payment_responsibility: 'client',
              payment_status: 'pending',
              download_url: '/api/v1/container-extension-requests/31/invoices/82/file',
            },
          ],
        }),
        extensionRequest({
          id: 32,
          status: 'requested',
          containers: [
            {
              id: 51,
              shipment_container_id: 21,
              container_number: 'MSCU-PENDING',
              item_status: 'pending',
              return_due_date: '2026-09-22',
            },
            {
              id: 52,
              shipment_container_id: 23,
              container_number: 'MSCU-CONFIRMED',
              item_status: 'confirmed',
              confirmed_until: '2026-10-15',
              confirmation_id: 71,
            },
          ],
        }),
      ],
    }),
    isLoading: false,
    isError: false,
    error: null,
  }),
  useCreateExtensionRequest: () => ({ mutate: createRequest, isPending: false }),
  useMarkExtensionRequested: () => ({ mutate: markRequested, isPending: false }),
  useConfirmExtension: () => ({ mutate: vi.fn(), isPending: false }),
  useUploadExtensionInvoice: () => ({ mutate: uploadInvoice, isPending: false }),
  useConfirmEmptyReturn: () => ({ mutate: confirmEmptyReturn, isPending: false }),
}))

function renderPage(permissions: string[]) {
  seedAuthUser({ roles: ['employee'], permissions })
  return render(
    <MemoryRouter initialEntries={['/container-extensions/shipments/11']}>
      <Routes>
        <Route path="/container-extensions/shipments/:shipmentId" element={<ContainerExtensionShipmentPage />} />
      </Routes>
    </MemoryRouter>
  )
}

const ALL_PERMISSIONS = [
  'container-extensions.show',
  'container-extensions.store',
  'container-extensions.update',
  'container-extensions.confirm',
  'container-extensions.invoices.store',
  'container-extensions.empty-return',
]

describe('container extension shipment details', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders containers with individual deadlines and empty-return distinction', () => {
    renderPage(ALL_PERMISSIONS)
    expect(screen.getByText('MSCU1234567')).toBeInTheDocument()
    expect(screen.getByText(/موعد الرجوع: 22 سبتمبر/)).toBeInTheDocument()
    expect(screen.getByText('MSCU7654321')).toBeInTheDocument()
    expect(screen.getAllByText('تم رجوع الحاوية').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'عرض إثبات الرجوع' })).toBeInTheDocument()
    expect(screen.getAllByText(/تم التسليم للعميل — رجوع الحاوية ما زال مفتوحًا/).length).toBeGreaterThan(0)
  })

  it('lets the employee select one or multiple eligible containers', async () => {
    const user = userEvent.setup()
    renderPage(ALL_PERMISSIONS)
    const boxes = screen.getAllByRole('checkbox')
    expect(boxes.length).toBeGreaterThanOrEqual(2)
    await user.click(boxes[0])
    await user.click(boxes[1])
    expect(boxes[0]).toBeChecked()
    expect(boxes[1]).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'طلب تمديد' }))
    expect(screen.getByText('الحاويات المحددة')).toBeInTheDocument()
    expect(screen.getByText(/لا يغيّر موعد الرجوع المعتمد/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('التمديد المطلوب حتى'), { target: { value: '2026-10-20' } })
    await user.click(screen.getByRole('button', { name: 'إرسال الطلب' }))
    expect(createRequest).toHaveBeenCalledWith(
      expect.objectContaining({ container_ids: [21, 23], requested_until: '2026-10-20' }),
      expect.anything()
    )
  })

  it('can request an extension for a single selected container', async () => {
    const user = userEvent.setup()
    renderPage(ALL_PERMISSIONS)
    await user.click(screen.getAllByRole('checkbox')[0])
    await user.click(screen.getByRole('button', { name: 'طلب تمديد' }))
    fireEvent.change(screen.getByLabelText('التمديد المطلوب حتى'), { target: { value: '2026-10-15' } })
    await user.click(screen.getByRole('button', { name: 'إرسال الطلب' }))
    expect(createRequest).toHaveBeenCalledWith(
      expect.objectContaining({ container_ids: [21], requested_until: '2026-10-15' }),
      expect.anything()
    )
  })

  it('shows new request status and mark-requested action', async () => {
    const user = userEvent.setup()
    renderPage(ALL_PERMISSIONS)
    expect(screen.getByText('طلب جديد')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'تم طلب التمديد' }))
    expect(markRequested).toHaveBeenCalledWith(31)
  })

  it('renders confirmation history, invoices, and payment states without finance actions', () => {
    renderPage(ALL_PERMISSIONS)
    expect(screen.getAllByText('عرض التأكيد')).toHaveLength(2)
    expect(screen.getByText('inv-1.pdf')).toBeInTheDocument()
    expect(screen.getByText('inv-2.pdf')).toBeInTheDocument()
    expect(screen.getByText('طلب السداد تم إنشاؤه')).toBeInTheDocument()
    expect(screen.getByText('السداد على العميل')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'سداد' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تأكيد السداد' })).not.toBeInTheDocument()
  })

  it('displays request, agent confirmation, and invoice timestamps in Asia/Riyadh', () => {
    renderPage(ALL_PERMISSIONS)
    expect(screen.getAllByText(/22 سبتمبر 17:00/).length).toBeGreaterThanOrEqual(3)
  })

  it('hides actions the user cannot use', () => {
    renderPage(['container-extensions.show'])
    expect(screen.queryByRole('button', { name: 'طلب تمديد' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تم طلب التمديد' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تأكيد التمديد' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إرفاق فاتورة تمديد' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تأكيد رجوع الحاوية' })).not.toBeInTheDocument()
  })

  it('uses secure download URLs for confirmation, invoice, and empty-return proof', () => {
    renderPage(ALL_PERMISSIONS)
    expect(screen.getAllByRole('button', { name: 'عرض التأكيد' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'تنزيل الفاتورة' })).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'عرض إثبات الرجوع' })).toBeInTheDocument()
  })

  it('opens the empty-return form without treating it as customer delivery', async () => {
    const user = userEvent.setup()
    renderPage(ALL_PERMISSIONS)
    await user.click(screen.getAllByRole('button', { name: 'تأكيد رجوع الحاوية' })[0])
    expect(screen.getByText('تاريخ الرجوع الفعلي')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'تأكيد الرجوع' }))
    expect(confirmEmptyReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        containerId: 21,
        payload: expect.objectContaining({ returned_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) }),
      }),
      expect.anything()
    )
  })

  it('opens invoice upload without charge type or container selection', async () => {
    const user = userEvent.setup()
    renderPage(ALL_PERMISSIONS)
    await user.click(screen.getAllByRole('button', { name: 'إرفاق فاتورة تمديد' })[0])
    expect(screen.getByText('ملف الفاتورة')).toBeInTheDocument()
    expect(screen.queryByText('نوع الرسوم')).not.toBeInTheDocument()
    expect(screen.queryByText('اختر الحاويات للفاتورة')).not.toBeInTheDocument()
    const file = new File(['invoice'], 'ext-inv.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByLabelText('ملف الفاتورة'), file)
    await user.click(screen.getByRole('button', { name: 'رفع الفاتورة' }))
    expect(uploadInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: 31,
        payload: expect.objectContaining({ invoice_file: file }),
      }),
      expect.anything()
    )
  })

  it('keeps a partially confirmed request waiting on remaining containers', () => {
    renderPage(ALL_PERMISSIONS)
    expect(screen.getByText('ما زالت هناك حاويات بانتظار التأكيد')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تأكيد التمديد' })).toBeInTheDocument()
  })
})

import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render as rtlRender, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shipmentDocumentService } from '@/features/shipments/api/clearanceWorkflowServices'
import { shipmentKeys } from '@/lib/query-keys'
import { seedAuthUser } from '@/test/authFixtures'
import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import { ContainerPortAppointmentCard } from './ContainerPortAppointmentCard'

const documentsState: { current: ShipmentDocument[] } = { current: [] }

// isolate: false — seed the query cache and spy on the service.
function render(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  })
  client.setQueryData(shipmentKeys.documents(5), { data: documentsState.current })
  client.setQueryData(['document-types', 'transport-attachments'], {
    shipment: [],
    container: [],
    other: null,
    portAppointment: { id: 50, code: 'fasah_appointment', name_ar: 'موعد فسح', name_en: 'Fasah Appointment' },
  })
  return rtlRender(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

function appointmentFile(id: number, containerId: number): ShipmentDocument {
  return {
    id,
    shipment_id: 5,
    shipment_container_id: containerId,
    document_type_id: 50,
    document_type: { id: 50, code: 'fasah_appointment', name_ar: 'موعد فسح', name_en: 'Fasah' } as ShipmentDocument['document_type'],
    title: null,
    file_path: 'x',
    file_url: null,
    original_name: `appointment-${id}.pdf`,
    mime_type: 'application/pdf',
    file_size: 1,
    is_client_visible: false,
    uploaded_by: 1,
    created_at: '',
    updated_at: '',
  }
}

describe('ContainerPortAppointmentCard', () => {
  beforeEach(() => {
    documentsState.current = []
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the appointment time and uploads its file for this container', async () => {
    seedAuthUser({ roles: ['transport'], permissions: ['documents.index', 'documents.show', 'documents.store'] })
    const upload = vi.spyOn(shipmentDocumentService, 'upload').mockResolvedValue(appointmentFile(9, 11))
    const user = userEvent.setup()
    render(
      <ContainerPortAppointmentCard shipmentId={5} shipmentContainerId={11} appointmentAt="2026-12-01T09:30:00+03:00" />
    )

    expect(screen.getByTestId('dispatch-port-appointment')).toHaveTextContent('موعد الميناء')
    expect(screen.getByTestId('dispatch-port-appointment')).toHaveAttribute('data-state', 'missing')

    const file = new File(['x'], 'appointment.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByTestId('dispatch-port-appointment-upload'), file)

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1))
    expect(upload.mock.calls[0][0]).toBe(5)
    expect(upload.mock.calls[0][1]).toMatchObject({ document_type_id: 50, shipment_container_id: 11, file })
  })

  it('shows the attached file with replace, and only this container’s file', () => {
    seedAuthUser({
      roles: ['transport'],
      permissions: ['documents.index', 'documents.show', 'documents.store', 'documents.update'],
    })
    documentsState.current = [appointmentFile(9, 11), appointmentFile(10, 99)]
    render(<ContainerPortAppointmentCard shipmentId={5} shipmentContainerId={11} appointmentAt={null} />)

    const card = screen.getByTestId('dispatch-port-appointment')
    expect(within(card).getByText('appointment-9.pdf')).toBeInTheDocument()
    expect(within(card).queryByText('appointment-10.pdf')).not.toBeInTheDocument()
    expect(screen.getByTestId('dispatch-port-appointment-replace-9')).toBeInTheDocument()
    expect(screen.queryByTestId('dispatch-port-appointment-upload')).not.toBeInTheDocument()
    // The file is the appointment: attached state, even with no recorded time.
    expect(card).toHaveAttribute('data-state', 'attached')
    expect(screen.getByTestId('dispatch-port-appointment-at')).toHaveTextContent('تم إرفاق الموعد')
    expect(card).not.toHaveTextContent('لم يُرفق الموعد')
  })

  it('shows the missing state when no file is attached', () => {
    seedAuthUser({ roles: ['transport'], permissions: ['documents.index', 'documents.show'] })
    render(<ContainerPortAppointmentCard shipmentId={5} shipmentContainerId={11} />)
    expect(screen.getByTestId('dispatch-port-appointment')).toHaveAttribute('data-state', 'missing')
    expect(screen.getByTestId('dispatch-port-appointment-at')).toHaveTextContent('لم يُرفق الموعد')
  })

  it('hides the upload button without documents.store', () => {
    seedAuthUser({ roles: ['transport'], permissions: ['documents.index', 'documents.show'] })
    render(<ContainerPortAppointmentCard shipmentId={5} shipmentContainerId={11} />)
    expect(screen.queryByTestId('dispatch-port-appointment-upload')).not.toBeInTheDocument()
  })
})

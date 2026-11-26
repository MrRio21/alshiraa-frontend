import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render as rtlRender, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { shipmentKeys } from '@/lib/query-keys'
import { seedAuthUser } from '@/test/authFixtures'
import type { ShipmentDocument } from '@/features/shipments/types/clearanceWorkflow.type'
import { ContainerDispatchDocuments } from './ContainerDispatchDocuments'

const documentsState: { current: ShipmentDocument[] } = { current: [] }

// The suite runs with isolate: false, so module mocks are unreliable here —
// seed the shipment documents query cache instead.
function render(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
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

function doc(
  id: number,
  code: string,
  nameAr: string,
  overrides: Partial<ShipmentDocument> = {}
): ShipmentDocument {
  return {
    id,
    shipment_id: 5,
    shipment_container_id: null,
    document_type_id: id,
    document_type: { id, code, name_ar: nameAr, name_en: nameAr } as ShipmentDocument['document_type'],
    title: null,
    file_path: `docs/${id}.pdf`,
    file_url: null,
    original_name: `file-${id}.pdf`,
    mime_type: 'application/pdf',
    file_size: 100,
    is_client_visible: false,
    uploaded_by: 1,
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

describe('ContainerDispatchDocuments', () => {
  beforeEach(() => {
    seedAuthUser({ roles: ['transport'], permissions: ['documents.index', 'documents.show'] })
    documentsState.current = []
  })

  it('shows the declaration, this container POD, the exit permit and other files', () => {
    documentsState.current = [
      doc(1, 'customs_declaration', 'البيان الجمركي'),
      doc(2, 'exit_permit', 'تصريح الخروج'),
      doc(3, 'client_pod', 'POD العميل', { shipment_container_id: 11 }),
      doc(4, 'client_pod', 'POD العميل', { shipment_container_id: 99 }),
      doc(5, 'other_attachment', 'مرفق آخر', { title: 'صورة الختم', shipment_container_id: 11 }),
      doc(6, 'transport_order', 'أمر النقل'),
    ]
    render(<ContainerDispatchDocuments shipmentId={5} shipmentContainerId={11} />)

    expect(within(screen.getByTestId('dispatch-document-slot-customs_declaration')).getByText('file-1.pdf')).toBeInTheDocument()
    expect(within(screen.getByTestId('dispatch-document-slot-exit_permit')).getByText('file-2.pdf')).toBeInTheDocument()
    const pod = screen.getByTestId('dispatch-document-slot-client_pod')
    expect(within(pod).getByText('file-3.pdf')).toBeInTheDocument()
    expect(screen.queryByText('file-4.pdf')).not.toBeInTheDocument()
    expect(screen.getByText('صورة الختم')).toBeInTheDocument()
    expect(screen.getByText('أمر النقل')).toBeInTheDocument()
  })

  it('marks missing key documents as not attached', () => {
    render(<ContainerDispatchDocuments shipmentId={5} shipmentContainerId={11} />)
    expect(screen.getByTestId('dispatch-document-slot-exit_permit')).toHaveTextContent('غير مرفق')
    expect(screen.getByTestId('dispatch-document-slot-client_pod')).toHaveTextContent('غير مرفق')
  })

  it('renders nothing without the documents permission', () => {
    seedAuthUser({ roles: ['transport'], permissions: [] })
    const { container } = render(<ContainerDispatchDocuments shipmentId={5} shipmentContainerId={11} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('leaves the port appointment file out of the list — it has its own card', () => {
    documentsState.current = [doc(9, 'fasah_appointment', 'موعد فسح', { shipment_container_id: 11 })]
    render(<ContainerDispatchDocuments shipmentId={5} shipmentContainerId={11} />)
    expect(screen.queryByText('file-9.pdf')).not.toBeInTheDocument()
    expect(screen.queryByTestId('dispatch-document-slot-fasah_appointment')).not.toBeInTheDocument()
  })
})

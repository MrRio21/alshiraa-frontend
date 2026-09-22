import type {
  ContainerExtensionContainer,
  ContainerExtensionRequest,
  ContainerExtensionShipmentDetails,
  ContainerExtensionWorkspaceResponse,
  ContainerExtensionWorkspaceShipment,
} from '../types/containerExtension.type'

export function workspaceShipment(
  overrides: Partial<ContainerExtensionWorkspaceShipment> = {}
): ContainerExtensionWorkspaceShipment {
  return {
    id: 11,
    transaction_number: 'TX-100',
    bl_number: 'BL-900',
    client: { id: 4, name: 'شركة النور', name_ar: 'شركة النور' },
    assigned_representative: { id: 9, name: 'خالد المندوب', name_ar: 'خالد المندوب' },
    container_count: 2,
    nearest_return_deadline: '2026-09-22',
    due_within_3_days_count: 1,
    overdue_containers_count: 0,
    new_extension_requests_count: 0,
    requested_extension_requests_count: 0,
    pending_extension_payment_count: 0,
    current_stage: 'follow_up',
    transport: { required: true, label: 'مطلوب', latest_order_status: 'completed' },
    containers: [
      extensionContainer(),
      extensionContainer({
        id: 22,
        container_number: 'MSCU7654321',
        return_due_date: '2026-09-25',
      }),
    ],
    ...overrides,
  }
}

export function workspaceResponse(
  overrides: Partial<ContainerExtensionWorkspaceResponse> = {}
): ContainerExtensionWorkspaceResponse {
  const shipment = workspaceShipment()
  return {
    urgent: {
      counts: {
        shipments: 1,
        overdue_containers: 3,
        due_within_3_days_containers: 2,
        new_requests: 1,
        requested_awaiting_confirmation: 4,
        pending_extension_payments: 2,
      },
      shipments: [workspaceShipment({ overdue_containers_count: 3, nearest_return_deadline: '2026-09-10' })],
    },
    shipments: {
      items: [shipment],
      pagination: {
        total: 1,
        per_page: 20,
        current_page: 1,
        last_page: 1,
        from: 1,
        to: 1,
      },
    },
    ...overrides,
  }
}

export function extensionContainer(
  overrides: Partial<ContainerExtensionContainer> = {}
): ContainerExtensionContainer {
  return {
    id: 21,
    container_number: 'MSCU1234567',
    return_due_date: '2026-09-22',
    current_status: 'with_customer',
    empty_returned: false,
    has_unresolved_extension_request: false,
    ...overrides,
  }
}

export function extensionRequest(
  overrides: Partial<ContainerExtensionRequest> = {}
): ContainerExtensionRequest {
  return {
    id: 31,
    shipment_id: 11,
    status: 'new',
    requested_until: '2026-10-15',
    notes: 'طلب تجريبي',
    created_by: { id: 1, name: 'موظف' },
    created_at: '2026-09-21T10:00:00.000Z',
    containers: [
      {
        id: 41,
        shipment_container_id: 21,
        container_number: 'MSCU1234567',
        item_status: 'pending',
        return_due_date: '2026-09-22',
      },
    ],
    confirmations: [],
    invoices: [],
    ...overrides,
  }
}

export function shipmentDetails(
  overrides: Partial<ContainerExtensionShipmentDetails> = {}
): ContainerExtensionShipmentDetails {
  return {
    shipment: {
      id: 11,
      transaction_number: 'TX-100',
      bl_number: 'BL-900',
      current_stage: 'follow_up',
      client: { id: 4, name: 'شركة النور' },
      assigned_representative: { id: 9, name: 'خالد المندوب', name_ar: 'خالد المندوب' },
      transport: { required: true, label: 'مطلوب', latest_order_status: 'completed' },
    },
    containers: [
      extensionContainer(),
      extensionContainer({
        id: 22,
        container_number: 'MSCU7654321',
        return_due_date: '2026-09-25',
      }),
    ],
    extension_requests: [extensionRequest()],
    ...overrides,
  }
}

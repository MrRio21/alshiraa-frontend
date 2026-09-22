import { afterEach, describe, expect, it, vi } from 'vitest'
import { axiosInstance } from '@/lib/axios'
import { containerExtensionService } from './containerExtensionService'
import {
  normalizeShipmentDetails,
  normalizeWorkspaceResponse,
  workspaceQueryParams,
} from '../utils/apiResponse'
import { workspaceResponse } from '../test/fixtures'

describe('containerExtensionService', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends workspace filters as server-side query params', async () => {
    const get = vi.spyOn(axiosInstance, 'get').mockResolvedValue({
      data: { urgent: { counts: {}, shipments: [] }, shipments: { items: [], pagination: {} } },
    })

    await containerExtensionService.workspace({
      page: 2,
      search: 'TX',
      transaction_number: 'TX-1',
      bl_number: 'BL-9',
      container_number: 'MSCU',
      urgent_only: true,
      extension_request_status: 'requested',
    })

    expect(get).toHaveBeenCalledWith(
      '/container-extensions/workspace',
      expect.objectContaining({
        params: {
          page: 2,
          search: 'TX',
          transaction_number: 'TX-1',
          bl_number: 'BL-9',
          container_number: 'MSCU',
          urgent_only: 1,
          extension_request_status: 'requested',
        },
        timeout: 60_000,
      })
    )
  })

  it('omits empty workspace filters so Laravel validation is not tripped', () => {
    expect(
      workspaceQueryParams({
        page: 1,
        per_page: 20,
        search: '',
        transaction_number: '',
        bl_number: '',
        container_number: '',
        urgent_only: false,
        extension_request_status: '',
      })
    ).toEqual({ page: 1, per_page: 20 })
  })

  it('unwraps nested containers on workspace shipments', () => {
    const normalized = normalizeWorkspaceResponse({
      urgent: { counts: {}, shipments: [] },
      shipments: {
        items: [
          {
            id: 11,
            transaction_number: 'TX-100',
            containers: { data: [{ id: 21, container_number: 'MSCU1', return_due_date: '2026-09-22' }] },
          },
        ],
        pagination: { total: 1, per_page: 20, current_page: 1, last_page: 1 },
      },
    })

    expect(normalized.shipments.items[0]?.containers).toEqual([
      { id: 21, container_number: 'MSCU1', return_due_date: '2026-09-22' },
    ])
  })

  it('normalizes wrapped workspace payloads into items/pagination', () => {
    const normalized = normalizeWorkspaceResponse({
      data: {
        urgent: {
          counts: { overdue_containers: 3, due_within_3_days_containers: 2 },
          shipments: { data: [{ id: 11, transaction_number: 'TX-100' }] },
        },
        shipments: {
          items: { data: [{ id: 11, transaction_number: 'TX-100' }] },
          pagination: { total: 1, per_page: 20, current_page: 1, last_page: 1, from: 1, to: 1 },
        },
      },
    })

    expect(normalized.urgent.counts.overdue_containers).toBe(3)
    expect(normalized.urgent.shipments).toEqual([{ id: 11, transaction_number: 'TX-100' }])
    expect(normalized.shipments.items).toEqual([{ id: 11, transaction_number: 'TX-100' }])
    expect(normalized.shipments.pagination.total).toBe(1)
  })

  it('keeps the verified workspace envelope intact', () => {
    expect(normalizeWorkspaceResponse(workspaceResponse()).shipments.items[0]?.id).toBe(11)
  })

  it('unwraps nested shipment-detail resource collections', () => {
    const details = normalizeShipmentDetails({
      data: {
        shipment: { id: 11, transaction_number: 'TX-100' },
        containers: { data: [{ id: 21, container_number: 'MSCU1', empty_returned: false }] },
        extension_requests: { data: [{ id: 31, shipment_id: 11, status: 'new' }] },
      },
    })

    expect(details.shipment.id).toBe(11)
    expect(details.containers).toHaveLength(1)
    expect(details.extension_requests[0]?.status).toBe('new')
  })

  it('uses the verified backend download paths', () => {
    expect(containerExtensionService.confirmationFileUrl(31, 71)).toBe(
      '/container-extension-requests/31/confirmations/71/file'
    )
    expect(containerExtensionService.invoiceFileUrl(31, 81)).toBe(
      '/container-extension-requests/31/invoices/81/file'
    )
    expect(containerExtensionService.emptyReturnFileUrl(21)).toBe(
      '/shipment-containers/21/empty-return/file'
    )
  })
})

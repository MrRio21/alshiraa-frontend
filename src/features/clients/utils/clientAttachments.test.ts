import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@/features/auth/types/auth.type'
import {
  CLIENT_ATTACHMENT_MAX_BYTES,
  CLIENT_ATTACHMENT_PERMISSIONS,
  canAccessShipmentClientAttachments,
  canDestroyClientAttachments,
  canStoreClientAttachments,
  canViewClientAttachments,
  clientAttachmentFilePath,
  clientAttachmentPath,
  clientAttachmentsPath,
  normalizeClientAttachment,
  shipmentClientAttachmentFilePath,
  shipmentClientAttachmentPath,
  shipmentClientAttachmentsPath,
  toDateInputValue,
} from './clientAttachments'

function user(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 1,
    name: 'Test',
    email: 'test@example.com',
    status: 1,
    status_label: 'active',
    roles: ['employee'],
    permissions: [],
    ...overrides,
  }
}

describe('client attachment permissions', () => {
  it('hides attachments from client-role users', () => {
    const client = user({ roles: ['client'], permissions: ['client-attachments.index'] })
    const hasAny = (perms: string[]) => perms.some((p) => client.permissions.includes(p))
    expect(canViewClientAttachments(client, hasAny)).toBe(false)
    expect(canStoreClientAttachments(client, hasAny)).toBe(false)
    expect(canDestroyClientAttachments(client, hasAny)).toBe(false)
    expect(canAccessShipmentClientAttachments(client)).toBe(false)
  })

  it('allows internal users with store/destroy permissions', () => {
    const manager = user({
      roles: ['manager'],
      permissions: ['client-attachments.store', 'client-attachments.destroy'],
    })
    const hasAny = (perms: string[]) => perms.some((p) => manager.permissions.includes(p))
    expect(canStoreClientAttachments(manager, hasAny)).toBe(true)
    expect(canDestroyClientAttachments(manager, hasAny)).toBe(true)
    expect(canAccessShipmentClientAttachments(manager)).toBe(true)
  })

  it('does not accept dotted fallback permission names', () => {
    const admin = user({
      roles: ['admin'],
      permissions: ['clients.attachments.store', 'clients.attachments.destroy'],
    })
    const hasAny = (perms: string[]) => perms.some((p) => admin.permissions.includes(p))
    expect(canStoreClientAttachments(admin, hasAny)).toBe(false)
    expect(canDestroyClientAttachments(admin, hasAny)).toBe(false)
  })

  it('uses the real Spatie permission names', () => {
    expect(CLIENT_ATTACHMENT_PERMISSIONS).toEqual({
      index: 'client-attachments.index',
      store: 'client-attachments.store',
      show: 'client-attachments.show',
      destroy: 'client-attachments.destroy',
    })
  })
})

describe('normalizeClientAttachment', () => {
  it('uses title, original_name, and uploaded_by_name', () => {
    const row = normalizeClientAttachment({
      id: 9,
      client_id: 12,
      title: 'التفويض',
      original_name: 'wakala.pdf',
      mime_type: 'application/pdf',
      file_size: 1024,
      uploaded_by: 2,
      uploaded_by_name: 'Sara',
      created_at: '2026-09-01T10:00:00Z',
      updated_at: '2026-09-01T10:00:00Z',
    })
    expect(row.title).toBe('التفويض')
    expect(row.originalFilename).toBe('wakala.pdf')
    expect(row.uploadedBy).toBe('Sara')
    expect(row.clientId).toBe(12)
  })

  it('shows em dash when uploaded_by_name is absent on the list resource', () => {
    const row = normalizeClientAttachment({
      id: 3,
      client_id: 8,
      title: 'السجل التجاري',
      original_name: 'cr.pdf',
      mime_type: 'application/pdf',
      file_size: 2048,
      uploaded_by: 4,
      created_at: '2026-01-02',
      updated_at: '2026-01-02',
    })
    expect(row.title).toBe('السجل التجاري')
    expect(row.originalFilename).toBe('cr.pdf')
    expect(row.uploadedBy).toBe('—')
  })
})

describe('client attachment paths', () => {
  it('builds client nested routes', () => {
    expect(clientAttachmentsPath(12)).toBe('/clients/12/attachments')
    expect(clientAttachmentPath(12, 44)).toBe('/clients/12/attachments/44')
    expect(clientAttachmentFilePath(12, 44)).toBe('/clients/12/attachments/44/file')
  })

  it('builds shipment nested routes without falling back to the client path', () => {
    expect(shipmentClientAttachmentsPath(7)).toBe('/shipments/7/client-attachments')
    expect(shipmentClientAttachmentPath(7, 44)).toBe('/shipments/7/client-attachments/44')
    expect(shipmentClientAttachmentFilePath(7, 44)).toBe(
      '/shipments/7/client-attachments/44/file'
    )
  })

  it('matches Backend StoreClientAttachmentRequest max:20480 KB', () => {
    expect(CLIENT_ATTACHMENT_MAX_BYTES).toBe(20480 * 1024)
  })

  it('slices ISO datetimes for date inputs', () => {
    expect(toDateInputValue('2024-05-18T00:00:00.000000Z')).toBe('2024-05-18')
    expect(toDateInputValue(null)).toBe('')
  })
})

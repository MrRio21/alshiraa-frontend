import { describe, expect, it } from 'vitest'
import { normalizePodDeliveryStatus } from '../constants/transportPod.constants'
import { transportPodFormSchema } from '../schemas/transportPod.schema'
import type { TransportPod } from '../types/transportPod.type'
import { podFormToPayload, podToFormDefaults } from './transportPod.helpers'

function makePod(overrides: Partial<TransportPod> = {}): TransportPod {
  return {
    id: 1,
    pod_number: 'POD-1',
    editable: true,
    pdf_generated: false,
    pdf_ready: false,
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

describe('normalizePodDeliveryStatus', () => {
  it('keeps known enum values', () => {
    expect(normalizePodDeliveryStatus('delivered')).toBe('delivered')
    expect(normalizePodDeliveryStatus('partial')).toBe('partial')
    expect(normalizePodDeliveryStatus('rejected')).toBe('rejected')
  })

  it('maps Arabic labels and unknown values to a valid option', () => {
    expect(normalizePodDeliveryStatus('تم التسليم بالكامل')).toBe('delivered')
    expect(normalizePodDeliveryStatus('تسليم جزئي')).toBe('partial')
    expect(normalizePodDeliveryStatus('مرفوض')).toBe('rejected')
    expect(normalizePodDeliveryStatus('تم التسليم بالحاجة')).toBe('delivered')
    expect(normalizePodDeliveryStatus(null)).toBe('delivered')
  })
})

describe('transport POD form payload', () => {
  it('allows empty receiver details', () => {
    const parsed = transportPodFormSchema.safeParse({
      receiver_name: '',
      receiver_phone: '',
      receiver_job_title: '',
      delivered_at: '2026-09-17T02:06',
      delivery_status: 'delivered',
    })

    expect(parsed.success).toBe(true)
    if (!parsed.success) return
    expect(parsed.data.receiver_name).toBeNull()
    expect(podFormToPayload(parsed.data)).not.toHaveProperty('receiver_name')
    expect(podFormToPayload(parsed.data)).not.toHaveProperty('receiver_phone')
    expect(podFormToPayload(parsed.data)).not.toHaveProperty('receiver_job_title')
  })

  it('includes receiver fields only when filled', () => {
    const parsed = transportPodFormSchema.parse({
      receiver_name: 'أحمد',
      receiver_phone: '0556585289',
      delivery_status: 'delivered',
    })

    expect(podFormToPayload(parsed)).toMatchObject({
      receiver_name: 'أحمد',
      receiver_phone: '0556585289',
      delivery_status: 'delivered',
    })
  })

  it('falls back to delivered when the status value is not in the select', () => {
    expect(podToFormDefaults(makePod({ delivery_status: 'تم التسليم بالكامل' })).delivery_status).toBe(
      'delivered'
    )
    expect(transportPodFormSchema.parse({ delivery_status: 'unknown' }).delivery_status).toBe(
      'delivered'
    )
  })
})

import { describe, expect, it } from 'vitest'
import { carrierFormSchema } from './carrier.schema'
import { toCarrierPayload } from '../utils/transportCarrier.helpers'

const validForm = {
  carrier_code: 'CAR-001',
  name_ar: 'شركة النقل',
  name_en: '',
  contact_person_name: '',
  phone: '',
  email: '',
  cr_number: '',
  vat_number: '',
  city_id: null,
  is_active: true,
  supplier_mode: 'none' as const,
  supplier_id: null,
}

describe('carrierFormSchema', () => {
  it('accepts a minimal create payload', () => {
    expect(carrierFormSchema.safeParse(validForm).success).toBe(true)
  })

  it('accepts HTML select is_active values so save is not blocked silently', () => {
    expect(carrierFormSchema.safeParse({ ...validForm, is_active: 'true' }).success).toBe(true)
    expect(carrierFormSchema.safeParse({ ...validForm, is_active: 'false' }).success).toBe(true)
  })

  it('treats blank email as empty instead of invalid', () => {
    expect(carrierFormSchema.safeParse({ ...validForm, email: '   ' }).success).toBe(true)
  })

  it('rejects a partial email that used to fail in the browser only', () => {
    const parsed = carrierFormSchema.safeParse({ ...validForm, email: 'info@' })
    expect(parsed.success).toBe(false)
  })

  it('requires a supplier when linking an existing one', () => {
    const parsed = carrierFormSchema.safeParse({
      ...validForm,
      supplier_mode: 'existing',
      supplier_id: null,
    })
    expect(parsed.success).toBe(false)
  })
})

describe('toCarrierPayload', () => {
  it('omits supplier fields when no link is chosen', () => {
    const parsed = carrierFormSchema.parse(validForm)
    const payload = toCarrierPayload(parsed)
    expect(payload).not.toHaveProperty('supplier_id')
    expect(payload).not.toHaveProperty('create_supplier')
  })

  it('sends create_supplier when asked to create a supplier from carrier data', () => {
    const parsed = carrierFormSchema.parse({ ...validForm, supplier_mode: 'create' })
    expect(toCarrierPayload(parsed)).toMatchObject({ create_supplier: true })
  })

  it('unlinks the supplier on edit when mode is none', () => {
    const parsed = carrierFormSchema.parse(validForm)
    expect(toCarrierPayload(parsed, { unlinkSupplier: true })).toMatchObject({ supplier_id: null })
  })
})

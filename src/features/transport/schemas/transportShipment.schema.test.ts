import { describe, expect, it } from 'vitest'
import { createTransportShipmentSchema } from './transportShipment.schema'
import { commonReturnDate, toCreatePayload, toDateInput } from '../utils/transportShipmentForm.helpers'

const base = {
  client_id: 3,
  sub_client_id: null,
  client_reference_number: 'CUS-1',
  bayan_number: 'BYN-1',
  bl_number: 'MSKU1',
  operation_type: 'import',
  shipment_mode: 'sea',
  cargo_form: 'container',
  shipping_line_id: null,
  port_of_entry_id: null,
  notes: '',
  pickup_place_type: 'city',
  pickup_yard_id: null,
  pickup_city_id: 1,
  pickup_location_url: '',
  delivery_city_id: 2,
  location_url: 'https://maps.example/x',
  recipient_name: '',
  recipient_phone: '0551234567',
  requested_delivery_at: '',
  delivery_notes: '',
  return_due_date: '2026-12-10',
  containers: [{ container_number: 'MSKU1111111', container_size: '40HC', container_type: '', return_due_date: '' }],
}

describe('createTransportShipmentSchema', () => {
  it('accepts the agreed transport data', () => {
    expect(createTransportShipmentSchema.safeParse(base).success).toBe(true)
  })

  it('sends the intake priority and rejects values outside normal/high/urgent', () => {
    expect(toCreatePayload(createTransportShipmentSchema.parse({ ...base, priority: 2 })).priority).toBe(2)
    expect(createTransportShipmentSchema.safeParse({ ...base, priority: 3 }).success).toBe(false)
  })

  it('requires client, BL, delivery city, recipient phone and modes — bayan is optional', () => {
    const result = createTransportShipmentSchema.safeParse({
      ...base,
      client_id: null,
      bayan_number: '',
      bl_number: '',
      shipment_mode: '',
      cargo_form: '',
      delivery_city_id: null,
      recipient_phone: '',
    })
    expect(result.success).toBe(false)
    const paths = result.error!.issues.map((issue) => issue.path.join('.'))
    expect(paths).toEqual(
      expect.arrayContaining(['client_id', 'bl_number', 'shipment_mode', 'cargo_form', 'delivery_city_id', 'recipient_phone'])
    )
    expect(paths).not.toContain('bayan_number')
  })

  it('each pickup type needs its place: port, yard or city', () => {
    const issuePaths = (overrides: Record<string, unknown>) => {
      const result = createTransportShipmentSchema.safeParse({ ...base, ...overrides })
      return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'))
    }
    expect(issuePaths({ pickup_place_type: 'port', port_of_entry_id: null })).toEqual(['port_of_entry_id'])
    expect(issuePaths({ pickup_place_type: 'yard', pickup_yard_id: null })).toEqual(['pickup_yard_id'])
    expect(issuePaths({ pickup_place_type: 'city', pickup_city_id: null })).toEqual(['pickup_city_id'])
    // A port pickup needs no city — it comes from the port.
    expect(issuePaths({ pickup_place_type: 'port', port_of_entry_id: 4, pickup_city_id: null })).toEqual([])
  })

  it('a container with its own yard pickup must name the yard', () => {
    const result = createTransportShipmentSchema.safeParse({
      ...base,
      containers: [{ ...base.containers[0], own_pickup: true, pickup_place_type: 'yard', pickup_yard_id: null }],
    })
    expect(result.success).toBe(false)
    expect(result.error!.issues[0].path).toEqual(['containers', 0, 'pickup_yard_id'])
  })

  it('requires a container only for container cargo', () => {
    const containerResult = createTransportShipmentSchema.safeParse({ ...base, containers: [] })
    expect(containerResult.success).toBe(false)
    expect(containerResult.error!.issues[0].path).toEqual(['containers'])

    expect(createTransportShipmentSchema.safeParse({ ...base, cargo_form: 'bulk', containers: [] }).success).toBe(true)
  })

  it('accepts only listed container sizes and types', () => {
    const bad = createTransportShipmentSchema.safeParse({
      ...base,
      containers: [{ ...base.containers[0], container_size: '40 hc', container_type: 'cold' }],
    })
    expect(bad.success).toBe(false)
    expect(
      createTransportShipmentSchema.safeParse({
        ...base,
        containers: [{ ...base.containers[0], container_size: '20', container_type: 'reefer' }],
      }).success
    ).toBe(true)
  })

  it('accepts only 4 letters then 7 digits as a container number', () => {
    const parse = (container_number: string) =>
      createTransportShipmentSchema.safeParse({ ...base, containers: [{ ...base.containers[0], container_number }] }).success
    expect(parse('MSKU1234567')).toBe(true)
    expect(parse('msku1234567')).toBe(true)
    expect(parse('MSKU123456')).toBe(false)
    expect(parse('MSKU12345678')).toBe(false)
    expect(parse('MSK12345678')).toBe(false)
    expect(parse('MSKU123456A')).toBe(false)
  })

  it('requires a valid operation type', () => {
    expect(createTransportShipmentSchema.safeParse({ ...base, operation_type: 'domestic' }).success).toBe(false)
    expect(createTransportShipmentSchema.safeParse({ ...base, operation_type: 'export' }).success).toBe(true)
  })

  it('flags a container number repeated in the same shipment regardless of case', () => {
    const result = createTransportShipmentSchema.safeParse({
      ...base,
      containers: [
        { ...base.containers[0], container_number: 'abcu1234567' },
        { ...base.containers[0], container_number: 'ABCU1234567 ' },
      ],
    })
    expect(result.success).toBe(false)
    expect(result.error!.issues[0].path).toEqual(['containers', 1, 'container_number'])
  })

  it('accepts optional cargo and rejects bad numbers', () => {
    expect(
      createTransportShipmentSchema.safeParse({ ...base, cargo_description: 'Tiles', packages_count: '12', gross_weight: '2400.5' }).success
    ).toBe(true)
    const bad = createTransportShipmentSchema.safeParse({ ...base, packages_count: '1.5', gross_weight: '-3' })
    expect(bad.success).toBe(false)
    expect(bad.error!.issues.map((issue) => issue.path.join('.'))).toEqual(
      expect.arrayContaining(['packages_count', 'gross_weight'])
    )
  })

  it('rejects map links that are not http(s)', () => {
    expect(createTransportShipmentSchema.safeParse({ ...base, location_url: 'maps.example' }).success).toBe(false)
  })
})

describe('toCreatePayload', () => {
  it('sends blank optional fields as null', () => {
    const payload = toCreatePayload(createTransportShipmentSchema.parse(base))
    expect(payload.notes).toBeNull()
    expect(payload.return_due_date).toBe('2026-12-10')
    expect(payload.containers![0].return_due_date).toBeNull()
    expect(payload.containers![0].container_size).toBe('40HC')
    expect(payload.containers![0].container_type).toBeNull()
  })

  it('keeps only the place of the chosen pickup type', () => {
    const port = toCreatePayload(
      createTransportShipmentSchema.parse({ ...base, pickup_place_type: 'port', port_of_entry_id: 4, pickup_yard_id: 9 })
    )
    expect(port.port_of_entry_id).toBe(4)
    expect(port.pickup_city_id).toBeNull()
    expect(port.pickup_yard_id).toBeNull()

    // A port chosen on the shipment wins over the yard / city chips.
    const portWins = toCreatePayload(createTransportShipmentSchema.parse({ ...base, port_of_entry_id: 4 }))
    expect(portWins.pickup_place_type).toBe('port')
    expect(portWins.pickup_city_id).toBeNull()

    const yard = toCreatePayload(
      createTransportShipmentSchema.parse({ ...base, pickup_place_type: 'yard', pickup_yard_id: 9 })
    )
    expect(yard.pickup_yard_id).toBe(9)
    expect(yard.pickup_city_id).toBeNull()
  })

  it('sends a container place only when switched on, and only its filled fields', () => {
    const payload = toCreatePayload(
      createTransportShipmentSchema.parse({
        ...base,
        containers: [
          { ...base.containers[0], recipient_phone: '0559999999', own_delivery: false },
          {
            ...base.containers[0],
            container_number: 'MSKU2222222',
            own_delivery: true,
            recipient_phone: '0559999999',
            recipient_name: '',
            own_pickup: true,
            pickup_place_type: 'yard',
            pickup_yard_id: 7,
            pickup_city_id: 3,
          },
        ],
      })
    )
    const [first, second] = payload.containers!
    expect(first).not.toHaveProperty('recipient_phone')
    expect(first).not.toHaveProperty('own_delivery')
    expect(second.recipient_phone).toBe('0559999999')
    expect(second).not.toHaveProperty('recipient_name')
    expect(second.pickup_place_type).toBe('yard')
    expect(second.pickup_yard_id).toBe(7)
    expect(second).not.toHaveProperty('pickup_city_id')
  })

  it('drops container pickups when the shipment is collected from a port', () => {
    const payload = toCreatePayload(
      createTransportShipmentSchema.parse({
        ...base,
        pickup_place_type: 'port',
        port_of_entry_id: 4,
        containers: [{ ...base.containers[0], own_pickup: true, pickup_place_type: 'city', pickup_city_id: 3 }],
      })
    )
    expect(payload.containers![0]).not.toHaveProperty('pickup_city_id')
    expect(payload.containers![0]).not.toHaveProperty('pickup_place_type')
  })

  it('omits containers and their return date for non-container cargo', () => {
    const payload = toCreatePayload(createTransportShipmentSchema.parse({ ...base, cargo_form: 'bulk', containers: [] }))
    expect(payload).not.toHaveProperty('containers')
    expect(payload).not.toHaveProperty('return_due_date')
    expect(payload.operation_type).toBe('import')
  })
})

describe('return date helpers', () => {
  it('reads the calendar date from the stored timestamp', () => {
    expect(toDateInput('2026-12-10T00:00:00+00:00')).toBe('2026-12-10')
    expect(toDateInput(null)).toBe('')
  })

  it('shows the shared date only when every container has the same one', () => {
    const same = [{ id: 1, return_due_at: '2026-12-10T00:00:00Z' }, { id: 2, return_due_at: '2026-12-10T00:00:00Z' }]
    const mixed = [...same, { id: 3, return_due_at: '2026-12-15T00:00:00Z' }]
    expect(commonReturnDate(same)).toBe('2026-12-10')
    expect(commonReturnDate(mixed)).toBe('')
  })
})

import { describe, expect, it } from 'vitest'
import { destinationName, mapsUrl, placeName, progressPercent } from './driverTrip.helpers'
import type { DriverTrip, DriverTripPlace } from '../types/driverTrip.type'

const place = (over: Partial<DriverTripPlace> = {}): DriverTripPlace => ({
  city: { id: 1, name_ar: 'جدة', name_en: 'Jeddah' },
  location: null,
  location_url: null,
  ...over,
})

describe('placeName', () => {
  it('prefers the location, then the city', () => {
    expect(placeName(place({ location: { id: 2, name: 'ميناء جدة' } }))).toBe('ميناء جدة')
    expect(placeName(place())).toBe('جدة')
    expect(placeName(place(), 'en')).toBe('Jeddah')
    expect(placeName(null)).toBeNull()
  })
})

describe('destinationName', () => {
  it('uses the yard on a yard leg', () => {
    const trip = { destination_type: 'company_yard', yard_name: 'ساحة الشركة', delivery: place() } as DriverTrip
    expect(destinationName(trip)).toBe('ساحة الشركة')
    expect(destinationName({ ...trip, destination_type: 'customer' })).toBe('جدة')
  })
})

describe('progressPercent', () => {
  it('rounds and guards against zero steps', () => {
    expect(progressPercent({ steps_done: 1, steps_total: 3 })).toBe(33)
    expect(progressPercent({ steps_done: 0, steps_total: 0 })).toBe(0)
  })
})

describe('mapsUrl', () => {
  it('uses the saved link, else searches the address', () => {
    expect(mapsUrl(place({ location_url: 'https://maps.example/x' }))).toBe('https://maps.example/x')
    expect(mapsUrl(place())).toContain(encodeURIComponent('جدة'))
    expect(mapsUrl(null)).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import {
  locationSearchFromPortName,
  matchCityFromPlaceName,
  matchTransportLocationToPort,
  stripPlaceKindTokens,
} from './transportWorkQueue.helpers'
import type { TransportLocation } from '../types/transportLocation.type'

const cities = [
  { id: 1, name_ar: 'جدة', name: 'Jeddah', name_en: 'Jeddah' },
  { id: 2, name_ar: 'ينبع', name: 'Yanbu', name_en: 'Yanbu' },
  { id: 3, name_ar: 'الرياض', name: 'Riyadh', name_en: 'Riyadh' },
  { id: 4, name_ar: 'ينبع الصناعية', name: 'Yanbu Industrial', name_en: 'Yanbu Industrial' },
]

function location(
  partial: Partial<TransportLocation> & Pick<TransportLocation, 'id' | 'location_code'>
): TransportLocation {
  return {
    created_at: '',
    updated_at: '',
    ...partial,
  }
}

describe('stripPlaceKindTokens', () => {
  it('strips Arabic and English port wording', () => {
    expect(stripPlaceKindTokens('ميناء جدة')).toBe('جده')
    expect(stripPlaceKindTokens('Jeddah Islamic Port')).toBe('jeddah')
  })
})

describe('locationSearchFromPortName', () => {
  it('searches by the city-like token inside the port name', () => {
    expect(locationSearchFromPortName('ميناء جدة')).toBe('جدة')
  })
})

describe('matchCityFromPlaceName', () => {
  it('matches Jeddah city from Jeddah port labels', () => {
    expect(matchCityFromPlaceName(cities, 'ميناء جدة')?.id).toBe(1)
    expect(matchCityFromPlaceName(cities, 'Jeddah Islamic Port')?.id).toBe(1)
  })

  it('prefers the longest contained city name', () => {
    expect(matchCityFromPlaceName(cities, 'ميناء ينبع الصناعية')?.id).toBe(4)
  })

  it('does not force an unrelated city', () => {
    expect(matchCityFromPlaceName(cities, 'ميناء الملك عبدالله')).toBeNull()
  })
})

describe('matchTransportLocationToPort', () => {
  it('prefers a port-type location whose name matches the arrival port', () => {
    const matched = matchTransportLocationToPort(
      [
        location({
          id: 10,
          location_code: 'JED-YARD',
          name_ar: 'جدة',
          location_type: 4,
        }),
        location({
          id: 11,
          location_code: 'JED-PORT',
          name_ar: 'ميناء جدة',
          location_type: 0,
        }),
      ],
      'ميناء جدة'
    )
    expect(matched?.id).toBe(11)
  })
})

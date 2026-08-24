import { createCrudService } from '@/lib/genericCrudService'
import type { Country, CreateCountryInput, UpdateCountryInput } from '../types/country.type'

export const countryService = createCrudService<Country, CreateCountryInput, UpdateCountryInput>(
  '/countries'
)

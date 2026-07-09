import { createCrudService } from '@/lib/genericCrudService'
import type { Yard, CreateYardInput, UpdateYardInput } from '../types/yard.type'

export const yardService = createCrudService<Yard, CreateYardInput, UpdateYardInput>('/yards')

import { createCrudService } from '@/lib/genericCrudService'
import { extractApiEntity } from '@/lib/extractApiEntity'
import type { Broker, CreateBrokerInput, UpdateBrokerInput } from '../types/broker.type'

const crud = createCrudService<Broker, CreateBrokerInput, UpdateBrokerInput>('/brokers')

export const brokerService = {
  getAll: crud.getAll,
  getById: async (id: number) => extractApiEntity<Broker>(await crud.getById(id)),
  create: async (data: CreateBrokerInput) => extractApiEntity<Broker>(await crud.create(data)),
  update: async (id: number, data: UpdateBrokerInput) =>
    extractApiEntity<Broker>(await crud.update(id, data)),
  remove: crud.remove,
}

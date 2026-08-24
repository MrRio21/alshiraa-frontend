import { createCrudService } from '@/lib/genericCrudService'
import type { Agent, CreateAgentInput, UpdateAgentInput } from '../types/agent.type'

export const agentService = createCrudService<Agent, CreateAgentInput, UpdateAgentInput>(
  '/agents'
)

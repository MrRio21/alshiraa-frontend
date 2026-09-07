import { ACTIVE_SHIPMENT_STAGES, type CommandCenterResponse } from '../types/management.type'

export function findBottleneckStage(commandCenter: CommandCenterResponse): string | null {
  const agingByStage = new Map(commandCenter.stage_aging.map((entry) => [entry.stage, entry]))
  let bottleneck: { stage: string; count: number; oldest: number } | null = null

  for (const stage of ACTIVE_SHIPMENT_STAGES) {
    const aging = agingByStage.get(stage)
    const count = aging?.count ?? commandCenter.shipments.by_stage[stage] ?? 0
    const oldest = aging?.oldest_age_minutes ?? 0
    if (!bottleneck || count > bottleneck.count || (count === bottleneck.count && oldest > bottleneck.oldest)) {
      bottleneck = { stage, count, oldest }
    }
  }

  return bottleneck && bottleneck.count > 0 ? bottleneck.stage : null
}

import { describe, expect, it } from 'vitest'
import { resolveContainerOrderNextStep, resolveTripOrderNextStep } from './orderNextStep.helpers'
import type { TransportTrip } from '../types/transportTrip.type'
import type { TransportContainerProgressSummary } from '../types/transportTripContainer.type'

function summary(overrides: Partial<TransportContainerProgressSummary>): TransportContainerProgressSummary {
  return {
    total_containers: 2,
    unplanned_containers: 0,
    planned_containers: 0,
    assigned_containers: 0,
    moving_containers: 0,
    at_yard_containers: 0,
    delivered_containers: 0,
    completed_containers: 0,
    progress_percentage: 0,
    ...overrides,
  }
}

function trip(id: number, status: string, pod_status: string | null = null): TransportTrip {
  return { id, status, pod_status } as unknown as TransportTrip
}

describe('resolveContainerOrderNextStep', () => {
  it('asks to prepare containers that have not moved yet', () => {
    const step = resolveContainerOrderNextStep('ready', summary({ unplanned_containers: 2 }), 2)
    expect(step.stage).toBe('preparation')
    expect(step.action).toEqual({ kind: 'workspace', label: 'تشغيل الحاويات' })
    expect(step.title).toContain('2')
  })

  it('moves through moving → POD → completed', () => {
    expect(resolveContainerOrderNextStep('in_progress', summary({ moving_containers: 1, completed_containers: 1 }), 2).stage).toBe('moving')
    expect(resolveContainerOrderNextStep('in_progress', summary({ delivered_containers: 2 }), 2).stage).toBe('pod')
    const done = resolveContainerOrderNextStep('completed', summary({ completed_containers: 2 }), 2)
    expect(done.stage).toBe('completed')
    expect(done.action).toBeNull()
  })

  it('still points to the containers screen without progress permission', () => {
    const step = resolveContainerOrderNextStep('ready', null, 3)
    expect(step.action?.kind).toBe('workspace')
  })

  it('has nothing to do for a cancelled order', () => {
    const step = resolveContainerOrderNextStep('cancelled', summary({ unplanned_containers: 2 }), 2)
    expect(step.cancelled).toBe(true)
    expect(step.action).toBeNull()
  })
})

describe('resolveTripOrderNextStep', () => {
  it('asks to create the first trip', () => {
    const step = resolveTripOrderNextStep('ready', [], true)
    expect(step.stage).toBe('preparation')
    expect(step.action).toEqual({ kind: 'create_trip', label: 'إنشاء رحلة' })
  })

  it('hides the create button without permission', () => {
    expect(resolveTripOrderNextStep('ready', [], false).action).toBeNull()
  })

  it('ignores cancelled trips', () => {
    expect(resolveTripOrderNextStep('ready', [trip(1, 'cancelled')], true).action?.kind).toBe('create_trip')
  })

  it('opens the active trip while it is planned or moving', () => {
    expect(resolveTripOrderNextStep('assigned', [trip(4, 'planned')], true).action).toMatchObject({ kind: 'open_trip', tripId: 4 })
    const moving = resolveTripOrderNextStep('in_progress', [trip(5, 'in_transit')], true)
    expect(moving.stage).toBe('moving')
    expect(moving.action).toMatchObject({ kind: 'open_trip', tripId: 5 })
  })

  it('asks for the POD after delivery, then completes', () => {
    expect(resolveTripOrderNextStep('in_progress', [trip(6, 'delivered', 'none')], true).stage).toBe('pod')
    expect(resolveTripOrderNextStep('completed', [trip(6, 'completed', 'finalized')], true).stage).toBe('completed')
  })
})

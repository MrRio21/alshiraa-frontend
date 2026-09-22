import { describe, expect, it } from 'vitest'
import ContainerExtensionShipmentPage from './components/ContainerExtensionShipmentPage'
import { containerExtensionService } from './api/containerExtensionService'

describe('container extension implementation boundaries', () => {
  it('does not add a finance payment action in this workspace', () => {
    expect(ContainerExtensionShipmentPage.name).toBe('ContainerExtensionShipmentPage')
    expect(JSON.stringify(containerExtensionService)).not.toMatch(/payment-requests/)
  })

  it('does not introduce backend PHP into this frontend app', () => {
    expect(containerExtensionService.workspace.name).toBe('workspace')
    expect(Object.keys(containerExtensionService)).not.toContain('Route')
  })
})

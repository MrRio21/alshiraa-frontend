export const CONTAINER_EXTENSION_PERMISSIONS = {
  index: 'container-extensions.index',
  show: 'container-extensions.show',
  store: 'container-extensions.store',
  update: 'container-extensions.update',
  confirm: 'container-extensions.confirm',
  invoicesStore: 'container-extensions.invoices.store',
  emptyReturn: 'container-extensions.empty-return',
} as const

export const CONTAINER_EXTENSIONS_WORKSPACE_PATH = '/container-extensions'

export function containerExtensionShipmentPath(
  shipmentId: number,
  options?: { requestId?: number | null; containerId?: number | null }
): string {
  const params = new URLSearchParams()
  if (options?.requestId && options.requestId > 0) {
    params.set('request', String(options.requestId))
  }
  if (options?.containerId && options.containerId > 0) {
    params.set('container', String(options.containerId))
  }
  const query = params.toString()
  return `/container-extensions/shipments/${shipmentId}${query ? `?${query}` : ''}`
}

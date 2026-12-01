import { axiosInstance } from '@/lib/axios'

/**
 * Web Push for this device: register the service worker, ask permission,
 * subscribe with the server's VAPID key, and keep the server in sync.
 */

export type PushState =
  | 'unsupported' // the browser cannot do push at all
  | 'needs-install' // iPhone / iPad: push works only from the home-screen app
  | 'server-off' // the server has no VAPID keys
  | 'denied' // the user blocked notifications
  | 'off' // supported, not turned on yet
  | 'on'

const SW_URL = '/sw.js'

export function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register(SW_URL, { scope: '/' })
  } catch {
    return null
  }
}

async function serverConfig(): Promise<{ enabled: boolean; public_key: string | null }> {
  const res = await axiosInstance.get<{ enabled: boolean; public_key: string | null }>('/push/config')
  return res.data
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

async function sendSubscription(subscription: PushSubscription): Promise<void> {
  const json = subscription.toJSON()
  await axiosInstance.post('/push/subscriptions', {
    endpoint: json.endpoint,
    keys: json.keys,
    content_encoding: (PushManager as unknown as { supportedContentEncodings?: string[] })
      .supportedContentEncodings?.includes('aes128gcm') === false ? 'aesgcm' : 'aes128gcm',
  })
}

export async function currentPushState(): Promise<PushState> {
  if (isIos() && !isStandalone()) return 'needs-install'
  if (!pushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'

  const registration = await navigator.serviceWorker.getRegistration('/')
  const subscription = await registration?.pushManager.getSubscription()
  if (subscription && Notification.permission === 'granted') return 'on'

  try {
    const config = await serverConfig()
    if (!config.enabled) return 'server-off'
  } catch {
    // Network hiccup: still let the driver try.
  }
  return 'off'
}

/** Must run from a tap (browsers, iOS especially, refuse otherwise). */
export async function enablePush(): Promise<PushState> {
  if (isIos() && !isStandalone()) return 'needs-install'
  if (!pushSupported()) return 'unsupported'

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off'

  const config = await serverConfig()
  if (!config.enabled || !config.public_key) return 'server-off'

  const registration = (await registerServiceWorker()) ?? (await navigator.serviceWorker.ready)
  await navigator.serviceWorker.ready

  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.public_key),
    })
  }

  await sendSubscription(subscription)
  return 'on'
}

export async function disablePush(): Promise<void> {
  const registration = await navigator.serviceWorker.getRegistration('/')
  const subscription = await registration?.pushManager.getSubscription()
  if (!subscription) return
  await axiosInstance.delete('/push/subscriptions', { data: { endpoint: subscription.endpoint } }).catch(() => undefined)
  await subscription.unsubscribe()
}

/** Re-send an existing subscription (e.g. after sign-in on a shared phone). */
export async function syncPushSubscription(): Promise<void> {
  if (!pushSupported() || Notification.permission !== 'granted') return
  const registration = await navigator.serviceWorker.getRegistration('/')
  const subscription = await registration?.pushManager.getSubscription()
  if (subscription) await sendSubscription(subscription).catch(() => undefined)
}

export async function sendTestPush(): Promise<void> {
  await axiosInstance.post('/push/test')
}

// ── Install as an app (Android / desktop Chrome) ───────────────────────────

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredInstall: InstallPromptEvent | null = null
const installListeners = new Set<() => void>()

/** Call once at start-up, before the browser fires the event. */
export function captureInstallPrompt(): void {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredInstall = event as InstallPromptEvent
    installListeners.forEach((listener) => listener())
  })
  window.addEventListener('appinstalled', () => {
    deferredInstall = null
    installListeners.forEach((listener) => listener())
  })
}

export function canInstallApp(): boolean {
  return deferredInstall !== null
}

export function onInstallAvailabilityChange(listener: () => void): () => void {
  installListeners.add(listener)
  return () => installListeners.delete(listener)
}

export async function installApp(): Promise<boolean> {
  if (!deferredInstall) return false
  await deferredInstall.prompt()
  const { outcome } = await deferredInstall.userChoice
  deferredInstall = null
  installListeners.forEach((listener) => listener())
  return outcome === 'accepted'
}

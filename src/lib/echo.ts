import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { API_CONFIG } from './apiConfig'

declare global {
  interface Window {
    Pusher: typeof Pusher
    Echo?: Echo<'reverb'>
  }
}

window.Pusher = Pusher

let echoClient: Echo<'reverb'> | null = null
let echoToken: string | null = null
let echoUserId: number | null = null

function apiOrigin(): string {
  return API_CONFIG.baseURL.replace(/\/api\/v1\/?$/i, '')
}

export function isReverbConfigured(): boolean {
  return Boolean(import.meta.env.VITE_REVERB_APP_KEY)
}

export function createEcho(accessToken: string): Echo<'reverb'> {
  return new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: import.meta.env.VITE_REVERB_HOST ?? window.location.hostname,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'https') === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${apiOrigin()}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    },
  })
}

export function disconnectEcho(): void {
  if (!echoClient) return
  if (echoUserId != null) {
    echoClient.leave(`users.${echoUserId}`)
  }
  echoClient.disconnect()
  echoClient = null
  echoToken = null
  echoUserId = null
  window.Echo = undefined
}

export function subscribeUserChannel<T>(
  userId: number,
  accessToken: string,
  onNotification: (payload: T) => void
): () => void {
  if (echoClient && (echoToken !== accessToken || echoUserId !== userId)) {
    disconnectEcho()
  }

  if (!echoClient) {
    echoClient = createEcho(accessToken)
    echoToken = accessToken
    echoUserId = userId
    window.Echo = echoClient
  }

  echoClient.private(`users.${userId}`).listen('.notification.created', onNotification)

  return () => {
    if (echoUserId === userId) {
      disconnectEcho()
    }
  }
}

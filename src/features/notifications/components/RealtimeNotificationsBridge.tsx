import { useRealtimeNotifications } from '../hooks/useRealtimeNotifications'

/**
 * The one realtime connection of the session: mounted once above every page
 * (LocaleLayout), so moving between pages, or to and from the home page,
 * keeps the same WebSocket. The bell only shows what it receives.
 */
export function RealtimeNotificationsBridge() {
  useRealtimeNotifications()
  return null
}


import { t } from '@/i18n/t'

export const COMPANY_LOGO_MAX_BYTES = 2 * 1024 * 1024
export const COMPANY_LOGO_ACCEPT = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp'

const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp'])
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp'])
const API_V1_MARKER = '/api/v1'

export function validateCompanyLogoFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const mimeOk = ALLOWED_MIME.has(file.type)
  const extOk = ALLOWED_EXTENSIONS.has(ext)
  if (!mimeOk && !extOk) {
    return t('صيغة الشعار غير مدعومة. المسموح: PNG, JPG, JPEG, WEBP')
  }
  if (file.size > COMPANY_LOGO_MAX_BYTES) {
    return t('حجم الشعار يتجاوز 2 ميغابايت')
  }
  return null
}

/**
 * Convert Backend `logo_url` (often `/api/v1/settings/company/logo`) into a path
 * the authenticated axios client can request against its `/api/v1` base URL.
 */
export function toCompanyLogoRequestPath(logoUrl: string): string {
  const trimmed = logoUrl.trim()
  if (!trimmed) return trimmed

  try {
    const parsed = new URL(trimmed, window.location.origin)
    const index = parsed.pathname.indexOf(API_V1_MARKER)
    if (index >= 0) {
      const path = parsed.pathname.slice(index + API_V1_MARKER.length)
      return path.startsWith('/') ? path : `/${path}`
    }
    return parsed.pathname || trimmed
  } catch {
    if (trimmed.startsWith(API_V1_MARKER)) {
      return trimmed.slice(API_V1_MARKER.length) || '/'
    }
    return trimmed
  }
}

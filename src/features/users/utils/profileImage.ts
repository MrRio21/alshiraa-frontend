
import { t } from '@/i18n/t'

export const PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024
export const PROFILE_IMAGE_ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp'])
const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])

export function validateProfileImageFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const mimeOk = ALLOWED_MIME.has(file.type)
  const extOk = ALLOWED_EXTENSIONS.has(ext)
  if (!mimeOk && !extOk) {
    return t('صيغة الصورة غير مدعومة. المسموح: jpg, jpeg, png, webp')
  }
  if (file.size > PROFILE_IMAGE_MAX_BYTES) {
    return t('حجم الصورة يتجاوز 2 ميغابايت')
  }
  return null
}

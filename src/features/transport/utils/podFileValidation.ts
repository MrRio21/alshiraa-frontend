import {
  POD_ALLOWED_IMAGE_EXTENSIONS,
  POD_ALLOWED_IMAGE_MIMES,
  POD_ATTACHMENT_MAX_BYTES,
  POD_SIGNED_ALLOWED_EXTENSIONS,
  POD_SIGNED_ALLOWED_MIMES,
  POD_SIGNED_MAX_BYTES,
} from '../constants/transportPod.constants'
import { t } from '@/i18n/t'

export interface PodFileValidationResult {
  valid: boolean
  message?: string
}

function hasAllowedExtension(filename: string, extensions: readonly string[]): boolean {
  const lower = filename.toLowerCase()
  return extensions.some((ext) => lower.endsWith(ext))
}

export function validatePodImageFile(file: File): PodFileValidationResult {
  const mime = file.type.toLowerCase()
  const mimeOk =
    POD_ALLOWED_IMAGE_MIMES.includes(mime as (typeof POD_ALLOWED_IMAGE_MIMES)[number]) ||
    (mime === '' && hasAllowedExtension(file.name, POD_ALLOWED_IMAGE_EXTENSIONS))

  if (!mimeOk && !hasAllowedExtension(file.name, POD_ALLOWED_IMAGE_EXTENSIONS)) {
    return {
      valid: false,
      message: t('نوع الملف غير مدعوم. استخدم PNG أو JPG أو WEBP.'),
    }
  }

  if (file.size > POD_ATTACHMENT_MAX_BYTES) {
    return {
      valid: false,
      message: t('حجم الملف يتجاوز الحد الأقصى 5 ميجابايت.'),
    }
  }

  return { valid: true }
}

export function validatePodSignedFile(file: File): PodFileValidationResult {
  const mime = file.type.toLowerCase()
  const mimeOk =
    POD_SIGNED_ALLOWED_MIMES.includes(mime as (typeof POD_SIGNED_ALLOWED_MIMES)[number]) ||
    (mime === '' && hasAllowedExtension(file.name, POD_SIGNED_ALLOWED_EXTENSIONS))

  if (!mimeOk && !hasAllowedExtension(file.name, POD_SIGNED_ALLOWED_EXTENSIONS)) {
    return {
      valid: false,
      message: t('نوع الملف غير مدعوم. استخدم PDF أو JPG أو JPEG أو PNG أو WEBP.'),
    }
  }

  if (file.size > POD_SIGNED_MAX_BYTES) {
    return {
      valid: false,
      message: t('حجم الملف يتجاوز الحد الأقصى 10 ميجابايت.'),
    }
  }

  return { valid: true }
}

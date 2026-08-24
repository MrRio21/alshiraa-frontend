import {
  POD_ALLOWED_IMAGE_EXTENSIONS,
  POD_ALLOWED_IMAGE_MIMES,
  POD_ATTACHMENT_MAX_BYTES,
} from '../constants/transportPod.constants'

export interface PodFileValidationResult {
  valid: boolean
  message?: string
}

function hasAllowedImageExtension(filename: string): boolean {
  const lower = filename.toLowerCase()
  return POD_ALLOWED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

export function validatePodImageFile(file: File): PodFileValidationResult {
  const mime = file.type.toLowerCase()
  const mimeOk =
    POD_ALLOWED_IMAGE_MIMES.includes(mime as (typeof POD_ALLOWED_IMAGE_MIMES)[number]) ||
    (mime === '' && hasAllowedImageExtension(file.name))

  if (!mimeOk && !hasAllowedImageExtension(file.name)) {
    return {
      valid: false,
      message: 'نوع الملف غير مدعوم. استخدم PNG أو JPG أو WEBP.',
    }
  }

  if (file.size > POD_ATTACHMENT_MAX_BYTES) {
    return {
      valid: false,
      message: 'حجم الملف يتجاوز الحد الأقصى 5 ميجابايت.',
    }
  }

  return { valid: true }
}

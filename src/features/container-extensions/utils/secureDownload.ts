import { axiosInstance, getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'

function toAxiosPath(downloadUrl: string): string {
  try {
    const parsed = new URL(downloadUrl, window.location.origin)
    const marker = '/api/v1'
    const index = parsed.pathname.indexOf(marker)
    if (index >= 0) {
      const path = parsed.pathname.slice(index + marker.length)
      return path.startsWith('/') ? path : `/${path}`
    }
    return parsed.pathname
  } catch {
    if (downloadUrl.startsWith('/api/v1')) {
      return downloadUrl.slice('/api/v1'.length) || '/'
    }
    return downloadUrl
  }
}

async function blobAsErrorMessage(blob: Blob, fallback: string): Promise<string> {
  try {
    const text = await blob.text()
    const parsed = JSON.parse(text) as { message?: string }
    if (parsed.message?.trim()) return parsed.message
  } catch {
    // not JSON
  }
  return fallback
}

export async function downloadSecureFile(downloadUrl: string): Promise<Blob> {
  const path = toAxiosPath(downloadUrl)
  const res = await axiosInstance.get<Blob>(path, {
    responseType: 'blob',
    skipGlobalErrorHandler: true,
    timeout: 120_000,
  })
  const blob = res.data
  const contentType = String(res.headers['content-type'] ?? blob.type ?? '')
  if (contentType.includes('application/json')) {
    throw new Error(await blobAsErrorMessage(blob, t('تعذر تحميل الملف')))
  }
  return blob
}

export function openBlobInNewTab(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const opened = window.open(url, '_blank', 'noopener')
  if (!opened) {
    const link = document.createElement('a')
    link.href = url
    link.target = '_blank'
    link.rel = 'noopener'
    link.click()
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function secureDownloadError(error: unknown, fallback: string): string {
  return getErrorMessage(error, fallback)
}

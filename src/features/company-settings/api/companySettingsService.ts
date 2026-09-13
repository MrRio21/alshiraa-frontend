import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { CompanySettings, UpdateCompanySettingsInput } from '../types/companySettings.type'
import { toCompanyLogoRequestPath } from '../utils/companyLogo'
import { t } from '@/i18n/t'

function normalizeCompanySettings(raw: unknown): CompanySettings {
  const source =
    raw &&
    typeof raw === 'object' &&
    'data' in raw &&
    (raw as { data?: unknown }).data &&
    typeof (raw as { data: unknown }).data === 'object'
      ? (raw as { data: Record<string, unknown> }).data
      : (raw as Record<string, unknown> | null)

  if (!source || typeof source !== 'object') {
    throw new Error(t('استجابة غير متوقعة من الخادم'))
  }

  const logoUrl = typeof source.logo_url === 'string' ? source.logo_url.trim() : ''

  return {
    company_name: typeof source.company_name === 'string' ? source.company_name : '',
    has_logo: Boolean(source.has_logo),
    logo_url: logoUrl || null,
  }
}

function toFormData(data: UpdateCompanySettingsInput): FormData {
  const form = new FormData()
  form.append('_method', 'PUT')
  if (data.company_name !== undefined) {
    form.append('company_name', data.company_name)
  }
  if (data.logo instanceof File) {
    form.append('logo', data.logo)
  }
  if (data.remove_logo) {
    form.append('remove_logo', 'true')
  }
  return form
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

export const companySettingsService = {
  get: async (): Promise<CompanySettings> => {
    const res = await axiosInstance.get<unknown>(API_ROUTES.settings.company)
    return normalizeCompanySettings(res.data)
  },

  /**
   * Authenticated GET of Backend `logo_url` as a blob.
   * The logo endpoint is permission-protected and must not be loaded as a bare img src.
   */
  getLogoBlob: async (logoUrl: string, signal?: AbortSignal): Promise<Blob> => {
    const res = await axiosInstance.get<Blob>(toCompanyLogoRequestPath(logoUrl), {
      responseType: 'blob',
      headers: {
        Accept: 'image/*,application/octet-stream',
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
      params: { _: Date.now() },
      skipGlobalErrorHandler: true,
      signal,
    })

    const blob = res.data
    const contentType = String(res.headers['content-type'] ?? blob.type ?? '')
    if (contentType.includes('application/json')) {
      throw new Error(await blobAsErrorMessage(blob, t('تعذر تحميل شعار الشركة')))
    }
    return blob
  },

  /**
   * PUT /settings/company
   * Always sent as POST + `_method=PUT` multipart so PHP populates `logo` when present.
   */
  update: async (data: UpdateCompanySettingsInput): Promise<CompanySettings> => {
    const res = await axiosInstance.post<unknown>(
      API_ROUTES.settings.company,
      toFormData(data),
      { timeout: data.logo instanceof File ? 60_000 : undefined }
    )
    return normalizeCompanySettings(res.data)
  },
}

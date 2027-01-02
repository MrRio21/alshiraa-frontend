import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'

export const clientLabel = (row: { client_name_ar: string | null; client_name_en: string | null }) =>
  row.client_name_ar || row.client_name_en ? localizedName({ name_ar: row.client_name_ar, name_en: row.client_name_en }) : t('بدون عميل')

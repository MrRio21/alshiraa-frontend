import { toast } from 'sonner'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { t } from '@/i18n/t'

export const PAPER_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp'

export const FILE_INPUT_CLASS =
  'block w-full text-sm text-slate-600 file:me-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200'

/** Opens a stored copy (an authorized download) in a new tab. */
export async function openPaperFile(path: string) {
  try {
    openBlobInNewTab(await downloadAuthorizedFile(path))
  } catch {
    toast.error(t('تعذر فتح المرفق'))
  }
}

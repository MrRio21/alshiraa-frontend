import { useState } from 'react'
import { toast } from 'sonner'
import { CalendarClock, FileText, Loader2, Paperclip } from 'lucide-react'
import { formatBusinessDateTime } from '@/lib/businessTime'
import {
  authorizedDownloadError,
  downloadAuthorizedFile,
  openBlobInNewTab,
} from '@/features/finance/utils/authorizedDownload'
import { useI18nLanguage, t } from '@/i18n/t'
import type { DriverTrip, DriverTripAttachment } from '../types/driverTrip.type'

const GROUPS: { category: string; title: string; hint?: string }[] = [
  { category: 'client_pod', title: 'POD العميل' },
  { category: 'fasah_appointment', title: 'موعد فسح' },
  { category: 'customs_declaration', title: 'البيان الجمركي' },
  { category: 'our_pod', title: 'POD الشركة', hint: 'أرسله لك مسؤول النقل' },
]

/** The trip's files: customer's POD, Fasah appointment, declaration, and our POD once sent. */
export function DriverTripAttachments({ trip }: { trip: DriverTrip }) {
  const language = useI18nLanguage()
  const attachments = trip.attachments ?? []
  const appointments = (trip.containers ?? []).filter((c) => c.fasah_appointment_at)

  const groups = GROUPS.map((group) => ({
    ...group,
    files: attachments.filter((file) => file.category === group.category),
  })).filter((group) => group.files.length > 0 || (group.category === 'fasah_appointment' && appointments.length > 0))

  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-navy-100">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy-900">
        <Paperclip className="h-4 w-4 text-navy-500" />
        {t('مرفقات الرحلة')}
      </h2>

      {groups.length === 0 ? (
        <p className="text-sm text-brand-steel">{t('لا توجد مرفقات لهذه الرحلة')}</p>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.category}>
              <p className="text-xs font-semibold text-brand-steel">
                {t(group.title)}
                {group.hint && <span className="font-normal"> · {t(group.hint)}</span>}
              </p>

              {group.category === 'fasah_appointment' &&
                appointments.map((container) => (
                  <p key={container.id} className="mt-1.5 flex items-center gap-2 text-sm text-navy-900">
                    <CalendarClock className="h-4 w-4 text-[#B7791F]" />
                    <span className="font-mono">{formatBusinessDateTime(container.fasah_appointment_at, language)}</span>
                    {appointments.length > 1 && (
                      <span dir="ltr" className="font-mono text-xs text-brand-steel">{container.container_number}</span>
                    )}
                  </p>
                ))}

              <div className="mt-1.5 flex flex-wrap gap-2">
                {group.files.map((file) => (
                  <AttachmentButton key={`${file.kind}-${file.id}`} file={file} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function AttachmentButton({ file }: { file: DriverTripAttachment }) {
  const [loading, setLoading] = useState(false)

  async function open() {
    setLoading(true)
    try {
      openBlobInNewTab(await downloadAuthorizedFile(file.download_path))
    } catch (error) {
      toast.error(authorizedDownloadError(error, t('تعذر تحميل الملف')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={open}
      disabled={loading}
      className="inline-flex max-w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm ring-1 ring-navy-100 hover:bg-navy-50 disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-navy-500" />
      ) : (
        <FileText className="h-4 w-4 shrink-0 text-navy-500" />
      )}
      <span className="min-w-0">
        <span className="block truncate font-medium text-navy-900">{file.label ?? file.file_name}</span>
        {file.container_number && (
          <span dir="ltr" className="block font-mono text-[11px] text-brand-steel">
            {file.container_number}
          </span>
        )}
      </span>
    </button>
  )
}

import { LogIn } from 'lucide-react'
import {
  ENTRY_STATUS_COLORS,
  ENTRY_STATUS_LABELS,
  getEntryCargoLabel,
  getEntryYardName,
  type YardEntry,
  type YardEntryStatus,
} from '@/features/yard-entries/types/yardEntry.type'
import { formatYardDateTime } from '@/features/yard-entries/utils/yardStay'
import { ActivityPanel, ActivityRow } from './ActivityPanel'
import { t } from '@/i18n/t'

export function RecentEntriesTable({ entries, isLoading }: { entries: YardEntry[]; isLoading?: boolean }) {
  return (
    <ActivityPanel
      title={t('أحدث عمليات الدخول')}
      icon={LogIn}
      viewAllHref="/yard-entries"
      isLoading={isLoading}
      isEmpty={entries.length === 0}
      emptyText={t('لا توجد عمليات دخول حتى الآن')}
    >
      {entries.map((entry) => {
        const status = entry.status as YardEntryStatus
        return (
          <ActivityRow
            key={entry.id}
            href={`/yard-entries/${entry.id}`}
            reference={entry.entry_number}
            context={`${getEntryYardName(entry)} · ${getEntryCargoLabel(entry)}`}
            aside={
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${ENTRY_STATUS_COLORS[status] ?? ''}`}>
                {t(ENTRY_STATUS_LABELS[status]) ?? entry.status}
              </span>
            }
            time={formatYardDateTime(entry.entered_at)}
          />
        )
      })}
    </ActivityPanel>
  )
}

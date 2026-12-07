import { LogOut } from 'lucide-react'
import { formatYardDateTime, formatYardMoney } from '@/features/yard-entries/utils/yardStay'
import { getExitReceiverName, type YardExit } from '@/features/yard-entries/types/yardExit.type'
import { ActivityPanel, ActivityRow } from './ActivityPanel'
import { t } from '@/i18n/t'

export function RecentExitsTable({ exits, isLoading }: { exits: YardExit[]; isLoading?: boolean }) {
  return (
    <ActivityPanel
      title={t('أحدث عمليات الخروج')}
      icon={LogOut}
      viewAllHref="/yard-entries?tab=exited"
      isLoading={isLoading}
      isEmpty={exits.length === 0}
      emptyText={t('لا توجد عمليات خروج حتى الآن')}
    >
      {exits.map((exit) => {
        const receiver = getExitReceiverName(exit)
        const context = [exit.yard_entry?.yard_name, receiver !== '—' ? `${t('المستلم:')} ${receiver}` : null]
          .filter(Boolean)
          .join(' · ')

        return (
          <ActivityRow
            key={exit.id}
            href={`/yard-entries/${exit.yard_entry_id}`}
            reference={exit.yard_entry?.entry_number ?? `#${exit.yard_entry_id}`}
            context={context || '—'}
            aside={<span className="font-semibold text-navy-700">{formatYardMoney(exit.total_amount)}</span>}
            time={formatYardDateTime(exit.exited_at)}
          />
        )
      })}
    </ActivityPanel>
  )
}

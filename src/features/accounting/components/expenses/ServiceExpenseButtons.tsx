import { Plus, Wallet } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { SERVICE_EXPENSES_INDEX, SERVICE_EXPENSES_STORE } from '../../constants/permissions'

export type ServiceExpensesView = 'list' | 'add'

const BTN = 'inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors'

/** Two small row actions on a service: add an expense, show its expenses. */
export function ServiceExpenseButtons({ label, onOpen }: { label: string; onOpen: (view: ServiceExpensesView) => void }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canView = hasPermission(SERVICE_EXPENSES_INDEX)
  const canAdd = canView && hasPermission(SERVICE_EXPENSES_STORE)
  if (!canView) return null

  return (
    <>
      {canAdd ? (
        <button
          type="button"
          className={`${BTN} bg-teal-50 text-teal-700 hover:bg-teal-100`}
          onClick={() => onOpen('add')}
          aria-label={`${t('إضافة مصروف')} ${label}`}
          title={t('إضافة مصروف')}
        >
          <Plus className="h-3.5 w-3.5" />
          {t('مصروف')}
        </button>
      ) : null}
      <button
        type="button"
        className={`${BTN} text-slate-600 hover:bg-slate-100`}
        onClick={() => onOpen('list')}
        aria-label={`${t('المصروفات')} ${label}`}
        title={t('عرض المصروفات')}
      >
        <Wallet className="h-3.5 w-3.5" />
        {t('المصروفات')}
      </button>
    </>
  )
}

import { useState, type DragEvent } from 'react'
import { ChevronDown, ChevronUp, GripVertical, ListOrdered, Pencil, Trash2 } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TripStepForm } from './TripStepForm'
import {
  useChangeTripStepStatus,
  useDeleteTripStep,
  useReorderTripSteps,
  useTransportTripSteps,
} from '../../hooks/useTransportTripSteps'
import { moveById, moveByOffset } from '../../utils/tripSteps.helpers'
import type { TransportTripStep } from '../../types/transportTripStep.type'
import { t } from '@/i18n/t'

/**
 * Trip steps setup: the sequence a trip follows (order received → … → trip
 * closed). Drag or use the arrows to reorder, switch a step off and back on,
 * and choose which roles see each step.
 */
export function TripStepsPage() {
  const { data: steps = [], isLoading, error } = useTransportTripSteps()
  const { mutate: reorder, isPending: isReordering } = useReorderTripSteps()
  const { mutate: changeStatus, isPending: isChangingStatus, variables: statusVars } =
    useChangeTripStepStatus()
  const { mutate: deleteStep } = useDeleteTripStep()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canReorder = hasPermission('transport-trip-steps.reorder')
  const canToggle = hasPermission('transport-trip-steps.status')
  const canEdit = hasPermission('transport-trip-steps.update')
  const canCreate = hasPermission('transport-trip-steps.store')

  const [editing, setEditing] = useState<TransportTripStep | null>(null)
  const [dragId, setDragId] = useState<number | null>(null)
  const [overId, setOverId] = useState<number | null>(null)

  const activeCount = steps.filter((step) => step.is_active).length

  function saveOrder(next: TransportTripStep[]) {
    if (next !== steps) reorder(next)
  }

  function onDragStart(event: DragEvent, id: number) {
    setDragId(id)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(id))
  }

  function onDrop(event: DragEvent, id: number) {
    event.preventDefault()
    if (dragId !== null) saveOrder(moveById(steps, dragId, id))
    setDragId(null)
    setOverId(null)
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  const showForm = editing ? canEdit : canCreate

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('خطوات الرحلة')}</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {t('رتّب الخطوات التي تمر بها الرحلة، وحدّد من يرى كل خطوة، وأوقف أي خطوة أو أعِد تفعيلها.')}
        </p>
      </div>

      <div
        className={cn(
          'grid grid-cols-1 gap-6 items-start',
          showForm && 'lg:grid-cols-[minmax(0,1fr)_360px]'
        )}
      >
        <section className="min-w-0 overflow-hidden rounded-xl border border-navy-100 bg-white shadow-[0_1px_2px_rgba(11,30,68,0.04),0_12px_32px_-18px_rgba(11,30,68,0.18)]">
          <header className="flex items-center justify-between gap-3 border-b border-navy-100 bg-navy-50 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <ListOrdered className="h-4 w-4 text-navy-700" />
              {t('ترتيب الخطوات')}
            </div>
            <div className="text-xs text-brand-steel">
              <span className="font-mono">{activeCount}</span> {t('مفعّلة من')}{' '}
              <span className="font-mono">{steps.length}</span>
            </div>
          </header>

          {isLoading ? (
            <ul className="divide-y divide-navy-50">
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-4">
                  <span className="h-8 w-8 animate-pulse rounded-full bg-navy-50" />
                  <span className="h-4 w-48 animate-pulse rounded bg-navy-50" />
                </li>
              ))}
            </ul>
          ) : steps.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <ListOrdered className="mx-auto h-8 w-8 text-navy-300" />
              <p className="mt-3 font-medium text-navy-900">{t('لا توجد خطوات بعد')}</p>
              <p className="mt-1 text-sm text-brand-steel">{t('أضف أول خطوة من النموذج.')}</p>
            </div>
          ) : (
            <ol className={cn('divide-y divide-navy-50', isReordering && 'opacity-70')}>
              {steps.map((step, index) => {
                const togglePending = isChangingStatus && statusVars?.id === step.id
                return (
                  <li
                    key={step.id}
                    draggable={canReorder && !isReordering}
                    onDragStart={(event) => onDragStart(event, step.id)}
                    onDragOver={(event) => {
                      if (dragId === null) return
                      event.preventDefault()
                      setOverId(step.id)
                    }}
                    onDragLeave={() => setOverId((current) => (current === step.id ? null : current))}
                    onDrop={(event) => onDrop(event, step.id)}
                    onDragEnd={() => {
                      setDragId(null)
                      setOverId(null)
                    }}
                    className={cn(
                      'group flex items-start gap-3 px-4 py-3.5 transition-colors',
                      editing?.id === step.id ? 'bg-navy-50' : 'hover:bg-[#F7F8FB]',
                      dragId === step.id && 'opacity-40',
                      overId === step.id && dragId !== step.id && 'bg-navy-50 ring-2 ring-inset ring-navy-300'
                    )}
                  >
                    {canReorder && (
                      <span
                        className="mt-1.5 cursor-grab text-navy-300 group-hover:text-navy-500 active:cursor-grabbing"
                        title={t('اسحب لتغيير الترتيب')}
                        aria-hidden
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                    )}

                    <span
                      className={cn(
                        'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-sm font-semibold',
                        step.is_active ? 'bg-navy-700 text-white' : 'bg-slate-100 text-navy-400'
                      )}
                    >
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={cn(
                            'font-semibold',
                            step.is_active ? 'text-navy-900' : 'text-navy-400 line-through decoration-navy-200'
                          )}
                        >
                          {step.name_ar}
                        </span>
                        {step.name_en && (
                          <span dir="ltr" className="text-xs text-brand-steel">
                            {step.name_en}
                          </span>
                        )}
                        {step.is_system && (
                          <span
                            className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-600 ring-1 ring-inset ring-navy-100"
                            title={t('مرتبطة بحالة رحلة في النظام ولا يمكن حذفها')}
                          >
                            {t('حالة نظام')}
                          </span>
                        )}
                        {!step.is_active && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-brand-steel ring-1 ring-inset ring-slate-200">
                            {t('موقوفة')}
                          </span>
                        )}
                      </div>
                      {step.description && (
                        <p className="mt-1 text-sm text-brand-steel">{step.description}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-brand-steel">{t('تظهر لـ:')}</span>
                        {step.roles.map((role) => (
                          <span
                            key={role.id}
                            className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-600 ring-1 ring-inset ring-navy-100"
                          >
                            {role.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {canReorder && (
                        <div className="flex flex-col">
                          <button
                            type="button"
                            disabled={index === 0 || isReordering}
                            onClick={() => saveOrder(moveByOffset(steps, step.id, -1))}
                            className="inline-flex h-5 w-7 items-center justify-center rounded text-brand-steel hover:bg-navy-50 hover:text-navy-700 disabled:opacity-30 disabled:hover:bg-transparent"
                            title={t('تحريك لأعلى')}
                            aria-label={t('تحريك لأعلى')}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={index === steps.length - 1 || isReordering}
                            onClick={() => saveOrder(moveByOffset(steps, step.id, 1))}
                            className="inline-flex h-5 w-7 items-center justify-center rounded text-brand-steel hover:bg-navy-50 hover:text-navy-700 disabled:opacity-30 disabled:hover:bg-transparent"
                            title={t('تحريك لأسفل')}
                            aria-label={t('تحريك لأسفل')}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        role="switch"
                        aria-checked={step.is_active}
                        disabled={!canToggle || togglePending}
                        onClick={() => changeStatus({ id: step.id, isActive: !step.is_active })}
                        title={step.is_active ? t('إيقاف الخطوة') : t('تفعيل الخطوة')}
                        aria-label={step.is_active ? t('إيقاف الخطوة') : t('تفعيل الخطوة')}
                        className={cn(
                          'relative mx-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                          step.is_active ? 'bg-brand-green' : 'bg-navy-200'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
                            step.is_active
                              ? 'translate-x-[22px] rtl:-translate-x-[22px]'
                              : 'translate-x-0.5 rtl:-translate-x-0.5'
                          )}
                        />
                      </button>

                      <Can permission="transport-trip-steps.update">
                        <button
                          type="button"
                          onClick={() => setEditing(step)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-brand-steel hover:bg-navy-50 hover:text-navy-700"
                          title={t('تعديل')}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </Can>
                      {!step.is_system && <Can permission="transport-trip-steps.destroy">
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`${t('هل أنت متأكد من حذف')} "${step.name_ar}"؟`)) {
                              if (editing?.id === step.id) setEditing(null)
                              deleteStep(step.id)
                            }
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-brand-steel hover:bg-red-50 hover:text-red-600"
                          title={t('حذف')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </Can>}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        {showForm && (
          <div className="lg:sticky lg:top-4">
            <TripStepForm editing={editing} onDone={() => setEditing(null)} />
          </div>
        )}
      </div>
    </TransportListPageLayout>
  )
}

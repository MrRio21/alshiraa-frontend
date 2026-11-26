import { useState } from 'react'
import { Container, Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  CONTAINER_SIZE_LABELS,
  CONTAINER_SIZES,
  CONTAINER_TYPE_LABELS,
  CONTAINER_TYPES,
  containerSizeLabel,
  containerTypeLabel,
  type ContainerSize,
  type ContainerType,
} from '../../constants/transportShipment.constants'
import { t } from '@/i18n/t'
import { FormSectionCard } from '../shared/FormSectionCard'
import {
  useAddTransportShipmentContainer,
  useRemoveTransportShipmentContainer,
  useSetTransportShipmentReturnDate,
  useUpdateTransportShipmentContainer,
} from '../../hooks/useTransportShipments'
import type { TransportWorkQueueContainer } from '../../types/transportWorkQueue.type'
import { commonReturnDate, toDateInput } from '../../utils/transportShipmentForm.helpers'

interface Props {
  shipmentId: number
  containers: TransportWorkQueueContainer[]
  canEdit: boolean
}

export function TransportShipmentContainersCard({ shipmentId, containers, canEdit }: Props) {
  const [bulkDate, setBulkDate] = useState(() => commonReturnDate(containers))
  const [newNumber, setNewNumber] = useState('')
  const [newSize, setNewSize] = useState<ContainerSize | ''>('')
  const [newType, setNewType] = useState<ContainerType | ''>('')
  const [addError, setAddError] = useState<string | null>(null)

  const setReturnDate = useSetTransportShipmentReturnDate(shipmentId)
  const addContainer = useAddTransportShipmentContainer(shipmentId)
  const updateContainer = useUpdateTransportShipmentContainer(shipmentId)
  const removeContainer = useRemoveTransportShipmentContainer(shipmentId)

  const submitNewContainer = () => {
    if (!newNumber.trim()) {
      setAddError(t('رقم الحاوية مطلوب'))
      return
    }
    setAddError(null)
    addContainer.mutate(
      {
        container_number: newNumber.trim(),
        container_size: newSize || null,
        container_type: newType || null,
        return_due_date: bulkDate || null,
      },
      {
        onSuccess: () => {
          setNewNumber('')
          setNewSize('')
          setNewType('')
        },
        onError: (error) => {
          const messages = getValidationErrors(error)
          setAddError(
            messages?.container_number?.[0] ??
              messages?.container_size?.[0] ??
              messages?.container_type?.[0] ??
              getErrorMessage(error, t('تعذر إضافة الحاوية'))
          )
        },
      }
    )
  }

  return (
    <FormSectionCard icon={<Container className="h-5 w-5" />} title={t('الحاويات')}>
      {canEdit ? (
        <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg bg-slate-50 p-3">
          <div className="space-y-1">
            <Label className="text-xs">{t('موعد رجوع كل الحاويات')}</Label>
            <Input type="date" value={bulkDate} onChange={(event) => setBulkDate(event.target.value)} />
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={setReturnDate.isPending || containers.length === 0}
            onClick={() => setReturnDate.mutate({ return_due_date: bulkDate || null })}
          >
            {setReturnDate.isPending ? (
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="me-2 h-4 w-4" />
            )}
            {t('تطبيق على كل الحاويات')}
          </Button>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500">
              <th className="px-3 py-2 text-start font-semibold">{t('رقم الحاوية')}</th>
              <th className="px-3 py-2 text-start font-semibold">{t('الحجم')}</th>
              <th className="px-3 py-2 text-start font-semibold">{t('النوع')}</th>
              <th className="px-3 py-2 text-start font-semibold">{t('موعد الرجوع')}</th>
              {canEdit ? <th className="px-3 py-2" /> : null}
            </tr>
          </thead>
          <tbody>
            {containers.map((container) => (
              <tr key={container.id} className="border-b border-slate-100 last:border-0">
                <td className="px-3 py-2 font-mono" dir="ltr">
                  {container.container_number}
                </td>
                <td className="px-3 py-2" dir="ltr">
                  {containerSizeLabel(container.container_size)}
                </td>
                <td className="px-3 py-2">{t(containerTypeLabel(container.container_type))}</td>
                <td className="px-3 py-2">
                  {canEdit ? (
                    <Input
                      type="date"
                      className="h-8 w-40"
                      defaultValue={toDateInput(container.return_due_at)}
                      key={container.return_due_at ?? 'none'}
                      onBlur={(event) => {
                        const next = event.target.value
                        if (next === toDateInput(container.return_due_at)) return
                        updateContainer.mutate({
                          containerId: container.id,
                          payload: { return_due_date: next || null },
                        })
                      }}
                      aria-label={t('موعد الرجوع')}
                    />
                  ) : (
                    toDateInput(container.return_due_at) || '—'
                  )}
                </td>
                {canEdit ? (
                  <td className="px-3 py-2 text-end">
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                      disabled={removeContainer.isPending}
                      onClick={() => {
                        if (window.confirm(t('حذف هذه الحاوية من الشحنة؟'))) {
                          removeContainer.mutate(container.id)
                        }
                      }}
                      aria-label={t('حذف الحاوية')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
            {containers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                  {t('لا توجد حاويات')}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {canEdit ? (
        <div className="mt-4 flex flex-wrap items-start gap-3">
          <div className="space-y-1">
            <Input
              value={newNumber}
              onChange={(event) => setNewNumber(event.target.value)}
              placeholder={t('رقم الحاوية')}
              dir="ltr"
              className="w-48 uppercase"
            />
            {addError ? <p className="text-xs text-red-500">{addError}</p> : null}
          </div>
          <select
            value={newSize}
            onChange={(event) => setNewSize(event.target.value as ContainerSize | '')}
            className="input w-28"
            dir="ltr"
            aria-label={t('الحجم')}
          >
            <option value="">{t('الحجم')}</option>
            {CONTAINER_SIZES.map((size) => (
              <option key={size} value={size}>
                {CONTAINER_SIZE_LABELS[size]}
              </option>
            ))}
          </select>
          <select
            value={newType}
            onChange={(event) => setNewType(event.target.value as ContainerType | '')}
            className="input w-44"
            aria-label={t('النوع')}
          >
            <option value="">{t('النوع')}</option>
            {CONTAINER_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(CONTAINER_TYPE_LABELS[type])}
              </option>
            ))}
          </select>
          <Button type="button" variant="outline" disabled={addContainer.isPending} onClick={submitNewContainer}>
            {addContainer.isPending ? (
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="me-2 h-4 w-4" />
            )}
            {t('إضافة حاوية')}
          </Button>
        </div>
      ) : null}
    </FormSectionCard>
  )
}

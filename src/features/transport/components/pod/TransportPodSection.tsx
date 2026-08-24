import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Loader2, Pencil, Plus } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import {
  useCreateTransportPod,
  useTransportPod,
  useUpdateTransportPod,
} from '../../hooks/useTransportPod'
import { isPodNotFoundError } from '../../api/transportPodService'
import { isPodLocked } from '../../utils/transportPod.helpers'
import type { CreateTransportPodPayload, TransportPod } from '../../types/transportPod.type'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import { TransportPodAttachments } from './TransportPodAttachments'
import { TransportPodDetails } from './TransportPodDetails'
import { TransportPodForm } from './TransportPodForm'
import { PodPdfActions } from './PodPdfActions'

interface TransportPodSectionProps {
  trip: TransportTrip
  enabled?: boolean
}

export function TransportPodSection({ trip, enabled = true }: TransportPodSectionProps) {
  const isDelivered = trip.status === 'delivered' || trip.status === 'completed'
  const shouldFetchPod = enabled && isDelivered
  const {
    data: pod,
    isLoading,
    error,
    refetch,
    isFetched,
  } = useTransportPod(trip.id, shouldFetchPod)
  const podMissing = isPodNotFoundError(error) || (!pod && isFetched && !error)

  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const { mutate: createPod, isPending: isCreating } = useCreateTransportPod()
  const { mutate: updatePod, isPending: isUpdating } = useUpdateTransportPod()

  if (!isDelivered) {
    return (
      <div className="card p-6">
        <h2 className="font-semibold text-slate-800 mb-2">إثبات التسليم (POD)</h2>
        <p className="text-sm text-slate-500">
          لا يمكن إنشاء إثبات التسليم قبل اكتمال تسليم الرحلة.
        </p>
      </div>
    )
  }

  if (shouldFetchPod && isLoading) {
    return (
      <div className="card p-6 flex items-center justify-center min-h-[160px]">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (shouldFetchPod && error && !pod && !isPodNotFoundError(error)) {
    return (
      <div className="card p-6 space-y-2">
        <h2 className="font-semibold text-slate-800">إثبات التسليم (POD)</h2>
        <p className="text-sm text-red-500">تعذر تحميل إثبات التسليم</p>
        <p className="text-xs text-slate-500">{getErrorMessage(error)}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
          إعادة المحاولة
        </Button>
      </div>
    )
  }

  if (podMissing || !pod) {
    return (
      <div className="card p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-slate-800">إثبات التسليم (POD)</h2>
          <p className="text-sm text-slate-500 mt-1">
            بعد إنشاء إثبات التسليم ورفع المرفقات وتوليد PDF يمكن متابعة جاهزية الفوترة لاحقاً.
          </p>
        </div>

        <Can permission={TRANSPORT_POD_PERMISSIONS.store}>
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 ml-2" />
            إنشاء إثبات التسليم
          </Button>
        </Can>

        <CreatePodDialog
          trip={trip}
          open={createOpen}
          onOpenChange={setCreateOpen}
          isPending={isCreating}
          formError={formError}
          onSubmit={(payload) => {
            setFormError(null)
            createPod(
              { tripId: trip.id, orderId: trip.transport_order_id, data: payload },
              {
                onSuccess: () => setCreateOpen(false),
                onError: (err) => {
                  if (!getValidationErrors(err)) {
                    setFormError(getErrorMessage(err, 'فشل إنشاء إثبات التسليم'))
                  }
                },
              }
            )
          }}
        />
      </div>
    )
  }

  const locked = isPodLocked(pod)

  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-semibold text-slate-800">إثبات التسليم (POD)</h2>
          <span className="text-sm font-mono text-slate-600" dir="ltr">
            {pod.pod_number}
          </span>
          {locked && <StatusBadge variant="warning" label="مقفل" />}
        </div>

        <Can permission={TRANSPORT_POD_PERMISSIONS.update}>
          {pod.editable && (
            <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4 ml-2" />
              تعديل
            </Button>
          )}
        </Can>
      </div>

      <div className="p-6 space-y-6">
        {locked && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md px-3 py-2">
            تم قفل إثبات التسليم بعد توليد ملف PDF
            {pod.pdf_generated_at
              ? ` — ${formatTransportDateTime(pod.pdf_generated_at)}`
              : ''}
          </p>
        )}

        <TransportPodDetails pod={pod} />
        <PodPdfActions pod={pod} tripId={trip.id} orderId={trip.transport_order_id} />

        <Can permission={TRANSPORT_POD_PERMISSIONS.show}>
          <TransportPodAttachments tripId={trip.id} orderId={trip.transport_order_id} pod={pod} />
        </Can>
      </div>

      <EditPodDialog
        trip={trip}
        pod={pod}
        open={editOpen}
        onOpenChange={setEditOpen}
        isPending={isUpdating}
        formError={formError}
        onSubmit={(payload) => {
          setFormError(null)
          updatePod(
            { tripId: trip.id, orderId: trip.transport_order_id, data: payload },
            {
              onSuccess: () => setEditOpen(false),
              onError: (err) => {
                if (!getValidationErrors(err)) {
                  setFormError(getErrorMessage(err, 'فشل تحديث إثبات التسليم'))
                }
              },
            }
          )
        }}
      />
    </div>
  )
}

interface PodDialogBaseProps {
  trip: TransportTrip
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending: boolean
  formError: string | null
  onSubmit: (payload: CreateTransportPodPayload) => void
}

function CreatePodDialog({
  open,
  onOpenChange,
  isPending,
  formError,
  onSubmit,
}: PodDialogBaseProps) {
  const formId = 'create-pod-form'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>إنشاء إثبات التسليم</DialogTitle>
        </DialogHeader>

        <TransportPodForm
          mode="create"
          formId={formId}
          actualDeliveryAt={null}
          onSubmit={onSubmit}
        />

        {formError && (
          <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{formError}</p>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            تراجع
          </Button>
          <Button type="submit" form={formId} disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
                جارٍ الحفظ...
              </>
            ) : (
              'إنشاء'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface EditPodDialogProps extends PodDialogBaseProps {
  pod: TransportPod
}

function EditPodDialog({
  pod,
  open,
  onOpenChange,
  isPending,
  formError,
  onSubmit,
}: EditPodDialogProps) {
  const formId = 'edit-pod-form'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>تعديل إثبات التسليم</DialogTitle>
        </DialogHeader>

        <TransportPodForm
          mode="edit"
          pod={pod}
          formId={formId}
          disabled={!pod.editable}
          onSubmit={onSubmit}
        />

        {formError && (
          <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{formError}</p>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            تراجع
          </Button>
          <Button type="submit" form={formId} disabled={isPending || !pod.editable}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
                جارٍ الحفظ...
              </>
            ) : (
              'حفظ'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

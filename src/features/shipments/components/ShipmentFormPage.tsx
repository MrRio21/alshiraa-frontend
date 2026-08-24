import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, Controller, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Package,
  Anchor,
  Users,
  Ship,
  ClipboardCheck,
  Container,
  FileText,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useShipment } from '../hooks/useShipments'
import { useLatestShipmentNumber } from '../hooks/useLatestShipmentNumber'
import { shipmentSchema, type ShipmentFormInput } from '../schemas/shipment.schema'
import { createShipmentDefaults, resizeContainerCards, shipmentToFormValues, MAX_WIZARD_CONTAINER_CARDS } from '../utils/shipmentFormUtils'
import { toShipmentPayload, toShipmentUpdatePayload } from '../utils/shipmentPayload'
import { getValidContainers, syncContainersForShipment } from '../utils/containerSync'
import {
  canCorrectReception,
  canEditOperationShipment,
  isOperationStage,
  usesContainers,
} from '../utils/shipmentWorkflow'
import { formatBayanNumberDisplay } from './detail/BayanDisplayCard'
import { userFacingError } from '../utils/shipmentDetailPresentation'
import { useAuthStore } from '@/store/authStore'
import {
  existingDocumentToSlot,
  uploadPendingWizardDocuments,
  wizardDocumentsMissingType,
  type WizardDocumentSlot,
} from '../utils/wizardDocuments'
import { shipmentService } from '../api/shipmentService'
import { shipmentDocumentService } from '../api/clearanceWorkflowServices'
import { shipmentKeys } from '@/lib/query-keys'
import { FormSection } from '@/components/shared/FormSection'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { SubClientSelect } from '@/features/client-branches/components/SubClientSelect'
import { PortSelect } from '@/features/ports/components/PortSelect'
import { TerminalSelect } from '@/features/terminals/components/TerminalSelect'
import { ShippingLineSelect } from '@/features/shipping-lines/components/ShippingLineSelect'
import { FreightForwarderSelect } from '@/features/freight-forwarders/components/FreightForwarderSelect'
import { AgentSelect } from '@/features/agents/components/AgentSelect'
import { SupplierSelect } from '@/features/suppliers/components/SupplierSelect'
import { useClient } from '@/features/clients/hooks/useClient'
import { useClientBranches } from '@/features/client-branches/hooks/useClientBranches'
import { usePorts } from '@/features/ports/hooks/usePorts'
import { useTerminals } from '@/features/terminals/hooks/useTerminals'
import { useAgents } from '@/features/agents/hooks/useAgents'
import { useShippingLines } from '@/features/shipping-lines/hooks/useShippingLines'
import { useFreightForwarders } from '@/features/freight-forwarders/hooks/useFreightForwarders'
import { useSuppliers } from '@/features/suppliers/hooks/useSuppliers'
import {
  CARGO_FORM_LABELS,
  CARGO_FORMS,
  OPERATION_TYPE_LABELS,
  OPERATION_TYPES,
  SHIPMENT_MODE_LABELS,
  SHIPMENT_MODES,
} from '../utils/shipmentLabels'
import { ShipmentWizardDocumentsStep } from './ShipmentWizardDocumentsStep'
import { ShipmentWizardContainersStep } from './wizard/ShipmentWizardContainersStep'
import { ShipmentWizardReviewStep } from './wizard/ShipmentWizardReviewStep'

type OperationWizardStepKey =
  | 'basics'
  | 'parties'
  | 'shipping'
  | 'containers'
  | 'documents'
  | 'review'

const ALL_WIZARD_STEPS: Array<{
  key: OperationWizardStepKey
  label: string
  icon: typeof Package
}> = [
  { key: 'basics', label: 'البيانات الأساسية والموانئ', icon: Package },
  { key: 'parties', label: 'الأطراف', icon: Users },
  { key: 'shipping', label: 'بيانات الشحن', icon: Ship },
  { key: 'containers', label: 'الحاويات', icon: Container },
  { key: 'documents', label: 'المستندات — اختياري', icon: FileText },
  { key: 'review', label: 'المراجعة والحفظ', icon: ClipboardCheck },
]

const STEP_FIELDS: Record<OperationWizardStepKey, (keyof ShipmentFormInput)[]> = {
  basics: [
    'transaction_number',
    'operation_type',
    'shipment_mode',
    'cargo_form',
    'transaction_date',
    'port_of_loading_id',
    'port_of_entry_id',
    'terminal_id',
  ],
  parties: ['client_id'],
  shipping: ['bl_number'],
  containers: [],
  documents: [],
  review: [],
}

function getVisibleWizardSteps(containerCargo: boolean) {
  return ALL_WIZARD_STEPS.filter((item) => item.key !== 'containers' || containerCargo)
}

const optionalNumber = {
  setValueAs: (value: string) =>
    value === '' || Number.isNaN(Number(value)) ? null : Number(value),
}

function findFirstErrorStep(
  errors: FieldErrors<ShipmentFormInput>,
  visible: Array<{ key: OperationWizardStepKey }>
): OperationWizardStepKey {
  if (errors.containers && visible.some((item) => item.key === 'containers')) {
    return 'containers'
  }
  for (const item of visible) {
    if (STEP_FIELDS[item.key].some((field) => errors[field])) return item.key
  }
  return visible[0]?.key ?? 'basics'
}

function entityName(
  items: Array<{ id: number; name_ar?: string; name?: string | null }> | undefined,
  id: number | null | undefined
): string | undefined {
  if (!id) return undefined
  const item = items?.find((entry) => entry.id === id)
  return item?.name_ar || item?.name || undefined
}

export function ShipmentFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const routeId = id ? parseInt(id, 10) : 0
  const isRouteEdit = routeId > 0

  const [stepKey, setStepKey] = useState<OperationWizardStepKey>('basics')
  const [docSlots, setDocSlots] = useState<WizardDocumentSlot[]>([])
  const [createdId, setCreatedId] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const createdInSessionRef = useRef(false)
  const documentsLoadedRef = useRef(false)
  const submitIntentRef = useRef(false)
  const originalClientIdRef = useRef<number | null>(null)

  const savedId = createdId ?? (isRouteEdit ? routeId : 0)
  const isExisting = savedId > 0

  const hasUpdate = useAuthStore((state) => state.hasPermission('shipments.update'))
  const hasOverride = useAuthStore((state) =>
    state.hasPermission('shipments.override-operation-lock')
  )
  const user = useAuthStore((state) => state.user)
  const { data: shipment, isLoading, isError } = useShipment(isRouteEdit ? routeId : undefined)
  const { data: nextNumber } = useLatestShipmentNumber(!isRouteEdit && !createdId)
  const isCorrection = canCorrectReception(shipment, hasUpdate, hasOverride)
  const canAccessForm =
    !isRouteEdit ||
    canEditOperationShipment(shipment, hasUpdate, user) ||
    isCorrection
  const stageLocked = Boolean(shipment && !isOperationStage(shipment) && !isCorrection)

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    setError,
    trigger,
    formState: { errors },
  } = useForm<ShipmentFormInput>({
    resolver: zodResolver(shipmentSchema),
    defaultValues: createShipmentDefaults(),
    shouldUnregister: false,
  })

  const clientId = watch('client_id')
  const portOfEntryId = watch('port_of_entry_id')
  const cargoForm = watch('cargo_form')
  const containers = watch('containers') ?? []
  const containersCount = watch('containers_count')
  const containerCargo = usesContainers(cargoForm)
  const visibleSteps = useMemo(() => getVisibleWizardSteps(containerCargo), [containerCargo])
  const { data: selectedClient } = useClient(clientId || undefined)

  const { data: portsData } = usePorts({ per_page: 200, status: 'active' })
  const { data: terminalsData } = useTerminals({
    per_page: 200,
    status: 'active',
    port_id: portOfEntryId ?? undefined,
  })
  const { data: agentsData } = useAgents({ per_page: 200, status: 'active' })
  const { data: shippingLinesData } = useShippingLines({ per_page: 200, status: 'active' })
  const { data: freightForwardersData } = useFreightForwarders({
    per_page: 200,
    status: 'active',
  })
  const { data: suppliersData } = useSuppliers({ per_page: 200, status: 'active' })
  const { data: subClientsData } = useClientBranches(
    clientId ? { client_id: clientId, per_page: 200, status: 'active' } : undefined
  )

  useEffect(() => {
    if (!isRouteEdit && nextNumber) {
      setValue('transaction_number', nextNumber)
    }
  }, [isRouteEdit, nextNumber, setValue])

  useEffect(() => {
    if (shipment && originalClientIdRef.current == null) {
      originalClientIdRef.current = shipment.client_id
    }
  }, [shipment])

  useEffect(() => {
    if (shipment && !createdInSessionRef.current) {
      reset(shipmentToFormValues(shipment))
    }
  }, [shipment, reset])

  useEffect(() => {
    if (!isRouteEdit || !routeId || documentsLoadedRef.current) return
    let cancelled = false
    shipmentDocumentService
      .list(routeId)
      .then((response) => {
        if (cancelled) return
        documentsLoadedRef.current = true
        setDocSlots(getPaginatedItems(response).map(existingDocumentToSlot))
      })
      .catch(() => {
        if (!cancelled) documentsLoadedRef.current = true
      })
    return () => {
      cancelled = true
    }
  }, [isRouteEdit, routeId])

  useEffect(() => {
    if (!containerCargo) return
    const requested = Math.max(0, Math.floor(Number(containersCount) || 0))
    if (requested > MAX_WIZARD_CONTAINER_CARDS) {
      setValue('containers_count', MAX_WIZARD_CONTAINER_CARDS)
      return
    }
    const current = watch('containers') ?? []
    const next = resizeContainerCards(current, requested)
    if (next.length !== current.length) {
      setValue('containers', next)
    }
  }, [containerCargo, containersCount, setValue, watch])

  useEffect(() => {
    if (!containerCargo && stepKey === 'containers') {
      setStepKey('documents')
    }
  }, [containerCargo, stepKey])

  useEffect(() => {
    if (!isRouteEdit || !shipment) return
    if (canAccessForm) return
    toast.error(
      isOperationStage(shipment)
        ? 'ليست لديك صلاحية تعديل بيانات الشحنة'
        : 'لا يمكن تعديل بيانات التشغيل بعد مغادرة مرحلة التشغيل'
    )
    navigate(`/shipments/${shipment.id}`, { replace: true })
  }, [canAccessForm, isRouteEdit, shipment, navigate])

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) {
      const message = userFacingError(error, getErrorMessage(error, 'تعذر حفظ الشحنة'))
      setSubmitError(message)
      toast.error(message)
      return
    }
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ShipmentFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
    setStepKey(findFirstErrorStep(fieldErrors as FieldErrors<ShipmentFormInput>, visibleSteps))
  }

  const validateStep = async (targetStep: OperationWizardStepKey): Promise<boolean> => {
    const fieldsToCheck = STEP_FIELDS[targetStep]
    if (fieldsToCheck.length > 0) {
      const ok = await trigger(fieldsToCheck, { shouldFocus: true })
      if (!ok) return false
    }
    if (targetStep === 'containers' && containerCargo) {
      const items = watch('containers') ?? []
      if (items.some((item) => !item.container_number?.trim())) {
        toast.error('رقم الحاوية مطلوب في كل بطاقة')
        return false
      }
      const valid = getValidContainers(items)
      const numbers = valid.map((item) => item.container_number.trim().toLowerCase())
      if (new Set(numbers).size !== numbers.length) {
        toast.error('يوجد رقم حاوية مكرر داخل النموذج')
        return false
      }
    }
    if (targetStep === 'documents') {
      if (wizardDocumentsMissingType(docSlots)) {
        toast.error('نوع المستند مطلوب لكل ملف')
        return false
      }
    }
    return true
  }

  const goNext = async () => {
    const ok = await validateStep(stepKey)
    if (!ok) return
    window.setTimeout(() => {
      setStepKey((current) => {
        const index = visibleSteps.findIndex((item) => item.key === current)
        const next = visibleSteps[Math.min(visibleSteps.length - 1, index + 1)]
        return next?.key ?? current
      })
    }, 0)
  }

  const goBack = () => {
    setStepKey((current) => {
      const index = visibleSteps.findIndex((item) => item.key === current)
      const previous = visibleSteps[Math.max(0, index - 1)]
      return previous?.key ?? current
    })
  }

  const onSubmit = async (data: ShipmentFormInput) => {
    if (!submitIntentRef.current || isSubmitting) return
    submitIntentRef.current = false
    if (wizardDocumentsMissingType(docSlots)) {
      setStepKey('documents')
      toast.error('نوع المستند مطلوب لكل ملف مختار')
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    try {
      let nextId = savedId

      if (!nextId) {
        const created = await shipmentService.create(toShipmentPayload(data))
        nextId = created.id
        createdInSessionRef.current = true
        originalClientIdRef.current = created.client_id ?? data.client_id
        setCreatedId(nextId)
        window.history.replaceState(null, '', `/shipments/${nextId}/edit`)
      } else {
        const originalClientId = originalClientIdRef.current ?? shipment?.client_id ?? data.client_id
        await shipmentService.update(nextId, toShipmentUpdatePayload(data, originalClientId))
      }

      if (usesContainers(data.cargo_form)) {
        await syncContainersForShipment(nextId, data.containers)
      }

      const uploadResult = await uploadPendingWizardDocuments(nextId, docSlots, setDocSlots)
      if (!uploadResult.ok) {
        const names = uploadResult.failed
          .map((slot) => slot.fileName || slot.typeName)
          .join('، ')
        setSubmitError(
          `تم حفظ الشحنة رقم ${nextId} لكن فشل رفع المستندات الاختيارية: ${names}. أعد المحاولة دون إنشاء شحنة جديدة.`
        )
        setStepKey('review')
        setIsSubmitting(false)
        return
      }

      await queryClient.fetchQuery({
        queryKey: shipmentKeys.detail(nextId),
        queryFn: () => shipmentService.getById(nextId),
      })
      await queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
      await queryClient.invalidateQueries({ queryKey: shipmentKeys.myLists() })
      const successMessage = isCorrection
        ? 'تم تصحيح بيانات الاستقبال بنجاح دون تغيير مرحلة الشحنة'
        : isRouteEdit && !createdInSessionRef.current
          ? 'تم حفظ التعديلات'
          : 'تم إنشاء الشحنة بنجاح'
      toast.success(successMessage)
      navigate(`/shipments/${nextId}`)
    } catch (error) {
      applyServerErrors(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isRouteEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isRouteEdit && (isError || !shipment)) {
    return (
      <div className="max-w-4xl mx-auto card p-6 text-center space-y-3">
        <p className="text-slate-700">تعذر تحميل الشحنة</p>
        <Link to="/shipments" className="text-navy-700 text-sm">
          العودة إلى الشحنات
        </Link>
      </div>
    )
  }

  if (isRouteEdit && stageLocked) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        جارٍ فتح صفحة التفاصيل
      </div>
    )
  }

  const values = watch()
  const failedDocs = docSlots.filter((slot) => slot.status === 'failed')
  const submitLabel = failedDocs.length
    ? 'إعادة رفع المستندات'
    : isCorrection
      ? 'حفظ تصحيح بيانات الاستقبال'
      : isExisting && isRouteEdit && !createdInSessionRef.current
        ? 'حفظ التعديلات'
        : 'إنشاء الشحنة'
  const cancelTarget =
    isExisting && savedId > 0 ? `/shipments/${savedId}` : '/shipments'

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up pb-8">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/shipments" className="hover:text-navy-700">
            الشحنات
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>
            {isCorrection ? 'تصحيح بيانات الاستقبال' : isExisting && isRouteEdit ? 'تعديل' : 'إضافة'}
          </span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isCorrection
            ? 'تصحيح بيانات الاستقبال بعد التحويل'
            : isExisting && shipment
              ? `تعديل: ${shipment.transaction_number}`
              : 'إضافة شحنة جديدة'}
        </h1>
        {isCorrection ? (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md p-3 mt-2">
            هذه الشحنة غادرت مرحلة العمليات. يمكنك تصحيح بيانات الاستقبال فقط دون تغيير
            المرحلة الحالية أو الموظف المسؤول أو بيانات البيان.
          </p>
        ) : (
          <p className="text-sm text-slate-500 mt-1">معالج إنشاء تشغيلي — بيانات التشغيل فقط</p>
        )}
      </div>

      <div className="sticky top-0 z-10 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-1 overflow-x-auto">
          {visibleSteps.map((item, index) => {
            const Icon = item.icon
            const active = stepKey === item.key
            const done = visibleSteps.findIndex((step) => step.key === stepKey) > index
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStepKey(item.key)}
                className="flex items-center gap-2 min-w-0 flex-1"
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-full border-2 flex items-center justify-center flex-shrink-0 text-xs font-semibold',
                    active && 'bg-navy-700 border-navy-700 text-white',
                    done && 'bg-green-600 border-green-600 text-white',
                    !active && !done && 'border-slate-300 text-slate-400'
                  )}
                >
                  {done ? <Check className="w-4 h-4" /> : index + 1}
                </div>
                <span
                  className={cn(
                    'text-xs truncate hidden sm:flex items-center gap-1',
                    active && 'text-navy-700 font-semibold',
                    done && 'text-green-600',
                    !active && !done && 'text-slate-400'
                  )}
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  {item.label}
                </span>
                {index < visibleSteps.length - 1 && (
                  <div
                    className={cn(
                      'h-0.5 flex-1 mx-1 hidden md:block',
                      done ? 'bg-green-600' : 'bg-slate-200'
                    )}
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!submitIntentRef.current || stepKey !== 'review' || isSubmitting) return
          void handleSubmit(onSubmit, (formErrors) => {
            submitIntentRef.current = false
            setStepKey(findFirstErrorStep(formErrors, visibleSteps))
          })(e)
        }}
      >
        <div className="card p-6 animate-slide-up space-y-6">
          {submitError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <p>{submitError}</p>
                {createdId ? (
                  <p className="text-xs mt-1">
                    رقم الشحنة المحفوظة: {createdId} — لن يتم إنشاء شحنة أخرى عند إعادة المحاولة.
                  </p>
                ) : null}
              </div>
            </div>
          )}

          {stepKey === 'basics' && (
            <>
              <FormSection title="البيانات الأساسية" icon={Package} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>رقم المعاملة (تلقائي) *</Label>
                  <Input
                    {...register('transaction_number')}
                    dir="ltr"
                    className="font-mono"
                    disabled
                    readOnly
                  />
                  {errors.transaction_number && (
                    <p className="text-sm text-red-500">{errors.transaction_number.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>نوع المعاملة *</Label>
                  <select className="input w-full" {...register('operation_type')}>
                    {OPERATION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {OPERATION_TYPE_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>وسيلة الشحن *</Label>
                  <select className="input w-full" {...register('shipment_mode')}>
                    {SHIPMENT_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {SHIPMENT_MODE_LABELS[mode]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>شكل الحمولة *</Label>
                  <select className="input w-full" {...register('cargo_form')}>
                    {CARGO_FORMS.map((form) => (
                      <option key={form} value={form}>
                        {CARGO_FORM_LABELS[form]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>تاريخ المعاملة</Label>
                  <Input type="date" {...register('transaction_date')} dir="ltr" />
                </div>
              </div>
              <div className="border-t border-slate-200 pt-6 space-y-4">
                <FormSection title="الموانئ والمحطات" icon={Anchor} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>ميناء التحميل</Label>
                    <Controller
                      name="port_of_loading_id"
                      control={control}
                      render={({ field }) => (
                        <PortSelect value={field.value ?? null} onChange={field.onChange} allowEmpty />
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>ميناء الوصول</Label>
                    <Controller
                      name="port_of_entry_id"
                      control={control}
                      render={({ field }) => (
                        <PortSelect
                          value={field.value ?? null}
                          onChange={(next) => {
                            field.onChange(next)
                            setValue('terminal_id', null)
                          }}
                          allowEmpty
                        />
                      )}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>المحطة</Label>
                    <Controller
                      name="terminal_id"
                      control={control}
                      render={({ field }) => (
                        <TerminalSelect
                          value={field.value ?? null}
                          onChange={field.onChange}
                          portId={portOfEntryId}
                          allowEmpty
                        />
                      )}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {stepKey === 'parties' && (
            <>
              <FormSection title="العميل (مطلوب)" icon={Users} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label>العميل *</Label>
                  <Controller
                    name="client_id"
                    control={control}
                    render={({ field }) => (
                      <ClientSelect
                        value={field.value || null}
                        onChange={(next) => {
                          field.onChange(next ?? 0)
                          setValue('sub_client_id', null)
                        }}
                      />
                    )}
                  />
                  {errors.client_id && (
                    <p className="text-sm text-red-500">{errors.client_id.message}</p>
                  )}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>العميل الفرعي</Label>
                  <Controller
                    name="sub_client_id"
                    control={control}
                    render={({ field }) => (
                      <SubClientSelect
                        clientId={clientId || null}
                        value={field.value ?? null}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
                {selectedClient?.default_follow_up_user && (
                  <div className="md:col-span-2 rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm">
                    <span className="text-slate-500">موظف خدمة العملاء (من إعدادات العميل): </span>
                    <span className="font-medium text-slate-800">
                      {selectedClient.default_follow_up_user.name}
                    </span>
                    <p className="text-xs text-slate-400 mt-1">
                      يُعرض للقراءة فقط ويُعيَّن تلقائياً من بيانات العميل — لا يُختار يدوياً هنا.
                    </p>
                  </div>
                )}
              </div>
              <div className="border-t border-slate-200 pt-6 space-y-4">
                <FormSection title="الأطراف الأخرى (اختياري)" icon={Users} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>الوكيل الملاحي المحلي</Label>
                    <Controller
                      name="agent_id"
                      control={control}
                      render={({ field }) => (
                        <AgentSelect value={field.value ?? null} onChange={field.onChange} allowEmpty />
                      )}
                    />
                    <p className="text-xs text-slate-400">
                      يمثل شركة الشحن ويتابع معاملات الوصول وإذن التسليم.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>شركة / خط الشحن</Label>
                    <Controller
                      name="shipping_line_id"
                      control={control}
                      render={({ field }) => (
                        <ShippingLineSelect
                          value={field.value ?? null}
                          onChange={field.onChange}
                          allowEmpty
                        />
                      )}
                    />
                    <p className="text-xs text-slate-400">
                      الناقل البحري أو الجوي المسؤول عن نقل الشحنة.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>وكيل الشحن</Label>
                    <Controller
                      name="freight_forwarder_id"
                      control={control}
                      render={({ field }) => (
                        <FreightForwarderSelect
                          value={field.value ?? null}
                          onChange={field.onChange}
                          allowEmpty
                        />
                      )}
                    />
                    <p className="text-xs text-slate-400">وسيط يرتب الحجز والشحن والمستندات.</p>
                  </div>
                  <div className="space-y-2">
                    <Label>المورد</Label>
                    <Controller
                      name="supplier_id"
                      control={control}
                      render={({ field }) => (
                        <SupplierSelect
                          value={field.value ?? null}
                          onChange={field.onChange}
                          allowEmpty
                        />
                      )}
                    />
                    <p className="text-xs text-slate-400">البائع أو مصدر البضاعة.</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {stepKey === 'shipping' && (
            <>
              <FormSection title="بيانات الشحن" icon={Ship} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>رقم البوليصة (B/L) *</Label>
                  <Input {...register('bl_number')} dir="ltr" />
                  {errors.bl_number && (
                    <p className="text-sm text-red-500">{errors.bl_number.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>رقم البيان</Label>
                  <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800" dir="ltr">
                    {formatBayanNumberDisplay(shipment?.bayan_number)}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>تاريخ الوصول المتوقع</Label>
                  <Input type="date" {...register('expected_arrival_date')} dir="ltr" />
                </div>
                <div className="space-y-2">
                  <Label>تاريخ الشحن</Label>
                  <Input type="date" {...register('shipping_date')} dir="ltr" />
                </div>
                <div className="space-y-2">
                  <Label>الوزن الإجمالي (kg)</Label>
                  <Input type="number" step="0.01" min={0} dir="ltr" {...register('gross_weight', optionalNumber)} />
                </div>
                <div className="space-y-2">
                  <Label>الوزن الصافي (kg)</Label>
                  <Input type="number" step="0.01" min={0} dir="ltr" {...register('net_weight', optionalNumber)} />
                </div>
                <div className="space-y-2">
                  <Label>الحجم (CBM)</Label>
                  <Input type="number" step="0.01" min={0} dir="ltr" {...register('volume_cbm', optionalNumber)} />
                </div>
                <div className="space-y-2">
                  <Label>عدد الحاويات</Label>
                  <Input
                    type="number"
                    min={0}
                    dir="ltr"
                    {...register('containers_count', optionalNumber)}
                  />
                  {containerCargo && (
                    <p className="text-xs text-slate-400">
                      أدخل العدد لإنشاء بطاقة لكل حاوية في الخطوة التالية.
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>عدد الطرود</Label>
                  <Input type="number" min={0} dir="ltr" {...register('packages_count', optionalNumber)} />
                </div>
              </div>
            </>
          )}

          {stepKey === 'containers' && containerCargo && (
            <>
              <FormSection
                title={`الحاويات (${containers.length})`}
                icon={Container}
                description="بطاقات تُنشأ حسب العدد المدخل في بيانات الشحن. أدخل بيانات كل حاوية مباشرة دون نافذة منبثقة."
              />
              <ShipmentWizardContainersStep
                containers={containers}
                disabled={stageLocked}
                onChange={(next) => {
                  setValue('containers', next)
                  setValue('containers_count', next.length)
                }}
              />
              {errors.containers && (
                <p className="text-sm text-red-500">تحقق من أرقام الحاويات المدخلة</p>
              )}
            </>
          )}

          {stepKey === 'documents' && (
            <>
              <FormSection
                title="المستندات — اختياري"
                icon={FileText}
                description="يمكن إنشاء الشحنة دون مستندات. إذا رُفع ملف فيجب تحديد نوع المستند."
              />
              <ShipmentWizardDocumentsStep
                slots={docSlots}
                onChange={setDocSlots}
                onRemoveUploaded={async (slot) => {
                  if (!savedId || !slot.uploadedId) return
                  await shipmentDocumentService.remove(savedId, slot.uploadedId)
                }}
              />
            </>
          )}

          {stepKey === 'review' && (
            <>
              <FormSection title="المراجعة والحفظ" icon={ClipboardCheck} />
              <ShipmentWizardReviewStep
                values={values}
                bayanNumber={shipment?.bayan_number}
                clientName={selectedClient?.name_ar ?? selectedClient?.name}
                subClientName={entityName(getPaginatedItems(subClientsData), values.sub_client_id)}
                customerServiceName={selectedClient?.default_follow_up_user?.name}
                portOfLoadingName={entityName(getPaginatedItems(portsData), values.port_of_loading_id)}
                portOfEntryName={entityName(getPaginatedItems(portsData), values.port_of_entry_id)}
                terminalName={entityName(getPaginatedItems(terminalsData), values.terminal_id)}
                agentName={entityName(getPaginatedItems(agentsData), values.agent_id)}
                shippingLineName={entityName(getPaginatedItems(shippingLinesData), values.shipping_line_id)}
                freightForwarderName={entityName(
                  getPaginatedItems(freightForwardersData),
                  values.freight_forwarder_id
                )}
                supplierName={entityName(getPaginatedItems(suppliersData), values.supplier_id)}
                documents={docSlots}
              />
            </>
          )}
        </div>

        <div className="flex items-center justify-between mt-4">
          <Button
            type="button"
            variant="outline"
            className="btn-secondary"
            disabled={isSubmitting}
            onClick={() => {
              if (stepKey === 'basics') {
                navigate(cancelTarget)
                return
              }
              goBack()
            }}
          >
            <ChevronRight className="w-4 h-4" />
            {stepKey === 'basics' ? 'إلغاء' : 'السابق'}
          </Button>
          <Button
            type="button"
            className={cn('btn-primary', stepKey !== 'review' ? '' : 'hidden')}
            onClick={() => void goNext()}
            disabled={isSubmitting}
          >
            التالي
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            type="submit"
            className={cn('btn-primary', stepKey === 'review' ? '' : 'hidden')}
            disabled={isSubmitting}
            onClick={() => {
              submitIntentRef.current = true
            }}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {submitLabel}
          </Button>
          {stepKey === 'review' && (
            <Button
              type="button"
              variant="outline"
              className="btn-secondary"
              disabled={isSubmitting}
              onClick={() => navigate(cancelTarget)}
            >
              إلغاء
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}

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
import { SUPER_ROLES, useAuthStore } from '@/store/authStore'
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
import { useResourceOptions } from '@/lib/resourceOptions'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { SubClientSelect } from '@/features/client-branches/components/SubClientSelect'
import { PortSelect } from '@/features/ports/components/PortSelect'
import { TerminalSelect } from '@/features/terminals/components/TerminalSelect'
import { ShippingLineSelect } from '@/features/shipping-lines/components/ShippingLineSelect'
import { FreightForwarderSelect } from '@/features/freight-forwarders/components/FreightForwarderSelect'
import { AgentSelect } from '@/features/agents/components/AgentSelect'
import { BrokerSelect } from '@/features/brokers/components/BrokerSelect'
import { EmployeeUserSelect } from './shared/EmployeeUserSelect'
import { isOperationSession } from '../utils/shipmentDepartmentSession'
import { useDepartments } from '@/features/departments/hooks/useDepartments'
import { OPERATION_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import { SupplierSelect } from '@/features/suppliers/components/SupplierSelect'
import { useClient } from '@/features/clients/hooks/useClient'
import {
  CARGO_FORM_LABELS,
  CARGO_FORMS,
  HOUSE_BL_LABEL,
  OPERATION_TYPE_LABELS,
  showsHouseBl,
  OPERATION_TYPES,
  SHIPMENT_MODE_LABELS,
  SHIPMENT_MODES,
} from '../utils/shipmentLabels'
import { ShipmentWizardDocumentsStep } from './ShipmentWizardDocumentsStep'
import { ShipmentWizardContainersStep } from './wizard/ShipmentWizardContainersStep'
import { ShipmentWizardReviewStep } from './wizard/ShipmentWizardReviewStep'
import { t } from '@/i18n/t'
import { localizedName } from '@/i18n/locale'

type OperationWizardStepKey = 'details' | 'attachments' | 'review'

function getVisibleWizardSteps(containerCargo: boolean): Array<{
  key: OperationWizardStepKey
  label: string
  hint: string
  icon: typeof Package
}> {
  return [
    {
      key: 'details',
      label: t('بيانات الشحنة'),
      hint: t('التشغيل والأطراف والشحن'),
      icon: Package,
    },
    {
      key: 'attachments',
      label: containerCargo ? t('الحاويات والمستندات') : t('المستندات'),
      hint: containerCargo ? t('بطاقات الحاويات والمرفقات') : t('مرفقات اختيارية'),
      icon: containerCargo ? Container : FileText,
    },
    {
      key: 'review',
      label: t('المراجعة'),
      hint: t('تأكيد ثم حفظ'),
      icon: ClipboardCheck,
    },
  ]
}

const STEP_FIELDS: Record<OperationWizardStepKey, (keyof ShipmentFormInput)[]> = {
  details: [
    'transaction_number',
    'operation_type',
    'shipment_mode',
    'cargo_form',
    'transaction_date',
    'port_of_loading_id',
    'port_of_entry_id',
    'terminal_id',
    'client_id',
    'bl_number',
    'secondary_bl_number',
  ],
  attachments: [],
  review: ['operation_assignee_id'],
}

const optionalNumber = {
  setValueAs: (value: string) =>
    value === '' || Number.isNaN(Number(value)) ? null : Number(value),
}

function findFirstErrorStep(
  errors: FieldErrors<ShipmentFormInput>,
  visible: Array<{ key: OperationWizardStepKey }>
): OperationWizardStepKey {
  if (errors.containers && visible.some((item) => item.key === 'attachments')) {
    return 'attachments'
  }
  for (const item of visible) {
    if (STEP_FIELDS[item.key].some((field) => errors[field])) return item.key
  }
  return visible[0]?.key ?? 'details'
}

function entityName(
  items: Array<{ id: number; name_ar?: string | null; name_en?: string | null; name?: string | null }> | undefined,
  id: number | null | undefined
): string | undefined {
  if (!id) return undefined
  const item = items?.find((entry) => entry.id === id)
  if (!item) return undefined
  const name = localizedName(item)
  return name === '—' ? undefined : name
}

export function ShipmentFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const routeId = id ? parseInt(id, 10) : 0
  const isRouteEdit = routeId > 0

  const [stepKey, setStepKey] = useState<OperationWizardStepKey>('details')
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
  const canEditTransactionNumber = useAuthStore((state) => state.hasRole([...SUPER_ROLES]))
  const canListDepartments = useAuthStore((state) => state.hasPermission('departments.index'))
  const needsOperationPicker = !isExisting && !isOperationSession(user)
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
    getValues,
    formState: { errors },
  } = useForm<ShipmentFormInput>({
    resolver: zodResolver(shipmentSchema),
    defaultValues: createShipmentDefaults(),
    shouldUnregister: false,
  })

  const clientId = watch('client_id')
  const portOfEntryId = watch('port_of_entry_id')
  const cargoForm = watch('cargo_form')
  const shipmentMode = watch('shipment_mode')
  const containers = watch('containers') ?? []
  const containersCount = watch('containers_count')
  const containerCargo =
    usesContainers(cargoForm) && shipmentMode !== 'air'
  const showContainersSection = containerCargo && containers.length > 0
  const visibleSteps = useMemo(
    () => getVisibleWizardSteps(showContainersSection),
    [showContainersSection]
  )
  const { data: selectedClient } = useClient(clientId || undefined)

  const { data: portsData } = useResourceOptions('ports')
  const { data: terminalsData } = useResourceOptions(
    'terminals',
    portOfEntryId ? { port_id: portOfEntryId } : undefined
  )
  const { data: agentsData } = useResourceOptions('agents')
  const { data: brokersData } = useResourceOptions('brokers')
  const { data: shippingLinesData } = useResourceOptions('shipping-lines')
  const { data: freightForwardersData } = useResourceOptions('freight-forwarders')
  const { data: suppliersData } = useResourceOptions('suppliers', undefined, { enabled: isRouteEdit })
  const { data: subClientsData } = useResourceOptions(
    'sub-clients',
    clientId ? { client_id: clientId } : undefined,
    { enabled: Boolean(clientId) }
  )
  const { data: departmentsData } = useDepartments(
    { per_page: 200 },
    { enabled: canListDepartments && needsOperationPicker }
  )
  const operationDepartmentId = needsOperationPicker
    ? getPaginatedItems(departmentsData).find((department) => department.code === OPERATION_DEPARTMENT_CODE)?.id
    : undefined
  const { data: operationUsersData } = useResourceOptions(
    'users',
    {
      user_type: 'employee',
      ...(operationDepartmentId ? { department_id: operationDepartmentId } : {}),
    },
    { enabled: needsOperationPicker, skipGlobalErrorHandler: true }
  )

  useEffect(() => {
    if (!isRouteEdit && nextNumber) {
      setValue('transaction_number', nextNumber, { shouldValidate: true, shouldDirty: false })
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
    if (showsHouseBl(cargoForm)) return
    setValue('secondary_bl_number', '')
  }, [cargoForm, setValue])

  useEffect(() => {
    if (!isRouteEdit || !shipment) return
    if (canAccessForm) return
    toast.error(
      isOperationStage(shipment)
        ? t('ليست لديك صلاحية تعديل بيانات الشحنة')
        : t('لا يمكن تعديل بيانات التشغيل بعد مغادرة مرحلة التشغيل')
    )
    navigate(`/shipments/${shipment.id}`, { replace: true })
  }, [canAccessForm, isRouteEdit, shipment, navigate])

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) {
      const message = userFacingError(error, getErrorMessage(error, t('تعذر حفظ الشحنة')))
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
    if (
      targetStep === 'review' &&
      needsOperationPicker &&
      !getValues('operation_assignee_id')
    ) {
      setError('operation_assignee_id', {
        type: 'manual',
        message: t('موظف التشغيل مطلوب'),
      })
      return false
    }
    if (targetStep === 'attachments' && showContainersSection) {
      const items = watch('containers') ?? []
      if (items.some((item) => !item.container_number?.trim())) {
        toast.error(t('رقم الحاوية مطلوب في كل بطاقة'))
        return false
      }
      const valid = getValidContainers(items)
      const numbers = valid.map((item) => item.container_number.trim().toLowerCase())
      if (new Set(numbers).size !== numbers.length) {
        toast.error(t('يوجد رقم حاوية مكرر داخل النموذج'))
        return false
      }
    }
    if (targetStep === 'attachments') {
      if (wizardDocumentsMissingType(docSlots)) {
        toast.error(t('نوع المستند مطلوب لكل ملف'))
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
      setStepKey('attachments')
      toast.error(t('نوع المستند مطلوب لكل ملف مختار'))
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    try {
      let nextId = savedId

      if (!nextId) {
        if (needsOperationPicker && !data.operation_assignee_id) {
          setStepKey('review')
          setError('operation_assignee_id', {
            type: 'manual',
            message: t('موظف التشغيل مطلوب'),
          })
          toast.error(t('موظف التشغيل مطلوب'))
          setIsSubmitting(false)
          return
        }
        const payload = toShipmentPayload(data)
        if (!needsOperationPicker) {
          delete payload.operation_assignee_id
        }
        const created = await shipmentService.create(payload)
        nextId = created.id
        createdInSessionRef.current = true
        originalClientIdRef.current = created.client_id ?? data.client_id
        setCreatedId(nextId)
        window.history.replaceState(null, '', `/shipments/${nextId}/edit`)
      } else {
        const originalClientId = originalClientIdRef.current ?? shipment?.client_id ?? data.client_id
        await shipmentService.update(
          nextId,
          toShipmentUpdatePayload(data, originalClientId, { canEditTransactionNumber })
        )
      }

      if (usesContainers(data.cargo_form) && data.shipment_mode !== 'air') {
        try {
          await syncContainersForShipment(nextId, data.containers)
        } catch (error) {
          const detail = userFacingError(error, getErrorMessage(error, t('تعذر حفظ الحاويات')))
          const message = `تم حفظ الشحنة رقم ${nextId} لكن تعذر حفظ الحاويات: ${detail}. أعد المحاولة دون إنشاء شحنة جديدة.`
          setSubmitError(message)
          toast.error(message)
          setStepKey('review')
          setIsSubmitting(false)
          return
        }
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

      try {
        await queryClient.fetchQuery({
          queryKey: shipmentKeys.detail(nextId),
          queryFn: () => shipmentService.getById(nextId),
        })
      } catch {
        // Persistence already succeeded; the detail page will load the shipment.
      }
      await queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
      await queryClient.invalidateQueries({ queryKey: shipmentKeys.myLists() })
      const successMessage = isCorrection
        ? t('تم تصحيح بيانات الاستقبال بنجاح دون تغيير مرحلة الشحنة')
        : isRouteEdit && !createdInSessionRef.current
          ? t('تم حفظ التعديلات')
          : t('تم إنشاء الشحنة بنجاح')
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
        <p className="text-slate-700">{t('تعذر تحميل الشحنة')}</p>
        <Link to="/shipments" className="text-navy-700 text-sm">
          
          {t('العودة إلى الشحنات')}
        </Link>
      </div>
    )
  }

  if (isRouteEdit && stageLocked) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        
        {t('جارٍ فتح صفحة التفاصيل')}
      </div>
    )
  }

  const values = watch()
  const failedDocs = docSlots.filter((slot) => slot.status === 'failed')
  const submitLabel = failedDocs.length
    ? t('إعادة رفع المستندات')
    : isCorrection
      ? t('حفظ تصحيح بيانات الاستقبال')
      : isExisting && isRouteEdit && !createdInSessionRef.current
        ? t('حفظ التعديلات')
        : t('إنشاء الشحنة')
  const cancelTarget =
    isExisting && savedId > 0 ? `/shipments/${savedId}` : '/shipments'
  const currentStepIndex = visibleSteps.findIndex((item) => item.key === stepKey)

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-4 animate-slide-up pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-500">
            <Link to="/shipments" className="hover:text-navy-700">
              
              {t('الشحنات')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>
              {isCorrection ? t('تصحيح بيانات الاستقبال') : isExisting && isRouteEdit ? t('تعديل') : t('إضافة')}
            </span>
          </div>
          <h1 className="break-words text-xl font-bold text-slate-800">
            {isCorrection
              ? t('تصحيح بيانات الاستقبال بعد التحويل')
              : isExisting && shipment
                ? `تعديل: ${shipment.transaction_number}`
                : t('إضافة شحنة جديدة')}
          </h1>
          {isCorrection ? (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md p-3 mt-2">
              
              {t('هذه الشحنة غادرت مرحلة العمليات. يمكنك تصحيح بيانات الاستقبال فقط دون تغيير المرحلة الحالية أو الموظف المسؤول أو بيانات البيان.')}
            </p>
          ) : (
            <p className="text-sm text-slate-500 mt-1">
              
              {t('ثلاث خطوات فقط: البيانات، المرفقات، ثم المراجعة والحفظ')}
            </p>
          )}
        </div>
        <p className="text-xs text-slate-400">
          
          {t('الخطوة')} {currentStepIndex + 1}  {t('من')} {visibleSteps.length}
        </p>
      </div>

      <div className="sticky top-14 z-10 min-w-0 card p-1.5">
        <div className="grid grid-cols-3 gap-1">
          {visibleSteps.map((item, index) => {
            const Icon = item.icon
            const active = stepKey === item.key
            const done = currentStepIndex > index
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStepKey(item.key)}
                className={cn(
                  'min-w-0 rounded-xl px-1.5 py-2 text-right transition-colors sm:px-3 sm:py-2.5',
                  active && 'bg-navy-700 text-white',
                  done && !active && 'bg-green-50 text-green-800',
                  !active && !done && 'text-slate-500 hover:bg-slate-50'
                )}
              >
                <span className="flex min-w-0 items-start gap-1.5 sm:items-center sm:gap-2">
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      active && 'bg-white/15 text-white',
                      done && !active && 'bg-green-600 text-white',
                      !active && !done && 'bg-slate-100 text-slate-500'
                    )}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-start gap-1 text-[11px] font-semibold leading-4 sm:items-center sm:text-sm sm:leading-5">
                      <Icon className="hidden h-3.5 w-3.5 shrink-0 lg:block" />
                      <span className="break-words">{t(item.label)}</span>
                    </span>
                    <span
                      className={cn(
                        'mt-0.5 hidden text-[11px] leading-4 lg:block',
                        active ? 'text-white/75' : 'text-slate-400'
                      )}
                    >
                      {item.hint}
                    </span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-1 px-1.5 text-[11px] leading-4 text-slate-500 lg:hidden">
          {visibleSteps[currentStepIndex]?.hint}
        </p>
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
        <div className="card min-w-0 space-y-4 p-3 animate-slide-up sm:p-5">
          {submitError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <p>{submitError}</p>
                {createdId ? (
                  <p className="text-xs mt-1">
                    
                    {t('رقم الشحنة المحفوظة:')} {createdId}  {t('— لن يتم إنشاء شحنة أخرى عند إعادة المحاولة.')}
                  </p>
                ) : null}
              </div>
            </div>
          )}

          {stepKey === 'details' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                  <FormSection title={t('البيانات الأساسية')} icon={Package} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>{t('رقم المعاملة (تلقائي) *')}</Label>
                      <input type="hidden" {...register('transaction_number')} />
                      <div
                        dir="ltr"
                        className="flex h-10 w-full cursor-not-allowed items-center rounded-md border border-input bg-slate-100 px-3 font-mono text-sm text-slate-800 select-all"
                        aria-readonly="true"
                      >
                        {watch('transaction_number') || '—'}
                      </div>
                      {errors.transaction_number && (
                        <p className="text-sm text-red-500">{errors.transaction_number.message}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('نوع المعاملة *')}</Label>
                      <select className="input w-full" {...register('operation_type')}>
                        {OPERATION_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {t(OPERATION_TYPE_LABELS[type])}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('وسيلة الشحن *')}</Label>
                      <select className="input w-full" {...register('shipment_mode')}>
                        {SHIPMENT_MODES.map((mode) => (
                          <option key={mode} value={mode}>
                            {t(SHIPMENT_MODE_LABELS[mode])}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('شكل الحمولة *')}</Label>
                      <select className="input w-full" {...register('cargo_form')}>
                        {CARGO_FORMS.map((form) => (
                          <option key={form} value={form}>
                            {t(CARGO_FORM_LABELS[form])}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>{t('تاريخ المعاملة')}</Label>
                      <Input type="date" {...register('transaction_date')} dir="ltr" />
                    </div>
                  </div>
                </section>

                <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                  <FormSection title={t('الموانئ والمحطات')} icon={Anchor} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>{t('ميناء التحميل')}</Label>
                      <Controller
                        name="port_of_loading_id"
                        control={control}
                        render={({ field }) => (
                          <PortSelect value={field.value ?? null} onChange={field.onChange} allowEmpty />
                        )}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('ميناء الوصول')}</Label>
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
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>{t('المحطة')}</Label>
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
                </section>
              </div>

              <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                <FormSection title={t('العميل والأطراف')} icon={Users} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t('العميل *')}</Label>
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
                  <div className="space-y-1.5">
                    <Label>{t('العميل الفرعي')}</Label>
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
                    <div className="md:col-span-2 rounded-lg bg-white border border-slate-200 p-3 text-sm">
                      <span className="text-slate-500">{t('موظف خدمة العملاء:')} </span>
                      <span className="font-medium text-slate-800">
                        {selectedClient.default_follow_up_user.name}
                      </span>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label>{t('الوكيل الملاحي المحلي')}</Label>
                    <Controller
                      name="agent_id"
                      control={control}
                      render={({ field }) => (
                        <AgentSelect value={field.value ?? null} onChange={field.onChange} allowEmpty />
                      )}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('الوسيط')}</Label>
                    <Controller
                      name="broker_id"
                      control={control}
                      render={({ field }) => (
                        <BrokerSelect value={field.value ?? null} onChange={field.onChange} allowEmpty />
                      )}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('شركة / خط الشحن')}</Label>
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
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('وكيل الشحن')}</Label>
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
                  </div>
                  {isRouteEdit ? (
                  <div className="space-y-1.5">
                    <Label>{t('المورد')}</Label>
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
                  </div>
                  ) : null}
                </div>
              </section>

              <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                <FormSection title={t('بيانات الشحن')} icon={Ship} />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t('رقم البوليصة (B/L) *')}</Label>
                    <Input {...register('bl_number')} dir="ltr" />
                    {errors.bl_number && (
                      <p className="text-sm text-red-500">{errors.bl_number.message}</p>
                    )}
                  </div>
                  {showsHouseBl(cargoForm) ? (
                    <div className="space-y-1.5">
                      <Label>{HOUSE_BL_LABEL}</Label>
                      <Input {...register('secondary_bl_number')} dir="ltr" />
                      {errors.secondary_bl_number && (
                        <p className="text-sm text-red-500">{errors.secondary_bl_number.message}</p>
                      )}
                    </div>
                  ) : null}
                  <div className="space-y-1.5">
                    <Label>{t('رقم البيان')}</Label>
                    <p className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800" dir="ltr">
                      {formatBayanNumberDisplay(shipment?.bayan_number)}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('تاريخ الوصول المتوقع')}</Label>
                    <Input type="date" {...register('expected_arrival_date')} dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('تاريخ الشحن')}</Label>
                    <Input type="date" {...register('shipping_date')} dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('الوزن الإجمالي (kg)')}</Label>
                    <Input type="number" step="0.01" min={0} dir="ltr" {...register('gross_weight', optionalNumber)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('الوزن الصافي (kg)')}</Label>
                    <Input type="number" step="0.01" min={0} dir="ltr" {...register('net_weight', optionalNumber)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('الحجم (CBM)')}</Label>
                    <Input type="number" step="0.01" min={0} dir="ltr" {...register('volume_cbm', optionalNumber)} />
                  </div>
                  {containerCargo && (
                    <div className="space-y-1.5">
                      <Label>{t('عدد الحاويات')}</Label>
                      <Input
                        type="number"
                        min={0}
                        dir="ltr"
                        {...register('containers_count', optionalNumber)}
                      />
                      <p className="text-xs text-slate-400">{t('يُنشئ بطاقات الحاويات في الخطوة التالية')}</p>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label>{t('عدد الطرود')}</Label>
                    <Input type="number" min={0} dir="ltr" {...register('packages_count', optionalNumber)} />
                  </div>
                </div>
              </section>
            </div>
          )}

          {stepKey === 'attachments' && (
            <div className="space-y-5">
              {showContainersSection && (
                <section className="w-full min-w-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-navy-50 flex items-center justify-center flex-shrink-0">
                      <Container className="w-3.5 h-3.5 text-navy-700" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-700">{t('الحاويات')}</h3>
                        <span className="inline-flex items-center rounded-full bg-navy-700 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                          {containers.length}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{t('أدخل بيانات كل حاوية مباشرة دون نافذة منبثقة.')}</p>
                    </div>
                  </div>
                  <ShipmentWizardContainersStep
                    containers={containers}
                    disabled={stageLocked}
                    onChange={(next) => {
                      setValue('containers', next)
                      setValue('containers_count', next.length)
                    }}
                  />
                  {errors.containers && (
                    <p className="text-sm text-red-500">{t('تحقق من أرقام الحاويات المدخلة')}</p>
                  )}
                </section>
              )}
              <section className="space-y-3">
                <FormSection
                  title={t('المستندات — اختياري')}
                  icon={FileText}
                  description={t('يمكن إنشاء الشحنة دون مستندات. إذا رُفع ملف فيجب تحديد نوع المستند.')}
                />
                <ShipmentWizardDocumentsStep
                  slots={docSlots}
                  onChange={setDocSlots}
                  onRemoveUploaded={async (slot) => {
                    if (!savedId || !slot.uploadedId) return
                    await shipmentDocumentService.remove(savedId, slot.uploadedId)
                  }}
                />
              </section>
            </div>
          )}

          {stepKey === 'review' && (
            <>
              <FormSection title={t('المراجعة والحفظ')} icon={ClipboardCheck} />
              {!isExisting && (
                <section className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                  <FormSection title={t('العميل والأطراف')} icon={Users} />
                  {needsOperationPicker ? (
                    <div className="space-y-1.5">
                      <Label>
                        {t('موظف التشغيل')} <span className="text-red-500">*</span>
                      </Label>
                      <p className="text-xs text-slate-500">
                        {t('يجب تعيين موظف من قسم التشغيل قبل حفظ الشحنة.')}
                      </p>
                      <Controller
                        name="operation_assignee_id"
                        control={control}
                        render={({ field }) => (
                          <EmployeeUserSelect
                            value={field.value ?? null}
                            onChange={field.onChange}
                            departmentId={operationDepartmentId}
                            skipGlobalErrorHandler
                          />
                        )}
                      />
                      {errors.operation_assignee_id && (
                        <p className="text-sm text-red-500">{t(errors.operation_assignee_id.message)}</p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-600">
                      {t('سيتم تعيينك مسؤولاً عن هذه المعاملة في قسم التشغيل.')}
                    </div>
                  )}
                </section>
              )}
              <ShipmentWizardReviewStep
                values={values}
                bayanNumber={shipment?.bayan_number}
                clientName={selectedClient?.name_ar ?? selectedClient?.name}
                subClientName={entityName(subClientsData, values.sub_client_id)}
                customerServiceName={selectedClient?.default_follow_up_user?.name}
                portOfLoadingName={entityName(portsData, values.port_of_loading_id)}
                portOfEntryName={entityName(portsData, values.port_of_entry_id)}
                terminalName={entityName(terminalsData, values.terminal_id)}
                agentName={entityName(agentsData, values.agent_id)}
                brokerName={entityName(brokersData, values.broker_id)}
                shippingLineName={entityName(shippingLinesData, values.shipping_line_id)}
                freightForwarderName={entityName(freightForwardersData, values.freight_forwarder_id)}
                supplierName={
                  isRouteEdit ? entityName(suppliersData, values.supplier_id) : undefined
                }
                operationAssigneeName={
                  needsOperationPicker
                    ? operationUsersData?.find((item) => item.id === values.operation_assignee_id)?.name
                    : !isExisting
                      ? user?.name
                      : undefined
                }
                documents={docSlots}
              />
            </>
          )}
        </div>

        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="outline"
            className="btn-secondary w-full sm:w-auto"
            disabled={isSubmitting}
            onClick={() => {
              if (stepKey === 'details') {
                navigate(cancelTarget)
                return
              }
              goBack()
            }}
          >
            <ChevronRight className="w-4 h-4" />
            {stepKey === 'details' ? t('إلغاء') : t('السابق')}
          </Button>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              className={cn('btn-primary w-full sm:w-auto', stepKey !== 'review' ? '' : 'hidden')}
              onClick={() => void goNext()}
              disabled={isSubmitting}
            >
              
              {t('التالي')}
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              type="submit"
              className={cn('btn-primary w-full sm:w-auto', stepKey === 'review' ? '' : 'hidden')}
              disabled={isSubmitting}
              onClick={() => {
                submitIntentRef.current = true
              }}
            >
              {isSubmitting && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
              {submitLabel}
            </Button>
            {stepKey === 'review' && (
              <Button
                type="button"
                variant="outline"
                className="btn-secondary w-full sm:w-auto"
                disabled={isSubmitting}
                onClick={() => navigate(cancelTarget)}
              >
                
                {t('إلغاء')}
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}

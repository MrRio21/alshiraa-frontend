import { useEffect, useRef, useState } from 'react'
import { useForm, useFieldArray, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Package,
  Anchor,
  Users,
  Ship,
  ClipboardCheck,
  Container,
  Paperclip,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useCreateShipment } from '../hooks/useCreateShipment'
import { useUpdateShipment } from '../hooks/useUpdateShipment'
import { useShipment } from '../hooks/useShipments'
import { useContainers } from '../hooks/useContainers'
import { useLatestShipmentNumber } from '../hooks/useLatestShipmentNumber'
import { shipmentSchema, type ShipmentFormData } from '../schemas/shipment.schema'
import {
  createShipmentDefaults,
  emptyContainerItem,
  shipmentToFormValues,
  stripContainersFromPayload,
} from '../utils/shipmentFormUtils'
import {
  createContainersForShipment,
  getValidContainers,
  syncContainersForShipment,
} from '../utils/containerSync'
import { syncStatusLogsForShipment } from '../utils/statusLogSync'
import { queryClient } from '@/lib/queryClient'
import { shipmentKeys } from '@/lib/query-keys'
import { shipmentAttachmentKeys } from '@/lib/query-keys'
import { FormSection } from '@/components/shared/FormSection'
import { HijriDatePicker } from '@/components/shared/HijriDatePicker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { gregorianToHijriIso } from '@/lib/hijriDateUtils'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useClients } from '@/features/clients/hooks/useClients'
import { useSubClients } from '@/features/sub-clients/hooks/useSubClients'
import { usePorts } from '@/features/master-data/hooks/usePorts'
import { useTerminals } from '@/features/master-data/hooks/useTerminals'
import { useAgents } from '@/features/master-data/hooks/useAgents'
import { useShippingLines } from '@/features/master-data/hooks/useShippingLines'
import { useShipmentStatuses } from '@/features/master-data/hooks/useShipmentStatuses'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useVesselStatuses } from '@/features/master-data/hooks/useVesselStatuses'
import { useUsers } from '@/features/users/hooks/useUsers'
import { useDrivers } from '@/features/drivers/hooks/useDrivers'
import { ShipmentAttachmentsStep } from './ShipmentAttachmentsStep'
import type { ShipmentAttachmentFile } from '../types/shipmentAttachmentFile.type'
import {
  uploadShipmentAttachments,
  validateRequiredAttachments,
} from '../utils/uploadShipmentAttachments'

const CREATE_STEPS = [
  { id: 1, label: 'البيانات الأساسية والموانئ', icon: Package },
  { id: 2, label: 'الأطراف المعنية', icon: Users },
  { id: 3, label: 'بيانات الشحن', icon: Ship },
  { id: 4, label: 'الحاويات', icon: Container },
  { id: 5, label: 'المرفقات', icon: Paperclip },
  { id: 6, label: 'المراجعة والحفظ', icon: ClipboardCheck },
] as const

const EDIT_STEPS = [
  { id: 1, label: 'البيانات الأساسية والموانئ', icon: Package },
  { id: 2, label: 'الأطراف المعنية', icon: Users },
  { id: 3, label: 'بيانات الشحن', icon: Ship },
  { id: 4, label: 'الحاويات', icon: Container },
  { id: 5, label: 'المرفقات', icon: Paperclip },
  { id: 6, label: 'المراجعة والحفظ', icon: ClipboardCheck },
] as const

const CREATE_STEP_FIELDS: Record<number, (keyof ShipmentFormData)[]> = {
  1: [
    'transaction_number',
    'transaction_type',
    'shipment_type',
    'transaction_date',
    'transaction_date_hijri',
    'cargo_type',
    'port_of_loading_id',
    'port_of_entry_id',
  ],
  2: ['client_id'],
  3: ['bl_number', 'gross_weight', 'volume_cbm', 'containers_count'],
  4: [],
  5: [],
  6: ['customs_payment_status', 'shipment_status'],
}

const EDIT_STEP_FIELDS: Record<number, (keyof ShipmentFormData)[]> = {
  1: CREATE_STEP_FIELDS[1],
  2: CREATE_STEP_FIELDS[2],
  3: CREATE_STEP_FIELDS[3],
  4: [],
  5: [],
  6: ['customs_payment_status', 'shipment_status'],
}

const SHIPMENT_TYPE_LABELS: Record<number, string> = {
  0: 'ميناء بحري',
  1: 'حدود برية',
  2: 'مطار',
}

const SHIPMENT_WORKFLOW_LABELS: Record<number, string> = {
  0: 'مسودة',
  1: 'مؤكد',
  2: 'في النقل',
  3: 'وصل',
  4: 'مغلق',
  5: 'ملغى',
}

const TRANSACTION_TYPE_LABELS: Record<number, string> = {
  0: 'استيراد',
  1: 'تصدير',
  2: 'عبور',
}

const CONTAINER_STATUS_LABELS = [
  { value: 0, label: 'بانتظار التخصيص' },
  { value: 1, label: 'تم التخصيص' },
  { value: 2, label: 'في النقل' },
  { value: 3, label: 'تم التسليم' },
  { value: 4, label: 'تم الإرجاع' },
] as const

const selectClassName = 'input w-full'
const compactInputClassName = 'input text-sm py-1.5'
const compactSelectClassName = 'input text-sm py-1.5 w-full'

const optionalNumber = {
  setValueAs: (value: string) =>
    value === '' || Number.isNaN(Number(value)) ? undefined : Number(value),
}

const subClientIdValueAs = {
  setValueAs: (value: string) => {
    if (value === '') return null
    const num = Number(value)
    return Number.isNaN(num) ? null : num
  },
}

function findFirstErrorStep(
  errors: FieldErrors<ShipmentFormData>,
  isEdit: boolean
): number {
  const reviewStep = 6
  const stepFields = isEdit ? EDIT_STEP_FIELDS : CREATE_STEP_FIELDS

  if (errors.containers) return 4

  for (let step = 1; step <= reviewStep; step++) {
    const fields = stepFields[step]
    const hasError = fields.some((field) => errors[field])
    if (hasError) return step
  }

  const otherFields: (keyof ShipmentFormData)[] = [
    'terminal_id',
    'sub_client_id',
    'agent_id',
    'shipping_line_id',
    'assigned_to',
    'shipment_status_id',
    'clearance_status_id',
    'vessel_status_id',
    'notes',
  ]

  for (const field of otherFields) {
    if (errors[field]) {
      if (field === 'sub_client_id' || field === 'agent_id' || field === 'shipping_line_id' || field === 'assigned_to') {
        return 2
      }
      if (
        field === 'shipment_status_id' ||
        field === 'clearance_status_id' ||
        field === 'vessel_status_id' ||
        field === 'notes'
      ) {
        return reviewStep
      }
      return 1
    }
  }

  return 1
}

export function ShipmentFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)
  const shipmentId = id ? parseInt(id, 10) : 0

  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [attachmentFiles, setAttachmentFiles] = useState<ShipmentAttachmentFile[]>([])
  const prevClientIdRef = useRef<number | undefined>(undefined)
  const submitIntentRef = useRef(false)

  const STEPS = isEdit ? EDIT_STEPS : CREATE_STEPS
  const totalSteps = STEPS.length
  const reviewStep = 6

  const { data: shipment, isLoading: isLoadingShipment } = useShipment(
    isEdit ? shipmentId : undefined
  )
  const { data: existingContainers, isLoading: isLoadingContainers } = useContainers(
    isEdit ? shipmentId : undefined
  )
  const { data: latestNumber, isLoading: isLoadingNumber } = useLatestShipmentNumber(!isEdit)

  const { mutateAsync: createShipmentAsync } = useCreateShipment()
  const { mutateAsync: updateShipmentAsync } = useUpdateShipment()

  const listParams = { per_page: 100 }
  const { data: clients } = useClients(listParams)
  const { data: ports } = usePorts(listParams)
  const { data: terminals } = useTerminals(listParams)
  const { data: agents } = useAgents(listParams)
  const { data: shippingLines } = useShippingLines(listParams)
  const { data: shipmentStatuses } = useShipmentStatuses(listParams)
  const { data: clearanceStatuses } = useClearanceStatuses(listParams)
  const { data: vesselStatuses } = useVesselStatuses(listParams)
  const { data: users } = useUsers(listParams)
  const { data: driversData } = useDrivers(1)
  const drivers = getPaginatedItems(driversData)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ShipmentFormData>({
    resolver: zodResolver(shipmentSchema),
    defaultValues: createShipmentDefaults,
    mode: 'onTouched',
  })

  const clientIdField = register('client_id', { valueAsNumber: true })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'containers',
  })

  const formValues = watch()
  const containersCount = watch('containers_count')
  const transactionNumber = watch('transaction_number')
  const selectedClientId = watch('client_id')
  const transactionDate = watch('transaction_date')
  const bayanDateGregorian = watch('bayan_date_gregorian')

  const { data: subClientsData, isLoading: isLoadingSubClients } = useSubClients(
    selectedClientId && selectedClientId > 0
      ? { client_id: selectedClientId, per_page: 100 }
      : undefined
  )
  const subClients = getPaginatedItems(subClientsData)

  useEffect(() => {
    if (!isEdit && latestNumber) {
      setValue('transaction_number', latestNumber)
    }
  }, [latestNumber, isEdit, setValue])

  useEffect(() => {
    if (isEdit && shipment && existingContainers !== undefined) {
      reset(shipmentToFormValues(shipment, existingContainers))
      prevClientIdRef.current = shipment.client_id
    }
  }, [isEdit, shipment, existingContainers, reset])

  useEffect(() => {
    if (!transactionDate) return
    const hijri = gregorianToHijriIso(transactionDate)
    if (hijri) {
      setValue('transaction_date_hijri', hijri, { shouldValidate: true })
    }
  }, [transactionDate, setValue])

  useEffect(() => {
    if (!bayanDateGregorian) return
    const hijri = gregorianToHijriIso(bayanDateGregorian)
    if (hijri) {
      setValue('bayan_date_hijri', hijri)
    }
  }, [bayanDateGregorian, setValue])

  useEffect(() => {
    const count = Number(containersCount) || 0
    if (count < 1) return

    const currentLength = fields.length
    if (count > currentLength) {
      for (let i = currentLength; i < count; i++) {
        append(emptyContainerItem())
      }
    } else if (count < currentLength) {
      for (let i = currentLength - 1; i >= count; i--) {
        remove(i)
      }
    }
  }, [containersCount, fields.length, append, remove])

  const resolveClientName = (clientId: number) => {
    const client = clients?.data?.find((c) => c.id === clientId)
    const displayName = client ? client.name || client.name_ar : null
    return client ? `${displayName} (${client.client_code})` : '—'
  }

  const resolveSubClientName = (subClientId: number | null | undefined) => {
    if (subClientId == null) return 'بدون عميل فرعي'
    const sub = subClients.find((s) => s.id === subClientId)
    return sub?.name_ar ?? `#${subClientId}`
  }

  const handleClientChange = (nextClientId: number) => {
    const prev = prevClientIdRef.current
    if (prev !== undefined && prev > 0 && nextClientId > 0 && prev !== nextClientId) {
      setValue('sub_client_id', null)
    }
    if (nextClientId > 0) {
      prevClientIdRef.current = nextClientId
    }
  }

  const applyServerValidationErrors = (validationErrors: Record<string, string[]>) => {
    for (const [field, messages] of Object.entries(validationErrors)) {
      const message = messages[0]
      if (!message) continue
      setError(field as keyof ShipmentFormData, { type: 'server', message })
    }

    if (validationErrors.sub_client_id) {
      setCurrentStep(2)
      return
    }

    const syntheticErrors = Object.fromEntries(
      Object.entries(validationErrors).map(([key, msgs]) => [
        key,
        { message: msgs[0] },
      ])
    ) as FieldErrors<ShipmentFormData>
    setCurrentStep(findFirstErrorStep(syntheticErrors, isEdit))
  }

  const resolvePortName = (portId: number) =>
    ports?.data?.find((p) => p.id === portId)?.name_ar ?? '—'

  const handleStepClick = (stepId: number) => {
    setCurrentStep(stepId)
  }

  const handleNext = () => {
    if (currentStep === 4) {
      const validContainers = getValidContainers(watch('containers') ?? [])
      const expectedCount = Number(containersCount) || 0
      if (expectedCount > 0 && validContainers.length === 0) {
        toast.error('يرجى إدخال رقم حاوية واحد على الأقل')
        return
      }
    }

    if (!isEdit && currentStep === 5) {
      const attachmentError = validateRequiredAttachments(attachmentFiles)
      if (attachmentError) {
        toast.error(attachmentError)
        return
      }
    }
    if (currentStep < totalSteps) {
      // Defer step change so the "Next" click cannot land on the submit button
      // that replaces it in the same position on the final step.
      setTimeout(() => setCurrentStep((step) => step + 1), 0)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const onInvalid = (formErrors: FieldErrors<ShipmentFormData>) => {
    toast.error('يرجى التأكد من إكمال جميع الحقول المطلوبة')
    setCurrentStep(findFirstErrorStep(formErrors, isEdit))
  }

  const onSubmit = async (data: ShipmentFormData) => {
    if (currentStep !== totalSteps) return

    if (!isEdit) {
      const attachmentError = validateRequiredAttachments(attachmentFiles)
      if (attachmentError) {
        toast.error(attachmentError)
        setCurrentStep(5)
        return
      }
    }

    setIsSubmitting(true)
    const containers = getValidContainers(data.containers ?? [])
    const payload = stripContainersFromPayload(
      data,
      isEdit
        ? { isEdit: true, initialSubClientId: shipment?.sub_client_id ?? null }
        : undefined
    )

    const childErrors: string[] = []

    try {
      let savedShipmentId = shipmentId

      if (isEdit) {
        await updateShipmentAsync({ id: shipmentId, data: payload })

        const containerResult = await syncContainersForShipment(
          shipmentId,
          containers,
          existingContainers ?? []
        )
        childErrors.push(...containerResult.failed)

        const statusResult = await syncStatusLogsForShipment(shipmentId, data, shipment)
        childErrors.push(...statusResult.failed)

        if (attachmentFiles.some((a) => a.file)) {
          const { uploaded, failed } = await uploadShipmentAttachments(
            shipmentId,
            attachmentFiles
          )
          if (uploaded > 0) {
            toast.success(`تم رفع ${uploaded} مرفق`)
          }
          childErrors.push(...failed)
        }

        toast.success('تم تحديث الشحنة بنجاح')
      } else {
        const created = await createShipmentAsync(payload)
        savedShipmentId = created.id

        const containerResult = await createContainersForShipment(savedShipmentId, containers)
        if (containerResult.created > 0) {
          toast.success(`تم إضافة ${containerResult.created} حاوية`)
        }
        childErrors.push(...containerResult.failed)

        const statusResult = await syncStatusLogsForShipment(savedShipmentId, data)
        if (statusResult.created > 0) {
          toast.success(`تم تسجيل ${statusResult.created} حالة`)
        }
        childErrors.push(...statusResult.failed)

        if (attachmentFiles.some((a) => a.file)) {
          const { uploaded, failed } = await uploadShipmentAttachments(
            savedShipmentId,
            attachmentFiles
          )
          if (uploaded > 0) {
            toast.success(`تم رفع ${uploaded} مرفق`)
          }
          childErrors.push(...failed)
        }

        toast.success('تم إنشاء الشحنة بنجاح')
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(savedShipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(savedShipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.statusLogs(savedShipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentAttachmentKeys.lists(savedShipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() }),
      ])

      if (childErrors.length > 0) {
        toast.error(`بعض البيانات التابعة لم تُحفظ: ${childErrors[0]}`)
      }

      navigate(`/shipments/${savedShipmentId}`)
    } catch (error) {
      const validationErrors = getValidationErrors(error)
      if (validationErrors) {
        applyServerValidationErrors(validationErrors)
        const firstError = Object.values(validationErrors).flat()[0]
        toast.error(firstError ?? 'حدث خطأ في التحقق')
      } else {
        toast.error(
          getErrorMessage(error, isEdit ? 'حدث خطأ أثناء التحديث' : 'حدث خطأ أثناء الإنشاء')
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const isLoading =
    (isEdit && (isLoadingShipment || isLoadingContainers)) ||
    (!isEdit && isLoadingNumber)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !shipment) {
    return <div className="p-8 text-center text-slate-500">الشحنة غير موجودة</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up pb-8">
      <div>
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
          <Link to="/shipments" className="hover:text-navy-700 transition-colors">
            الشحنات
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{isEdit ? 'تعديل الشحنة' : 'إضافة شحنة جديدة'}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? 'تعديل الشحنة' : 'إضافة شحنة جديدة'}
        </h1>
      </div>

      <div className="sticky top-0 z-10 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between gap-1 overflow-x-auto">
          {STEPS.map((step, index) => {
            const Icon = step.icon
            const isActive = currentStep === step.id
            const isCompleted = currentStep > step.id
            return (
              <div key={step.id} className="flex items-center flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => handleStepClick(step.id)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 flex-1 min-w-[64px] cursor-pointer',
                    isActive && 'text-navy-700',
                    isCompleted && 'text-green-600'
                  )}
                >
                  <div
                    className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors',
                      isCompleted && 'bg-green-50 border-green-500 text-green-600',
                      isActive && !isCompleted && 'bg-navy-700 border-navy-700 text-white',
                      !isActive && !isCompleted && 'bg-white border-slate-300 text-slate-400'
                    )}
                  >
                    {isCompleted ? <Check className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span
                    className={cn(
                      'text-[10px] sm:text-xs font-medium text-center leading-tight',
                      isActive ? 'text-navy-700' : isCompleted ? 'text-green-600' : 'text-slate-500'
                    )}
                  >
                    {step.label}
                  </span>
                </button>
                {index < STEPS.length - 1 && (
                  <div
                    className={cn(
                      'h-0.5 flex-1 mx-1 min-w-[8px]',
                      currentStep > step.id ? 'bg-green-600' : 'bg-slate-200'
                    )}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!submitIntentRef.current || currentStep !== totalSteps) {
            return
          }
          submitIntentRef.current = false
          void handleSubmit(onSubmit, onInvalid)(e)
        }}
      >
        <div className="card p-6 animate-slide-up">
          {currentStep === 1 && (
            <div className="space-y-5">
              <FormSection title="البيانات الأساسية" icon={Package} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>رقم المعاملة (تلقائي)</Label>
                  <Input
                    value={transactionNumber ?? ''}
                    disabled
                    className="bg-slate-100 text-slate-600"
                  />
                  <input type="hidden" {...register('transaction_number')} />
                  {errors.transaction_number && (
                    <p className="text-sm text-red-500">{errors.transaction_number.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>نوع المعاملة *</Label>
                  <select
                    {...register('transaction_type', { valueAsNumber: true })}
                    className={selectClassName}
                  >
                    <option value={0}>استيراد</option>
                    <option value={1}>تصدير</option>
                    <option value={2}>عبور</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>نوع الشحنة *</Label>
                  <select
                    {...register('shipment_type', { valueAsNumber: true })}
                    className={selectClassName}
                  >
                    {Object.entries(SHIPMENT_TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>تاريخ المعاملة (ميلادي) *</Label>
                  <Input type="date" {...register('transaction_date')} className="input" />
                  {errors.transaction_date && (
                    <p className="text-sm text-red-500">{errors.transaction_date.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>تاريخ المعاملة (هجري) *</Label>
                  <HijriDatePicker
                    value={watch('transaction_date_hijri')}
                    onChange={(val) => setValue('transaction_date_hijri', val, { shouldValidate: true })}
                  />
                  {errors.transaction_date_hijri && (
                    <p className="text-sm text-red-500">{errors.transaction_date_hijri.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>نوع البضاعة *</Label>
                  <select
                    {...register('cargo_type', { valueAsNumber: true })}
                    className={selectClassName}
                  >
                    <option value={0}>عام</option>
                    <option value={1}>مبرد</option>
                    <option value={2}>خطير</option>
                    <option value={3}>FCL</option>
                    <option value={4}>LCL</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6 space-y-4">
                <FormSection title="الموانئ والمحطات" icon={Anchor} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>ميناء التحميل *</Label>
                    <select
                      {...register('port_of_loading_id', { valueAsNumber: true })}
                      className={selectClassName}
                    >
                      <option value={0} disabled>اختر الميناء</option>
                      {ports?.data?.map((p) => (
                        <option key={p.id} value={p.id}>{p.name_ar}</option>
                      ))}
                    </select>
                    {errors.port_of_loading_id && (
                      <p className="text-sm text-red-500">{errors.port_of_loading_id.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>ميناء الوصول *</Label>
                    <select
                      {...register('port_of_entry_id', { valueAsNumber: true })}
                      className={selectClassName}
                    >
                      <option value={0} disabled>اختر الميناء</option>
                      {ports?.data?.map((p) => (
                        <option key={p.id} value={p.id}>{p.name_ar}</option>
                      ))}
                    </select>
                    {errors.port_of_entry_id && (
                      <p className="text-sm text-red-500">{errors.port_of_entry_id.message}</p>
                    )}
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>المحطة</Label>
                    <select {...register('terminal_id', optionalNumber)} className={selectClassName}>
                      <option value="">اختر المحطة (اختياري)</option>
                      {terminals?.data?.map((t) => (
                        <option key={t.id} value={t.id}>{t.name_ar}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <FormSection title="العميل (مطلوب)" icon={Users} />
                <div className="space-y-2">
                  <Label>العميل *</Label>
                  <select
                    {...clientIdField}
                    onChange={(e) => {
                      clientIdField.onChange(e)
                      handleClientChange(Number(e.target.value))
                    }}
                    className={selectClassName}
                  >
                    <option value={0} disabled>اختر العميل</option>
                    {clients?.data?.map((c) => (
                      <option key={c.id} value={c.id}>{c.name || c.name_ar} — {c.client_code}</option>
                    ))}
                  </select>
                  {errors.client_id && (
                    <p className="text-sm text-red-500">{errors.client_id.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>العميل الفرعي</Label>
                  <select
                    {...register('sub_client_id', subClientIdValueAs)}
                    disabled={selectedClientId <= 0 || isLoadingSubClients}
                    className={selectClassName}
                  >
                    <option value="">بدون عميل فرعي</option>
                    {subClients.map((sub) => (
                      <option key={sub.id} value={sub.id}>{sub.name_ar}</option>
                    ))}
                  </select>
                  {errors.sub_client_id && (
                    <p className="text-sm text-red-500">{errors.sub_client_id.message}</p>
                  )}
                  {selectedClientId > 0 && isLoadingSubClients && (
                    <p className="text-sm text-slate-400">جاري تحميل العملاء الفرعيين...</p>
                  )}
                  {selectedClientId > 0 && !isLoadingSubClients && subClients.length === 0 && (
                    <p className="text-sm text-slate-400">لا يوجد عملاء فرعيون لهذا العميل</p>
                  )}
                </div>
              </div>
              <div className="space-y-4">
                <FormSection title="الأطراف الأخرى (اختياري)" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>الوكيل</Label>
                    <select {...register('agent_id', optionalNumber)} className={selectClassName}>
                      <option value="">اختر الوكيل</option>
                      {agents?.data?.map((a) => (
                        <option key={a.id} value={a.id}>{a.name_ar}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>شركة الشحن</Label>
                    <select {...register('shipping_line_id', optionalNumber)} className={selectClassName}>
                      <option value="">اختر شركة الشحن</option>
                      {shippingLines?.data?.map((s) => (
                        <option key={s.id} value={s.id}>{s.name_ar}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>مسؤول المتابعة</Label>
                    <select {...register('assigned_to', optionalNumber)} className={selectClassName}>
                      <option value="">اختر المستخدم</option>
                      {users?.data?.map((u) => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <FormSection title="مستندات الشحن" icon={Ship} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>رقم البوليصة (BL) *</Label>
                    <Input {...register('bl_number')} />
                    {errors.bl_number && (
                      <p className="text-sm text-red-500">{errors.bl_number.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>رقم البيان الجمركي</Label>
                    <Input {...register('bayan_number')} />
                  </div>
                  <div className="space-y-2">
                    <Label>تاريخ البيان (ميلادي)</Label>
                    <Input type="date" {...register('bayan_date_gregorian')} className="input" />
                  </div>
                  <div className="space-y-2">
                    <Label>تاريخ البيان (هجري)</Label>
                    <HijriDatePicker
                      value={watch('bayan_date_hijri')}
                      onChange={(val) => setValue('bayan_date_hijri', val)}
                      placeholder="1447-12-14"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <FormSection title="التواريخ والأوزان" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>تاريخ الوصول المتوقع</Label>
                    <Input type="date" {...register('expected_arrival_date')} className="input" />
                  </div>
                  <div className="space-y-2">
                    <Label>تاريخ الشحن</Label>
                    <Input type="date" {...register('shipping_date')} className="input" />
                  </div>
                  <div className="space-y-2">
                    <Label>انتهاء D/O</Label>
                    <Input type="date" {...register('do_expiry_date')} className="input" />
                  </div>
                  <div className="space-y-2">
                    <Label>الوزن الإجمالي (kg) *</Label>
                    <Input type="number" step="0.01" {...register('gross_weight', optionalNumber)} />
                    {errors.gross_weight && (
                      <p className="text-sm text-red-500">{errors.gross_weight.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>الحجم (CBM) *</Label>
                    <Input type="number" step="0.01" {...register('volume_cbm', optionalNumber)} />
                    {errors.volume_cbm && (
                      <p className="text-sm text-red-500">{errors.volume_cbm.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>عدد الحاويات *</Label>
                    <Input type="number" min={1} {...register('containers_count', { valueAsNumber: true })} />
                    {errors.containers_count && (
                      <p className="text-sm text-red-500">{errors.containers_count.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>عدد الطرود</Label>
                    <Input type="number" {...register('package_count', optionalNumber)} />
                  </div>
                  <div className="space-y-2">
                    <Label>أيام السماح</Label>
                    <Input type="number" {...register('free_days', optionalNumber)} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-3">
              <FormSection
                title={`بيانات الحاويات (${fields.length})`}
                icon={Container}
                description="أدخل بيانات كل حاوية حسب العدد المحدد في خطوة بيانات الشحن"
              />
              {fields.map((field, index) => (
                <div key={field.id} className="card border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-navy-800">حاوية #{index + 1}</h4>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          remove(index)
                          setValue('containers_count', fields.length - 1)
                        }}
                        className="btn-ghost text-xs text-red-500 p-1 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        حذف
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    <div>
                      <Label className="text-xs">رقم الحاوية *</Label>
                      <Input
                        {...register(`containers.${index}.container_number`)}
                        placeholder="MSCU1234567"
                        className={compactInputClassName}
                      />
                      {errors.containers?.[index]?.container_number && (
                        <p className="text-xs text-red-500 mt-0.5">
                          {errors.containers[index]?.container_number?.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="text-xs">نوع البضاعة</Label>
                      <Input
                        {...register(`containers.${index}.goods_type`)}
                        className={compactInputClassName}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">الوزن (kg)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        {...register(`containers.${index}.weight_kg`, optionalNumber)}
                        className={compactInputClassName}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">الكمية</Label>
                      <Input
                        type="number"
                        step="0.01"
                        {...register(`containers.${index}.quantity`, optionalNumber)}
                        className={compactInputClassName}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">من مدينة</Label>
                      <Input
                        {...register(`containers.${index}.from_city`)}
                        className={compactInputClassName}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">إلى مدينة</Label>
                      <Input
                        {...register(`containers.${index}.to_city`)}
                        className={compactInputClassName}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">درجة الحرارة</Label>
                      <Input
                        type="number"
                        step="0.01"
                        {...register(`containers.${index}.temperature`, optionalNumber)}
                        className={compactInputClassName}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">الحالة</Label>
                      <select
                        {...register(`containers.${index}.status`, { valueAsNumber: true })}
                        className={compactSelectClassName}
                      >
                        {CONTAINER_STATUS_LABELS.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs">معلومات المركبة</Label>
                      <Input
                        {...register(`containers.${index}.vehicle_info`)}
                        placeholder="Toyota Truck - ABC 1234"
                        className={compactInputClassName}
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <Label className="text-xs">السائق</Label>
                      <select
                        {...register(`containers.${index}.driver_id`, optionalNumber)}
                        className={compactSelectClassName}
                      >
                        <option value="">اختر السائق</option>
                        {drivers.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {currentStep === 5 && (
            <ShipmentAttachmentsStep
              attachmentFiles={attachmentFiles}
              onChange={setAttachmentFiles}
            />
          )}

          {currentStep === reviewStep && (
            <div className="space-y-6">
              <div className="space-y-4">
                <FormSection title="حالات الشحنة" icon={ClipboardCheck} />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>حالة الشحنة</Label>
                    <select {...register('shipment_status_id', optionalNumber)} className={selectClassName}>
                      <option value="">اختر الحالة</option>
                      {shipmentStatuses?.data?.map((s) => (
                        <option key={s.id} value={s.id}>{s.name_ar}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>حالة التخليص</Label>
                    <select {...register('clearance_status_id', optionalNumber)} className={selectClassName}>
                      <option value="">اختر الحالة</option>
                      {clearanceStatuses?.data?.map((s) => (
                        <option key={s.id} value={s.id}>{s.name_ar}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>حالة الناقلة</Label>
                    <select {...register('vessel_status_id', optionalNumber)} className={selectClassName}>
                      <option value="">اختر الحالة</option>
                      {vesselStatuses?.data?.map((s) => (
                        <option key={s.id} value={s.id}>{s.name_ar}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <FormSection title="الدفع وحالة سير العمل" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>حالة سير العمل</Label>
                    <select
                      {...register('shipment_status', { valueAsNumber: true })}
                      className={selectClassName}
                    >
                      {Object.entries(SHIPMENT_WORKFLOW_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>حالة الدفع الجمركي</Label>
                    <select
                      {...register('customs_payment_status', { valueAsNumber: true })}
                      className={selectClassName}
                    >
                      <option value={0}>غير مدفوع</option>
                      <option value={1}>جزئي</option>
                      <option value={2}>مدفوع</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>ملاحظات</Label>
                <textarea
                  {...register('notes')}
                  rows={4}
                  className="input w-full min-h-[80px] resize-y"
                />
              </div>
              <div className="card bg-slate-50 border border-slate-200 p-4 space-y-3">
                <h3 className="font-semibold text-slate-800 text-sm">ملخص الشحنة</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">رقم المعاملة:</span>
                    <span className="font-medium mono">{transactionNumber || '—'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">نوع المعاملة:</span>
                    <span className="font-medium">
                      {TRANSACTION_TYPE_LABELS[formValues.transaction_type] ?? '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">العميل:</span>
                    <span className="font-medium">{resolveClientName(formValues.client_id)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">العميل الفرعي:</span>
                    <span className="font-medium">
                      {resolveSubClientName(formValues.sub_client_id)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">ميناء التحميل:</span>
                    <span className="font-medium">
                      {resolvePortName(formValues.port_of_loading_id)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">عدد الحاويات:</span>
                    <span className="font-medium">{formValues.containers_count ?? '—'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">إجمالي الوزن:</span>
                    <span className="font-medium">
                      {formValues.gross_weight != null ? `${formValues.gross_weight} kg` : '—'}
                    </span>
                  </div>
                  {!isEdit && (
                    <div className="flex justify-between gap-2 sm:col-span-2">
                      <span className="text-slate-500">المرفقات:</span>
                      <span className="font-medium">
                        {attachmentFiles.filter((a) => a.file).length} / {attachmentFiles.length}
                      </span>
                    </div>
                  )}
                  {isEdit && (
                    <div className="flex justify-between gap-2 sm:col-span-2">
                      <span className="text-slate-500">مرفقات جديدة:</span>
                      <span className="font-medium">
                        {attachmentFiles.filter((a) => a.file).length}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mt-6">
          <Button
            type="button"
            variant="outline"
            className="btn-secondary"
            onClick={handlePrevious}
            disabled={currentStep === 1}
          >
            <ChevronRight className="w-4 h-4 ml-2" />
            السابق
          </Button>

          <Button
            type="button"
            className={cn('btn-primary', currentStep < totalSteps ? '' : 'hidden')}
            onClick={handleNext}
          >
            التالي
            <ChevronLeft className="w-4 h-4 mr-2" />
          </Button>
          <Button
            type="submit"
            className={cn('btn-primary', currentStep >= totalSteps ? '' : 'hidden')}
            disabled={isSubmitting}
            onClick={() => {
              submitIntentRef.current = true
            }}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'إنشاء الشحنة'}
          </Button>
        </div>
      </form>
    </div>
  )
}

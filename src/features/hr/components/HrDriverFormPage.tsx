import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, UserRound } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { applyServerValidationErrors } from '@/features/transport/utils/applyServerValidationErrors'
import { useCreateHrDriver, useHrDriver, useUpdateHrDriver } from '../hooks/useHr'
import { EmployeeFieldsSection } from './EmployeeFieldsSection'
import { DriverCompensationSection } from './DriverCompensationSection'
import { EmployeeAccountPanel, NewEmployeeAccountSection } from './EmployeeAccountSection'
import { EmployeeContractsPanel } from './EmployeeContractsPanel'
import { EmployeeDocumentsPanel } from './EmployeeDocumentsPanel'
import { EmployeeServicePanel } from './EmployeeServicePanel'
import {
  EMPTY_ACCOUNT_DRAFT,
  accountDraftToEmployeePayload,
  pickAccountErrors,
  type AccountDraft,
} from '../utils/employeeAccount'
import { EMPLOYEE_FORM_DEFAULTS, employeeFormToPayload, employeeToFormValues, type EmployeeFormFields } from '../utils/employeeForm'
import type { DriverCompensationType, HrDriver, HrDriverInput } from '../types/hr.types'
import { t } from '@/i18n/t'

/** HR keeps the person, the compensation type and the salary; documents live in driver-profiles. */
interface HrDriverFormValues extends EmployeeFormFields {
  compensation_type: DriverCompensationType | ''
}

const DEFAULTS: HrDriverFormValues = {
  ...EMPLOYEE_FORM_DEFAULTS,
  compensation_type: '',
}

function toFormValues(record: HrDriver): HrDriverFormValues {
  const d = record.driver
  return {
    ...employeeToFormValues(record),
    compensation_type: d?.compensation_type ?? '',
  }
}

function toPayload(values: HrDriverFormValues, isEdit: boolean): HrDriverInput {
  // The job title is always "driver" on the server.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { job_title_id: _ignored, ...employee } = employeeFormToPayload(values, isEdit)
  return {
    ...employee,
    compensation_type: values.compensation_type || undefined,
  }
}

export function HrDriverFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const employeeId = id ? parseInt(id, 10) : 0

  const { data: record, isLoading } = useHrDriver(isEdit ? employeeId : undefined)
  const { mutate: createDriver, isPending: isCreating } = useCreateHrDriver()
  const { mutate: updateDriver, isPending: isUpdating } = useUpdateHrDriver()

  const { register, handleSubmit, reset, control, watch, setError, formState: { errors } } = useForm<HrDriverFormValues>({
    defaultValues: DEFAULTS,
  })
  const [accountDraft, setAccountDraft] = useState<AccountDraft>(EMPTY_ACCOUNT_DRAFT)
  const [accountErrors, setAccountErrors] = useState<Record<string, string>>({})
  const compensation = watch('compensation_type')

  useEffect(() => {
    if (record) reset(toFormValues(record))
  }, [record, reset])

  if (isEdit && isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !record) {
    return <div className="p-8 text-center text-slate-500">{t('السائق غير موجود')}</div>
  }

  const onSubmit = (values: HrDriverFormValues) => {
    setAccountErrors({})
    const payload = toPayload(values, isEdit)
    const onError = (error: unknown) => {
      const v = getValidationErrors(error)
      if (!v) return
      setAccountErrors(pickAccountErrors(v))
      applyServerValidationErrors(v, setError)
    }
    if (isEdit) {
      updateDriver({ id: employeeId, data: payload }, { onSuccess: () => navigate('/hr/drivers'), onError })
    } else {
      createDriver(
        { ...payload, ...accountDraftToEmployeePayload(accountDraft) },
        { onSuccess: () => navigate('/hr/drivers'), onError }
      )
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/hr/drivers" className="hover:text-navy-700 transition-colors">
              {t('السائقين')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `${t('تعديل')}: ${record?.name_ar}` : t('إضافة سائق')}
          </h1>
        </div>
        <Link to="/hr/drivers">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<UserRound className="h-5 w-5" />} title={t('بيانات الموظف')}>
          <EmployeeFieldsSection
            register={register}
            control={control}
            errors={errors}
            isEdit={isEdit}
            showJobTitle={false}
          />
        </FormSectionCard>

        <DriverCompensationSection register={register} errors={errors} compensation={compensation} />

        {!isEdit && <NewEmployeeAccountSection draft={accountDraft} onChange={setAccountDraft} errors={accountErrors} />}

        <div className={isEdit ? 'flex items-center justify-end gap-3' : 'flex items-center justify-end gap-3 pb-8'}>
          <Link to="/hr/drivers">
            <Button type="button" variant="outline">
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isCreating || isUpdating} className="min-w-[150px]">
            {(isCreating || isUpdating) && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء')}
          </Button>
        </div>
      </form>

      {/* Outside the form: it saves on its own (Enter here must not submit the driver form). */}
      {isEdit && record && (
        <div className="space-y-5 pb-8">
          <EmployeeServicePanel employee={record} />
          <EmployeeContractsPanel employee={record} />
          <EmployeeAccountPanel employee={record} />
          <EmployeeDocumentsPanel employeeId={record.id} />
        </div>
      )}
    </div>
  )
}

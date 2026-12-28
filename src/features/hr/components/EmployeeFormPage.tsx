import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, UserRound } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { applyServerValidationErrors } from '@/features/transport/utils/applyServerValidationErrors'
import { useCreateEmployee, useEmployee, useJobTitles, useUpdateEmployee } from '../hooks/useHr'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { DriverCompensationSection } from './DriverCompensationSection'
import type { DriverCompensationType } from '../types/hr.types'
import { EmployeeFieldsSection } from './EmployeeFieldsSection'
import { EmployeeIdentityPapersSection } from './EmployeeIdentityPapersSection'
import { EmployeeAccountPanel, NewEmployeeAccountSection } from './EmployeeAccountSection'
import { EmployeeContractsPanel } from './EmployeeContractsPanel'
import { EmployeeServicePanel } from './EmployeeServicePanel'
import {
  EMPTY_ACCOUNT_DRAFT,
  accountDraftToEmployeePayload,
  pickAccountErrors,
  type AccountDraft,
} from '../utils/employeeAccount'
import { EMPLOYEE_FORM_DEFAULTS, employeeFormToPayload, employeeToFormValues, type EmployeeFormFields } from '../utils/employeeForm'
import { t } from '@/i18n/t'

const DRIVER_TITLE_CODE = 'DRIVER'

type EmployeeFormValues = EmployeeFormFields & { compensation_type: DriverCompensationType | '' }

export function EmployeeFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const employeeId = id ? parseInt(id, 10) : 0

  const { data: employee, isLoading } = useEmployee(isEdit ? employeeId : undefined)
  const { mutate: createEmployee, isPending: isCreating } = useCreateEmployee()
  const { mutate: updateEmployee, isPending: isUpdating } = useUpdateEmployee()

  const { register, handleSubmit, reset, control, watch, setError, formState: { errors, submitCount } } = useForm<EmployeeFormValues>({
    defaultValues: { ...EMPLOYEE_FORM_DEFAULTS, compensation_type: '' },
  })
  // Same cached query as the job-title select: picking «سائق» makes the employee a company driver.
  const { data: jobTitles } = useJobTitles({ per_page: 200, is_active: 1 })
  const driverTitleId = getPaginatedItems(jobTitles).find((title) => title.code === DRIVER_TITLE_CODE)?.id
  const isDriverTitle = driverTitleId !== undefined && watch('job_title_id') === driverTitleId
  const compensation = watch('compensation_type')
  const [accountDraft, setAccountDraft] = useState<AccountDraft>(EMPTY_ACCOUNT_DRAFT)
  const [accountErrors, setAccountErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (employee) reset({ ...employeeToFormValues(employee), compensation_type: employee.driver?.compensation_type ?? '' })
  }, [employee, reset])

  if (isEdit && isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !employee) {
    return <div className="p-8 text-center text-slate-500">{t('الموظف غير موجود')}</div>
  }

  const onSubmit = (values: EmployeeFormValues) => {
    const payload = {
      ...employeeFormToPayload(values, isEdit),
      ...(isDriverTitle ? { yard_id: null } : {}),
      // The driver row keeps how the driver is paid (salary on the contract).
      ...(isDriverTitle && values.compensation_type ? { compensation_type: values.compensation_type } : {}),
    }
    const onError = (error: unknown) => {
      const v = getValidationErrors(error)
      if (!v) return
      setAccountErrors(pickAccountErrors(v))
      applyServerValidationErrors(v, setError)
    }
    setAccountErrors({})
    if (isEdit) {
      updateEmployee({ id: employeeId, data: payload }, { onSuccess: () => navigate('/hr/employees'), onError })
    } else {
      createEmployee(
        { ...payload, ...accountDraftToEmployeePayload(accountDraft) },
        { onSuccess: () => navigate('/hr/employees'), onError }
      )
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/hr/employees" className="hover:text-navy-700 transition-colors">
              {t('الموظفين')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `${t('تعديل')}: ${employee?.name_ar}` : t('إضافة موظف')}
          </h1>
        </div>
        <Link to="/hr/employees">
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
            lockJobTitle={!!employee?.is_driver}
            isDriver={isDriverTitle || !!employee?.is_driver}
            savedYard={employee?.yard}
          />
        </FormSectionCard>

        <EmployeeIdentityPapersSection
          register={register}
          control={control}
          errors={errors}
          submitCount={submitCount}
          employee={employee}
        />

        {isDriverTitle &&<DriverCompensationSection register={register} errors={errors} compensation={compensation} />}

        {!isEdit && <NewEmployeeAccountSection draft={accountDraft} onChange={setAccountDraft} errors={accountErrors} />}

        <div className={isEdit ? 'flex items-center justify-end gap-3' : 'flex items-center justify-end gap-3 pb-8'}>
          <Link to="/hr/employees">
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

      {/* Outside the form: it saves on its own (Enter here must not submit the employee form). */}
      {isEdit && employee && (
        <div className="space-y-5 pb-8">
          <EmployeeServicePanel employee={employee} />
          <EmployeeContractsPanel employee={employee} />
          <EmployeeAccountPanel employee={employee} />
        </div>
      )}
    </div>
  )
}

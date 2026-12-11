import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, UserPlus } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { SearchableOptionSelect } from '@/components/shared/SearchableOptionSelect'
import { CreateFields } from '@/features/hr/components/EmployeeAccountSection'
import { useAccountCandidates, useCreateEmployeeAccount } from '@/features/hr/hooks/useHr'
import { EMPTY_ACCOUNT_DRAFT, accountDraftToInput, type AccountDraft } from '@/features/hr/utils/employeeAccount'
import { t } from '@/i18n/t'

/**
 * Administration: a login account for an existing HR employee
 * (employees.create-account). Accounts without an employee are dev-only.
 */
export function EmployeeAccountCreateForm() {
  const navigate = useNavigate()
  const { data: candidates = [], isLoading, isError } = useAccountCandidates()
  const { mutate: createAccount, isPending } = useCreateEmployeeAccount()
  const [employeeId, setEmployeeId] = useState<number | null>(null)
  const [draft, setDraft] = useState<AccountDraft>({ ...EMPTY_ACCOUNT_DRAFT, mode: 'create' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const options = useMemo(
    () => candidates.map((c) => ({ id: c.id, name: `${c.name} — ${c.employee_number}`, code: c.employee_number })),
    [candidates]
  )

  const submit = () => {
    if (!employeeId) {
      setErrors({ employee: t('اختر الموظف') })
      return
    }
    setErrors({})
    createAccount(
      { employeeId, data: accountDraftToInput(draft) },
      {
        onSuccess: () => navigate('/users'),
        onError: (error: unknown) => {
          const v = getValidationErrors(error)
          if (v) setErrors(Object.fromEntries(Object.entries(v).map(([key, messages]) => [key.replace(/\.\d+$/, ''), messages[0]])))
        },
      }
    )
  }

  return (
    <div className="space-y-5">
      <div className="card">
        <div className="rounded-t-2xl bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('حساب دخول لموظف')}</h2>
        </div>
        <div className="p-6 space-y-5">
          <div className="space-y-2">
            <Label>
              {t('الموظف')} <span className="text-red-500">*</span>
            </Label>
            <SearchableOptionSelect
              options={options}
              isLoading={isLoading}
              hasError={isError}
              value={employeeId}
              onChange={setEmployeeId}
              allowEmpty={false}
              placeholder={t('اختر موظفاً ليس له حساب')}
              searchPlaceholder={t('ابحث بالاسم أو الرقم الوظيفي...')}
            />
            {errors.employee && <p className="text-sm text-red-500">{errors.employee}</p>}
            {!isLoading && candidates.length === 0 && (
              <p className="text-xs text-slate-500">{t('كل الموظفين النشطين لديهم حسابات. أضف الموظف من الموارد البشرية أولاً.')}</p>
            )}
          </div>
          <CreateFields draft={draft} onChange={setDraft} errors={errors} errorPrefix="" />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pb-8">
        <Link to="/users">
          <Button type="button" variant="outline">
            {t('إلغاء')}
          </Button>
        </Link>
        <Button type="button" onClick={submit} disabled={isPending} className="min-w-[150px]">
          {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
          {t('إنشاء الحساب')}
        </Button>
      </div>
    </div>
  )
}

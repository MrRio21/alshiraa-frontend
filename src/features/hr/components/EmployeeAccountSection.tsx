import { useState } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, Link2, Loader2, Lock, Unlink, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DepartmentSelect } from '@/features/departments/components/DepartmentSelect'
import { useRoles } from '@/features/roles/hooks/useRoles'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { FormSectionCard } from '@/features/transport/components/shared/FormSectionCard'
import { useCreateEmployeeAccount, useLinkableUsers, useSetEmployeeAccountLink } from '../hooks/useHr'
import { EMPTY_ACCOUNT_DRAFT, accountDraftToInput, type AccountDraft } from '../utils/employeeAccount'
import type { Employee } from '../types/hr.types'
import { t } from '@/i18n/t'

/** Roles never handed out from HR. */
const HIDDEN_ROLES = ['developer', 'super-admin', 'client']

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-red-500">{message}</p> : null
}

interface FieldsProps {
  draft: AccountDraft
  onChange: (draft: AccountDraft) => void
  errors: Record<string, string>
  /** Prefix of server error keys: "account." when nested in the employee payload. */
  errorPrefix: string
}

function ModeSwitch({ draft, onChange, allowNone }: { draft: AccountDraft; onChange: (d: AccountDraft) => void; allowNone: boolean }) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const options = [
    ...(allowNone ? [{ value: 'none' as const, label: t('بدون حساب دخول'), icon: Lock }] : []),
    ...(hasPermission('employees.create-account') ? [{ value: 'create' as const, label: t('إنشاء حساب جديد'), icon: UserPlus }] : []),
    { value: 'link' as const, label: t('ربط بحساب موجود'), icon: Link2 },
  ]

  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={draft.mode === o.value}
          onClick={() => onChange({ ...draft, mode: o.value })}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
            draft.mode === o.value
              ? 'border-navy-700 bg-navy-50 text-navy-800 font-semibold'
              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
          )}
        >
          <o.icon className="h-4 w-4" />
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Email, password, department and roles of a new login account (HR and the administration). */
export function CreateFields({ draft, onChange, errors, errorPrefix }: FieldsProps) {
  const canAssignRoles = useAuthStore((s) => s.hasPermission('user-roles.sync-roles'))
  const canAssignManagement = useAuthStore((s) => s.hasPermission('user-roles.assign-management'))
  const { data: rolesData } = useRoles({ per_page: 200 })
  const roles = canAssignRoles
    ? getPaginatedItems(rolesData).filter((role) => !HIDDEN_ROLES.includes(role.name) && (canAssignManagement || !role.is_management))
    : []
  const err = (key: string) => errors[`${errorPrefix}${key}`]
  const set = (patch: Partial<AccountDraft>) => onChange({ ...draft, ...patch })

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2 md:col-span-2">
        <Label>
          {t('البريد الإلكتروني للدخول')} <span className="text-red-500">*</span>
        </Label>
        <Input type="email" dir="ltr" value={draft.email} onChange={(e) => set({ email: e.target.value })} autoComplete="off" />
        <FieldError message={err('email')} />
      </div>
      <div className="space-y-2">
        <Label>
          {t('كلمة المرور')} <span className="text-red-500">*</span>
        </Label>
        <Input type="password" dir="ltr" value={draft.password} onChange={(e) => set({ password: e.target.value })} autoComplete="new-password" />
        <FieldError message={err('password')} />
      </div>
      <div className="space-y-2">
        <Label>
          {t('تأكيد كلمة المرور')} <span className="text-red-500">*</span>
        </Label>
        <Input
          type="password"
          dir="ltr"
          value={draft.password_confirmation}
          onChange={(e) => set({ password_confirmation: e.target.value })}
          autoComplete="new-password"
        />
      </div>
      <div className="space-y-2">
        <Label>{t('القسم')}</Label>
        <DepartmentSelect value={draft.department_id} onChange={(id) => set({ department_id: id })} allowEmpty />
        <FieldError message={err('department_id')} />
      </div>
      {roles.length > 0 && (
        <div className="space-y-2 md:col-span-2">
          <Label>{t('الأدوار')}</Label>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => {
              const checked = draft.roles.includes(role.name)
              return (
                <label
                  key={role.id}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm',
                    checked ? 'border-navy-700 bg-navy-50 text-navy-800' : 'border-slate-200 text-slate-600'
                  )}
                >
                  <input
                    type="checkbox"
                    className="accent-navy-700"
                    checked={checked}
                    onChange={() =>
                      set({ roles: checked ? draft.roles.filter((r) => r !== role.name) : [...draft.roles, role.name] })
                    }
                  />
                  {t(role.name)}
                </label>
              )
            })}
          </div>
          <FieldError message={err('roles')} />
        </div>
      )}
    </div>
  )
}

function LinkFields({ draft, onChange, errors, linkErrorKey }: Omit<FieldsProps, 'errorPrefix'> & { linkErrorKey: string }) {
  const { data: users = [], isLoading } = useLinkableUsers(draft.mode === 'link')

  return (
    <div className="space-y-2">
      <Label>
        {t('الحساب')} <span className="text-red-500">*</span>
      </Label>
      <select
        className="input w-full"
        disabled={isLoading}
        value={draft.user_id ?? ''}
        onChange={(e) => onChange({ ...draft, user_id: e.target.value === '' ? null : Number(e.target.value) })}
      >
        <option value="">{isLoading ? t('جارٍ التحميل...') : t('— اختر حساباً غير مرتبط بموظف —')}</option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name} — {user.email}
            {user.is_active ? '' : ` (${t('مغلق')})`}
          </option>
        ))}
      </select>
      {!isLoading && users.length === 0 && (
        <p className="text-xs text-slate-500">{t('لا توجد حسابات داخلية غير مرتبطة بموظفين.')}</p>
      )}
      <FieldError message={errors[linkErrorKey]} />
    </div>
  )
}

// ── Create mode: fields live inside the employee form ─────────────────────────

interface DraftSectionProps {
  draft: AccountDraft
  onChange: (draft: AccountDraft) => void
  errors: Record<string, string>
}

/** Account step of the "new employee/driver" form; submitted with the employee payload. */
export function NewEmployeeAccountSection({ draft, onChange, errors }: DraftSectionProps) {
  return (
    <FormSectionCard icon={<KeyRound className="h-5 w-5" />} title={t('حساب الدخول على النظام')}>
      <p className="mb-4 text-sm text-slate-500">
        {t('اختياري: يُفعَّل الحساب إذا كان الموظف سيستخدم النظام، ويُغلق تلقائيًا عند إنهاء الخدمة.')}
      </p>
      <ModeSwitch draft={draft} onChange={onChange} allowNone />
      {draft.mode !== 'none' && (
        <div className="mt-5">
          {draft.mode === 'create' ? (
            <CreateFields draft={draft} onChange={onChange} errors={errors} errorPrefix="account." />
          ) : (
            <LinkFields draft={draft} onChange={onChange} errors={errors} linkErrorKey="user_id" />
          )}
        </div>
      )}
    </FormSectionCard>
  )
}

// ── Edit mode: the section acts on its own ────────────────────────────────────

export function EmployeeAccountPanel({ employee }: { employee: Employee }) {
  const [draft, setDraft] = useState<AccountDraft>({ ...EMPTY_ACCOUNT_DRAFT, mode: 'create' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const createAccount = useCreateEmployeeAccount()
  const setLink = useSetEmployeeAccountLink()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const user = employee.user ?? null
  const mode = draft.mode === 'create' && !hasPermission('employees.create-account') ? 'link' : draft.mode

  const captureErrors = (error: unknown) => {
    const v = getValidationErrors(error)
    if (v) setErrors(Object.fromEntries(Object.entries(v).map(([k, m]) => [k, m[0] ?? ''])))
  }

  const submit = () => {
    setErrors({})
    if (mode === 'create') {
      createAccount.mutate(
        { employeeId: employee.id, data: accountDraftToInput(draft) },
        { onSuccess: () => setDraft({ ...EMPTY_ACCOUNT_DRAFT, mode: 'create' }), onError: captureErrors }
      )
    } else if (draft.user_id) {
      setLink.mutate({ employeeId: employee.id, userId: draft.user_id }, { onError: captureErrors })
    }
  }

  const busy = createAccount.isPending || setLink.isPending

  return (
    <FormSectionCard icon={<KeyRound className="h-5 w-5" />} title={t('حساب الدخول على النظام')}>
      {user ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800">{user.name}</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset whitespace-nowrap',
                  user.is_active
                    ? 'bg-[#2E9B6A]/[0.08] text-[#22774F] ring-[#2E9B6A]/15'
                    : 'bg-red-50 text-red-700 ring-red-200'
                )}
              >
                {user.is_active ? t('مفعّل') : t('مغلق')}
              </span>
            </div>
            <p className="text-sm text-slate-500" dir="ltr">
              {user.email}
            </p>
            {!user.is_active && (
              <p className="text-xs text-red-600">{t('الحساب مغلق؛ يمكن للمسؤول فتحه من شاشة المستخدمين.')}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Can permission="users.show">
              <Link to={`/users/${user.id}`}>
                <Button type="button" variant="outline">
                  {t('فتح الحساب')}
                </Button>
              </Link>
            </Can>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (confirm(t('إلغاء ربط الحساب بالموظف؟ الحساب نفسه لن يُحذف.'))) {
                  setLink.mutate({ employeeId: employee.id, userId: null })
                }
              }}
            >
              <Unlink className="h-4 w-4" />
              {t('إلغاء الربط')}
            </Button>
          </div>
        </div>
      ) : employee.status !== 'active' ? (
        <p className="text-sm text-slate-500">{t('الموظف منتهي الخدمة؛ لا يمكن إنشاء حساب دخول له.')}</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            {t('الموظف ليس له حساب دخول. أنشئ حساباً جديداً أو اربطه بحساب موجود.')}
          </p>
          <ModeSwitch draft={{ ...draft, mode }} onChange={setDraft} allowNone={false} />
          <div className="mt-5">
            {mode === 'create' ? (
              <CreateFields draft={draft} onChange={setDraft} errors={errors} errorPrefix="" />
            ) : (
              <LinkFields draft={{ ...draft, mode }} onChange={setDraft} errors={errors} linkErrorKey="user_id" />
            )}
          </div>
          <div className="mt-5 flex justify-end">
            <Button type="button" onClick={submit} disabled={busy || (mode === 'link' && !draft.user_id)}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'create' ? t('إنشاء الحساب') : t('ربط الحساب')}
            </Button>
          </div>
        </>
      )}
    </FormSectionCard>
  )
}

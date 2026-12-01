import type { EmployeeAccountInput, EmployeeInput } from '../types/hr.types'

export type AccountMode = 'none' | 'create' | 'link'

/** Local state of the "login account" section. */
export interface AccountDraft {
  mode: AccountMode
  email: string
  password: string
  password_confirmation: string
  department_id: number | null
  roles: string[]
  user_id: number | null
}

export const EMPTY_ACCOUNT_DRAFT: AccountDraft = {
  mode: 'none',
  email: '',
  password: '',
  password_confirmation: '',
  department_id: null,
  roles: [],
  user_id: null,
}

export function accountDraftToInput(draft: AccountDraft): EmployeeAccountInput {
  return {
    email: draft.email,
    password: draft.password,
    password_confirmation: draft.password_confirmation,
    department_id: draft.department_id,
    ...(draft.roles.length > 0 ? { roles: draft.roles } : {}),
  }
}

/** Extra payload for a new employee: `account` to create one, or `user_id` to link. */
export function accountDraftToEmployeePayload(draft: AccountDraft): Pick<EmployeeInput, 'account' | 'user_id'> {
  if (draft.mode === 'create') return { account: accountDraftToInput(draft) }
  if (draft.mode === 'link' && draft.user_id) return { user_id: draft.user_id }
  return {}
}

/** Server errors that belong to the account section (not to a form field). */
export function pickAccountErrors(validationErrors: Record<string, string[]>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(validationErrors)
      .filter(([key]) => key.startsWith('account.') || key === 'user_id')
      .map(([key, messages]) => [key, messages[0] ?? ''])
  )
}

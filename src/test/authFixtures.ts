import type { AuthUser } from '@/features/auth/types/auth.type'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'

export function makeAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 1,
    name: t('مستخدم الاختبار'),
    email: 'tester@example.com',
    status: 1,
    status_label: t('نشط'),
    roles: ['viewer'],
    permissions: ['users.destroy', 'user-roles.sync-roles', 'user-roles.show'],
    ...overrides,
  }
}

export function seedAuthUser(overrides: Partial<AuthUser> = {}) {
  useAuthStore.setState({
    user: makeAuthUser(overrides),
    isAuthenticated: true,
    isSessionReady: true,
  })
}

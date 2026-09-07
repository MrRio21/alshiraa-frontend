import type { AuditActor, AuditValueMap } from '../types/audit.type'

const SYSTEM_SOURCES = new Set(['console', 'cli', 'system', 'seeder', 'password_reset'])

function metadataText(metadata: AuditValueMap | null | undefined, key: string): string | null {
  const value = metadata?.[key]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

export function getAuditActorLabel(
  actor: AuditActor | null | undefined,
  metadata?: AuditValueMap | null
): { name: string; secondary?: string; isSystem: boolean } {
  if (actor && (actor.name || actor.id)) {
    return {
      name: actor.name?.trim() || `مستخدم #${actor.id}`,
      secondary: actor.name?.trim() ? `#${actor.id}` : undefined,
      isSystem: false,
    }
  }

  const source = metadataText(metadata, 'source') ?? metadataText(metadata, 'actor_type')
  if (source === 'password_reset') {
    return { name: 'عملية نظام', secondary: 'إعادة تعيين كلمة المرور', isSystem: true }
  }
  if (source === 'console' || source === 'cli') {
    return { name: 'عملية نظام', secondary: 'سطر الأوامر', isSystem: true }
  }
  if (source === 'seeder') {
    return { name: 'النظام', secondary: 'تهيئة', isSystem: true }
  }
  if (source && SYSTEM_SOURCES.has(source)) {
    return { name: 'النظام', isSystem: true }
  }

  return { name: 'النظام', isSystem: true }
}

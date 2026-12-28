import { useState } from 'react'
import { Info, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useYards } from '@/features/yards/hooks/useYards'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import type { UserYards } from '../api/userYards.api'
import { useUpdateUserYards, useUserYards } from '../hooks/useUserYards'

function Spinner() {
  return (
    <div className="flex h-40 items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
    </div>
  )
}

/** The yards the user works on; they see nothing of the others. */
export function UserYardsTab({ userId, locked }: { userId: number; locked: boolean }) {
  const { data } = useUserYards(userId)
  if (!data) return <Spinner />

  return <UserYardsForm key={data.yards.map((yard) => yard.id).join('|')} userId={userId} access={data} locked={locked} />
}

function UserYardsForm({ userId, access, locked }: { userId: number; access: UserYards; locked: boolean }) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canEdit = !locked && hasPermission('user-yards.update') && hasPermission('yards.view-all')
  const { data, isLoading } = useYards({ per_page: 200, status: 'all' }, { enabled: canEdit })
  const { mutate: save, isPending } = useUpdateUserYards(userId)
  const [selected, setSelected] = useState<number[]>(() => access.yards.map((yard) => yard.id))

  if (canEdit && isLoading) return <Spinner />
  // Without the edit permission only the assigned yards are listed, read-only.
  const yards = canEdit ? getPaginatedItems(data) : access.yards

  const toggle = (id: number) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))

  return (
    <div className="card space-y-4 p-4">
      <div className="flex items-start gap-2 rounded-lg border border-navy-100 bg-navy-50 px-4 py-3 text-sm text-navy-800">
        <Info className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <p className="text-start">
          {access.sees_all
            ? t('لدى المستخدم صلاحية «كل الساحات»، فيرى جميع الساحات مهما كان الاختيار هنا.')
            : t('يرى المستخدم الساحات المحددة هنا فقط ويعمل عليها. بدون تحديد لا يرى أي ساحة.')}
        </p>
      </div>

      {yards.length === 0 ? (
        <p className="text-start text-sm text-slate-400">{t('لا توجد ساحات')}</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {yards.map((yard) => (
            <label
              key={yard.id}
              className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                className="h-4 w-4 flex-shrink-0 rounded border-slate-300"
                checked={selected.includes(yard.id)}
                disabled={!canEdit || isPending}
                onChange={() => toggle(yard.id)}
              />
              <span className="min-w-0 break-words text-start text-slate-800">{yard.name}</span>
              <bdi className="ms-auto flex-shrink-0 font-mono text-xs text-slate-400">{yard.code}</bdi>
            </label>
          ))}
        </div>
      )}

      {canEdit && (
        <div className="flex justify-end">
          <Button onClick={() => save(selected)} disabled={isPending}>
            {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
            {t('حفظ الساحات')}
          </Button>
        </div>
      )}
    </div>
  )
}

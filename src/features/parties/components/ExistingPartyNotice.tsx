import { Link } from 'react-router-dom'
import { ArrowUpLeft, BadgeCheck, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/t'
import type { ExistingParty, PartySide } from '../types/party.type'
import { worksWith } from '../utils/partyIdentity'
import { PartySideBadges } from './PartySideBadges'

interface PartyActionProps {
  party: ExistingParty
  side: PartySide
  basePath: string
  onAdd: (party: ExistingParty) => void
  adding: boolean
}

/** Already on this side: open it. On the other one only: add it here, one click. */
function PartyAction({ party, side, basePath, onAdd, adding }: PartyActionProps) {
  if (worksWith(party, side)) {
    return (
      <Link to={`${basePath}/${party.id}`} className="btn-ghost inline-flex shrink-0 items-center gap-1.5 text-sm">
        <ArrowUpLeft className="h-4 w-4 ltr:-scale-x-100" aria-hidden />
        {t('فتح الصفحة')}
      </Link>
    )
  }
  return (
    <Button type="button" size="sm" className="shrink-0" disabled={adding} onClick={() => onAdd(party)}>
      {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" aria-hidden />}
      {side === 'yards' ? t('إضافة للساحات') : t('إضافة للنقل')}
    </Button>
  )
}

const dash = (value: string | null) => <span dir="ltr">{value || '—'}</span>

/** The number typed belongs to a record we have: its details, and one action instead of a second copy. */
export function ExistingPartyCard({ editing = false, ...props }: PartyActionProps & { editing?: boolean }) {
  const { party, side } = props
  const here = worksWith(party, side)
  const details: [string, string | null][] = [
    [t('الكود'), party.code],
    party.legal_type === 'person' ? [t('رقم الهوية / الإقامة'), party.identity_number] : [t('السجل التجاري'), party.commercial_registration],
    ...(party.legal_type === 'person' ? [] : [[t('الرقم الضريبي'), party.tax_number] as [string, string | null]]),
    [t('الهاتف'), party.phone],
  ]

  return (
    <div role="status" data-testid="existing-party" className="rounded-xl border border-navy-100 bg-navy-50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-navy-700 shadow-sm">
            <BadgeCheck className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {editing ? t('هذا الرقم مسجل لطرف آخر') : here ? t('مسجل هنا من قبل، ولا يحتاج إضافة') : side === 'yards' ? t('مسجل من قبل في النقل') : t('مسجل من قبل في الساحات')}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-base font-bold text-navy-900">
              {party.name}
              <PartySideBadges party={party} />
            </p>
          </div>
        </div>
        {!editing && <PartyAction {...props} />}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-navy-100 pt-3 text-sm sm:grid-cols-4">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="truncate font-medium text-slate-800">{dash(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Records with a close name, in case the number was never written on them. */
export function SimilarParties({ parties, addingId, ...props }: Omit<PartyActionProps, 'party' | 'adding'> & { parties: ExistingParty[]; addingId: number | null }) {
  if (parties.length === 0) return null

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3" data-testid="similar-parties">
      <p className="mb-1 text-xs font-medium text-slate-500">{t('مسجل باسم قريب. هل تقصد أحدهم؟')}</p>
      <ul className="divide-y divide-slate-200">
        {parties.map((party) => (
          <li key={party.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
              {party.name}
              <PartySideBadges party={party} />
              {party.phone && <span dir="ltr" className="text-xs font-normal text-slate-500">{party.phone}</span>}
            </span>
            <PartyAction party={party} adding={addingId === party.id} {...props} />
          </li>
        ))}
      </ul>
    </div>
  )
}

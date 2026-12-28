import { useNavigate } from 'react-router-dom'
import { IdCard } from 'lucide-react'
import { t } from '@/i18n/t'
import { useAddPartyToSide, type PartyLookup } from '../hooks/useParties'
import type { ExistingParty, PartyKind, PartySide } from '../types/party.type'
import type { IdentityFormValues } from '../utils/partyIdentity'
import { ExistingPartyCard, SimilarParties } from './ExistingPartyNotice'
import { PartyIdentitySection } from './PartyIdentitySection'

interface PartyIdentityCardProps {
  kind: PartyKind
  side: PartySide
  basePath: string
  editing: boolean
  values: IdentityFormValues
  errors: Partial<Record<keyof IdentityFormValues, string>>
  onChange: (field: keyof IdentityFormValues, value: string) => void
  lookup: PartyLookup
  /** The name field, shown with the number so a close name turns up right away; hidden once a record is found. */
  children?: React.ReactNode
}

export function PartyIdentityCard({ kind, side, basePath, editing, values, errors, onChange, lookup, children }: PartyIdentityCardProps) {
  const navigate = useNavigate()
  const add = useAddPartyToSide(kind, side)
  const onAdd = (party: ExistingParty) => add.mutate(party.id, { onSuccess: () => navigate(`${basePath}/${party.id}`) })
  const action = { side, basePath, onAdd }

  return (
    <section className="card p-4 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
        <IdCard className="h-5 w-5 text-navy-700" aria-hidden />
        {kind === 'clients' ? t('من هو العميل؟') : t('من هو المورد؟')}
      </h2>
      <div className="space-y-4">
        <PartyIdentitySection values={values} errors={errors} onChange={onChange} lookup={lookup} />
        {lookup.match ? (
          <ExistingPartyCard party={lookup.match} adding={add.isPending} editing={editing} {...action} />
        ) : null}
        {!lookup.match || editing ? children : null}
        {!lookup.match && !editing ? <SimilarParties parties={lookup.similar} addingId={add.isPending ? add.variables : null} {...action} /> : null}
      </div>
    </section>
  )
}

import { UserCheck } from 'lucide-react'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useWalkInLookup } from '../../hooks/useYardWalkIns'

const actionClass = 'font-medium text-navy-700 hover:underline'

/** The ID number typed is a registered client's, or of someone who came before. */
export function WalkInHint({
  idNumber,
  onPickClient,
  onFill,
}: {
  idNumber: string
  onPickClient: (clientId: number) => void
  onFill: (person: { name: string; phone: string }) => void
}) {
  const { data } = useWalkInLookup(idNumber)
  const client = data?.client
  const person = data?.person
  if (!client && !person) return null

  return (
    <p className="col-span-full flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">
      <UserCheck className="h-4 w-4 shrink-0" aria-hidden />
      {client ? (
        <>
          <span>{t('هذه هوية عميل مسجل')}: <strong>{localizedName(client)}</strong></span>
          <button type="button" className={actionClass} onClick={() => onPickClient(client.id)}>{t('اختياره بدلًا من ذلك')}</button>
        </>
      ) : person ? (
        <>
          <span>{t('سبق له إدخال شحنات')} ({person.entries}): <strong>{person.name}</strong>. {t('يُفضَّل تسجيله كعميل.')}</span>
          <button type="button" className={actionClass} onClick={() => onFill(person)}>{t('تعبئة بياناته')}</button>
        </>
      ) : null}
    </p>
  )
}

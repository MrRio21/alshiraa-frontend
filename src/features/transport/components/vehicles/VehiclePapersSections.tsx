import { useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { CreditCard, FileBadge, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PaperCard } from '@/components/shared/PaperCard'
import { transportVehicleService } from '../../api/transportVehicleService'
import type { VehicleFormInput } from '../../schemas/vehicle.schema'
import type { TransportVehicle, TransportVehicleFileKind } from '../../types/transportVehicle.types'
import { ExpiryBadge } from '../shared/TransportRegisterTable'
import { ExtraPaperCards } from '../shared/papers/ExtraPaperCards'
import { PaperCopyField } from '../shared/papers/PaperCopyField'
import { PortPermitsCard } from '../shared/papers/PortPermitsCard'
import { FieldError } from '../shared/papers/paperUi'
import { firstErrorCard, usePaperAccordion } from '../shared/papers/usePaperAccordion'
import { t } from '@/i18n/t'

/** Each fixed card: its number field, its expiry field and its copy. */
const FIXED_CARDS = [
  {
    kind: 'registration',
    title: 'رخصة السير',
    numberLabel: 'رقم رخصة السير',
    number: 'registration_number',
    expiry: 'registration_expiry_date',
    file: 'registration_file',
    fileLabel: 'مرفق رخصة السير',
  },
  {
    kind: 'insurance',
    title: 'تأمين المركبة',
    numberLabel: 'رقم وثيقة التأمين',
    number: 'insurance_policy_number',
    expiry: 'insurance_expiry_date',
    file: 'insurance_file',
    fileLabel: 'مرفق التأمين',
  },
  {
    kind: 'operating_card',
    title: 'كارت تشغيل المركبة',
    numberLabel: 'رقم كارت التشغيل',
    number: 'operating_card_number',
    expiry: 'operating_card_expiry_date',
    file: 'operating_card_file',
    fileLabel: 'مرفق كارت التشغيل',
  },
] as const satisfies readonly {
  kind: TransportVehicleFileKind
  title: string
  numberLabel: string
  number: keyof VehicleFormInput
  expiry: keyof VehicleFormInput
  file: keyof VehicleFormInput
  fileLabel: string
}[]

const ICONS: Record<TransportVehicleFileKind, ReactNode> = {
  registration: <FileBadge className="h-5 w-5" />,
  insurance: <ShieldCheck className="h-5 w-5" />,
  operating_card: <CreditCard className="h-5 w-5" />,
}

/** A card of the page's own fields, put before the papers in the same accordion. */
export interface VehicleLeadingCard {
  key: string
  icon: ReactNode
  title: string
  summary?: string
  hasError: boolean
  content: ReactNode
}

interface Props {
  /** Cards before the papers (the vehicle and registration data); the first starts open. */
  leadingCards?: VehicleLeadingCard[]
  register: UseFormRegister<VehicleFormInput>
  control: Control<VehicleFormInput>
  errors: FieldErrors<VehicleFormInput>
  /** Grows on every submit, so a failed save reopens the card with the error. */
  submitCount: number
  /** The saved vehicle when editing (its stored copies are listed). */
  vehicle?: TransportVehicle
}

/**
 * The page's leading cards, then رخصة السير, insurance, operating card, port permits and the papers the user
 * adds and names, each in its own card: all start closed, one is open at a
 * time, and opening another closes the first.
 */
export function VehiclePapersSections({ leadingCards = [], register, control, errors, submitCount, vehicle }: Props) {
  const values = useWatch({ control })

  const cardError = (card: (typeof FIXED_CARDS)[number]) => !!(errors[card.number] || errors[card.expiry] || errors[card.file])
  const { open, setOpen, toggle } = usePaperAccordion(
    firstErrorCard(
      Object.fromEntries([
        ...leadingCards.map((card) => [card.key, card.hasError]),
        ...FIXED_CARDS.map((card) => [card.kind, cardError(card)]),
      ]) as Record<string, boolean>,
      errors,
      (values.extra_papers ?? []).map((paper) => ({ uid: paper?.uid ?? '' })),
    ),
    submitCount,
    leadingCards[0]?.key ?? null,
  )

  return (
    <div className="space-y-3">
      {leadingCards.map((card) => (
        <PaperCard
          key={card.key}
          id={card.key}
          icon={card.icon}
          title={card.title}
          summary={card.summary}
          hasFile={false}
          hasError={card.hasError}
          open={open === card.key}
          onToggle={() => toggle(card.key)}
        >
          {card.content}
        </PaperCard>
      ))}

      {FIXED_CARDS.map((card) => {
        const number = values[card.number] as string | null | undefined
        const expiry = values[card.expiry] as string | null | undefined
        const storedName = vehicle?.[`${card.kind}_file_name`] ?? null
        return (
          <PaperCard
            key={card.kind}
            id={card.kind}
            icon={ICONS[card.kind]}
            title={t(card.title)}
            summary={number || undefined}
            hasFile={!!values[card.file] || !!storedName}
            hasError={cardError(card)}
            open={open === card.kind}
            onToggle={() => toggle(card.kind)}
          >
            <div className="space-y-2">
              <Label htmlFor={card.number}>{t(card.numberLabel)}</Label>
              <Input id={card.number} {...register(card.number)} dir="ltr" />
              <FieldError message={errors[card.number]?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={card.expiry}>{t('تاريخ الانتهاء')}</Label>
              <Input id={card.expiry} type="date" {...register(card.expiry)} />
              <FieldError message={errors[card.expiry]?.message} />
              {expiry ? <ExpiryBadge date={expiry} /> : null}
            </div>
            <PaperCopyField
              name={card.file}
              label={t(card.fileLabel)}
              control={control}
              error={errors[card.file]?.message}
              storedName={storedName}
              storedPath={vehicle ? transportVehicleService.filePath(vehicle.id, card.kind) : undefined}
            />
          </PaperCard>
        )
      })}

      <PortPermitsCard register={register} control={control} errors={errors} open={open === 'port_permits'} onToggle={() => toggle('port_permits')} />

      <ExtraPaperCards
        register={register}
        control={control}
        errors={errors}
        open={open}
        setOpen={setOpen}
        toggle={toggle}
        filePath={vehicle ? (fileId) => transportVehicleService.paperFilePath(vehicle.id, fileId) : undefined}
      />
    </div>
  )
}

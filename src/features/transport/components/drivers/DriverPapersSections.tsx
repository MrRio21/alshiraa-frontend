import { useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { CreditCard, IdCard } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PaperCard } from '@/components/shared/PaperCard'
import { transportDriverService } from '../../api/transportDriverService'
import type { DriverFormInput } from '../../schemas/driver.schema'
import type { TransportDriver } from '../../types/transportDriver.types'
import { ExpiryBadge } from '../shared/TransportRegisterTable'
import { ExtraPaperCards } from '../shared/papers/ExtraPaperCards'
import { PaperCopyField } from '../shared/papers/PaperCopyField'
import { PortPermitsCard } from '../shared/papers/PortPermitsCard'
import { FieldError } from '../shared/papers/paperUi'
import { LeadingCards, type LeadingCard } from '../shared/papers/LeadingCards'
import { firstErrorCard, leadingCardErrors, usePaperAccordion } from '../shared/papers/usePaperAccordion'
import { t } from '@/i18n/t'

interface PapersProps {
  /** Cards before the papers (the driver's basic data); the first starts open. */
  leadingCards?: LeadingCard[]
  register: UseFormRegister<DriverFormInput>
  control: Control<DriverFormInput>
  errors: FieldErrors<DriverFormInput>
  /** Grows on every submit, so a failed save reopens the card with the error. */
  submitCount: number
  /** The saved driver when editing (its stored copies are listed). */
  driver?: TransportDriver
}

/**
 * The page's leading cards, then licence, operating card, port permits and the papers the user adds and
 * names, each in its own card: all start closed, one is open at a time, and
 * opening another closes the first.
 */
export function DriverPapersSections({ leadingCards = [], register, control, errors, submitCount, driver }: PapersProps) {
  const [licenseNumber, licenseExpiry, licenseFile, cardNumber, cardExpiry, cardFile, papers] = useWatch({
    control,
    name: ['license_number', 'license_expiry_date', 'license_file', 'driver_card_number', 'driver_card_expiry_date', 'driver_card_file', 'extra_papers'],
  })

  const licenseError = !!(errors.license_number || errors.license_expiry_date || errors.license_file)
  const cardError = !!(errors.driver_card_number || errors.driver_card_issue_date || errors.driver_card_expiry_date || errors.driver_card_file)
  const { open, setOpen, toggle } = usePaperAccordion(
    firstErrorCard({ ...leadingCardErrors(leadingCards), license: licenseError, driver_card: cardError }, errors, papers ?? []),
    submitCount,
    leadingCards[0]?.key ?? null,
  )
  const copyPath = (kind: 'license' | 'driver_card') => (driver ? transportDriverService.filePath(driver.id, kind) : undefined)

  return (
    <div className="space-y-3">
      <LeadingCards cards={leadingCards} open={open} toggle={toggle} />

      <PaperCard
        id="license"
        icon={<IdCard className="h-5 w-5" />}
        title={t('الرخصة')}
        summary={licenseNumber ?? undefined}
        hasFile={!!licenseFile || !!driver?.license_file_name}
        hasError={licenseError}
        open={open === 'license'}
        onToggle={() => toggle('license')}
      >
        <div className="space-y-2">
          <Label htmlFor="license_number">{t('رقم الرخصة')}</Label>
          <Input id="license_number" {...register('license_number')} dir="ltr" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="license_expiry_date">{t('تاريخ انتهاء الرخصة')}</Label>
          <Input id="license_expiry_date" type="date" {...register('license_expiry_date')} />
          {licenseExpiry ? <ExpiryBadge date={licenseExpiry} /> : null}
        </div>
        <PaperCopyField
          name="license_file"
          label={t('مرفق الرخصة')}
          control={control}
          error={errors.license_file?.message}
          storedName={driver?.license_file_name}
          storedPath={copyPath('license')}
        />
      </PaperCard>

      <PaperCard
        id="driver_card"
        icon={<CreditCard className="h-5 w-5" />}
        title={t('كارت تشغيل السائق')}
        summary={cardNumber ?? undefined}
        hasFile={!!cardFile || !!driver?.driver_card_file_name}
        hasError={cardError}
        open={open === 'driver_card'}
        onToggle={() => toggle('driver_card')}
      >
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="driver_card_number">{t('رقم كارت التشغيل')}</Label>
          <Input id="driver_card_number" {...register('driver_card_number')} dir="ltr" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="driver_card_issue_date">{t('تاريخ الإصدار')}</Label>
          <Input id="driver_card_issue_date" type="date" {...register('driver_card_issue_date')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="driver_card_expiry_date">{t('تاريخ الانتهاء')}</Label>
          <Input id="driver_card_expiry_date" type="date" {...register('driver_card_expiry_date')} />
          <FieldError message={errors.driver_card_expiry_date?.message} />
          {cardExpiry ? <ExpiryBadge date={cardExpiry} /> : null}
        </div>
        <PaperCopyField
          name="driver_card_file"
          label={t('مرفق كارت التشغيل')}
          control={control}
          error={errors.driver_card_file?.message}
          storedName={driver?.driver_card_file_name}
          storedPath={copyPath('driver_card')}
        />
      </PaperCard>

      <PortPermitsCard register={register} control={control} errors={errors} open={open === 'port_permits'} onToggle={() => toggle('port_permits')} />

      <ExtraPaperCards
        register={register}
        control={control}
        errors={errors}
        open={open}
        setOpen={setOpen}
        toggle={toggle}
        filePath={driver ? (fileId) => transportDriverService.paperFilePath(driver.id, fileId) : undefined}
      />
    </div>
  )
}

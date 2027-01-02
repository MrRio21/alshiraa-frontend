import { useState } from 'react'
import { Loader2, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { useAuthStore } from '@/store/authStore'
import { yardExitService } from '../api/yardExitService'
import { useYardEntry } from '../hooks/useYardEntries'
import { useSetExitDriver } from '../hooks/useYardExits'
import type { YardExit, YardExitDriver } from '../types/yardExit.type'
import { Field } from './form/Field'

async function printGateCard(entryId: number) {
  try {
    openBlobInNewTab(await downloadAuthorizedFile(yardExitService.gateCardPath(entryId)))
  } catch {
    toast.error(t('تعذر فتح ملف الطباعة'))
  }
}

/**
 * Prints the card a container leaves with, once it left. Whoever works the gate
 * is first asked who drives it out: it is often not who brought it in.
 */
export function GateOutCardButton({ exit, number, iconOnly = false }: { exit: YardExit; number?: string; iconOnly?: boolean }) {
  const canPrint = useAuthStore((state) => state.hasPermission('yard-exits.show'))
  const canSetDriver = useAuthStore((state) => state.hasPermission('yard-exits.release'))
  const [asking, setAsking] = useState(false)
  const [printing, setPrinting] = useState(false)
  if (!canPrint || !exit.released_at) return null

  const label = t('طباعة بطاقة الخروج')
  const print = async () => {
    setPrinting(true)
    await printGateCard(exit.yard_entry_id)
    setPrinting(false)
  }
  const shared = {
    type: 'button' as const,
    disabled: printing,
    onClick: () => (canSetDriver ? setAsking(true) : void print()),
    'aria-label': number ? `${label} ${number}` : label,
  }
  const icon = printing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />

  return (
    <>
      {iconOnly ? (
        <button {...shared} className="rounded-md p-1.5 text-navy-700 hover:bg-slate-100 disabled:opacity-50" title={label}>
          {icon}
        </button>
      ) : (
        <Button {...shared} size="sm">
          {icon}
          {label}
        </Button>
      )}
      {asking && <DriverDialog exit={exit} onClose={() => setAsking(false)} />}
    </>
  )
}

const EMPTY: YardExitDriver = { driver_name: null, driver_phone: null, driver_id_number: null, vehicle_plate: null }

function DriverDialog({ exit, onClose }: { exit: YardExit; onClose: () => void }) {
  const canSeeEntry = useAuthStore((state) => state.hasPermission('yard-entries.show'))
  const { data: entry } = useYardEntry(canSeeEntry ? exit.yard_entry_id : undefined)
  const save = useSetExitDriver(exit.yard_entry_id)
  const [printing, setPrinting] = useState(false)
  const [driver, setDriver] = useState<YardExitDriver>({
    driver_name: exit.driver_name ?? null,
    driver_phone: exit.driver_phone ?? null,
    driver_id_number: exit.driver_id_number ?? null,
    vehicle_plate: exit.vehicle_plate ?? null,
  })
  const busy = save.isPending || printing

  const field = (name: keyof YardExitDriver, label: string, maxLength: number, ltr = false) => (
    <Field label={label} htmlFor={`gate-${name}`}>
      <Input
        id={`gate-${name}`}
        value={driver[name] ?? ''}
        maxLength={maxLength}
        dir={ltr ? 'ltr' : undefined}
        onChange={(event) => setDriver({ ...driver, [name]: event.target.value })}
      />
    </Field>
  )

  const submit = () => {
    const trimmed = Object.fromEntries(
      Object.keys(EMPTY).map((key) => [key, driver[key as keyof YardExitDriver]?.trim() || null])
    ) as unknown as YardExitDriver
    save.mutate(trimmed, {
      onSuccess: async () => {
        setPrinting(true)
        await printGateCard(exit.yard_entry_id)
        onClose()
      },
    })
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('بطاقة خروج الحاوية')}</DialogTitle>
          <DialogDescription>
            {t('بيانات السائق والشاحنة التي خرجت بالحاوية. ما يُترك فارغًا يُطبع مكانه سطر لكتابته باليد.')}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!busy) submit()
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field('driver_name', t('اسم السائق'), 255)}
            {field('vehicle_plate', t('رقم الشاحنة'), 50)}
            {field('driver_id_number', t('رقم هوية السائق'), 50, true)}
            {field('driver_phone', t('جوال السائق'), 50, true)}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {entry && (entry.driver_name || entry.vehicle_plate) && (
              <Button
                type="button"
                variant="ghost"
                className="sm:me-auto"
                onClick={() =>
                  setDriver({
                    driver_name: entry.driver_name,
                    driver_phone: entry.driver_phone,
                    driver_id_number: entry.driver_id_number ?? null,
                    vehicle_plate: entry.vehicle_plate,
                  })
                }
              >
                {t('نفس سائق الدخول')}
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
              {t('حفظ وطباعة')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

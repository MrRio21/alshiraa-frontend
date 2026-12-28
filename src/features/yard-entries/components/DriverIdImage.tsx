import { useCallback, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Eye, FileImage, Loader2, Trash2, Upload } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { downloadAuthorizedFile } from '@/lib/authorizedDownload'
import { getErrorMessage } from '@/lib/axios'
import { yardEntryKeys } from '@/lib/query-keys'
import { t } from '@/i18n/t'

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_BYTES = 10 * 1024 * 1024

function BlobPreview({ blob }: { blob: Blob }) {
  // The object URL lives exactly as long as the element showing it.
  const show = useCallback(
    (element: HTMLImageElement | HTMLIFrameElement | null) => {
      if (!element) return
      const url = URL.createObjectURL(blob)
      element.src = url
      return () => URL.revokeObjectURL(url)
    },
    [blob]
  )

  return blob.type === 'application/pdf' ? (
    <iframe ref={show} title={t('صورة هوية السائق')} className="h-[70vh] w-full rounded-lg border border-slate-200" />
  ) : (
    <img ref={show} alt={t('صورة هوية السائق')} className="mx-auto max-h-[70vh] rounded-lg object-contain" />
  )
}

/** Opens the ID copy over the page: a file just picked, or the saved one by its API path. */
export function ViewDriverIdButton({
  source,
  variant,
  size,
}: { source: File | string } & Pick<ButtonProps, 'variant' | 'size'>) {
  const [open, setOpen] = useState(false)
  const url = typeof source === 'string' ? source : null
  const { data: saved, error } = useQuery({
    queryKey: [...yardEntryKeys.all, 'driver-id-image', url],
    queryFn: () => downloadAuthorizedFile(url!),
    enabled: open && url !== null,
    // Personal data, and it can be replaced: never kept after closing.
    gcTime: 0,
    staleTime: 0,
  })
  const blob = typeof source === 'string' ? saved : source

  return (
    <>
      <Button type="button" variant={variant} size={size} onClick={() => setOpen(true)}>
        <Eye className="h-4 w-4" />
        {t('عرض الهوية')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl" aria-describedby={undefined}>
          <DialogHeader className="ps-6">
            <DialogTitle>{t('صورة هوية السائق')}</DialogTitle>
          </DialogHeader>
          {blob ? (
            <BlobPreview blob={blob} />
          ) : error ? (
            <p role="alert" className="py-10 text-center text-sm text-slate-600">
              {getErrorMessage(error, t('تعذر فتح الملف'))}
            </p>
          ) : (
            <Loader2 className="mx-auto my-10 h-8 w-8 animate-spin text-navy-700" />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Picks, views, replaces or removes the copy of the driver's ID. */
export function DriverIdImageField({
  file,
  saved,
  onPick,
  onRemove,
}: {
  file: File | null
  saved: { url: string; name: string | null } | null
  onPick: (file: File) => void
  onRemove: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const source = file ?? saved?.url ?? null

  const pick = (picked: File | undefined) => {
    if (!picked) return
    if (!TYPES.includes(picked.type)) return setError(t('اختر صورة (JPG أو PNG أو WEBP) أو ملف PDF'))
    if (picked.size > MAX_BYTES) return setError(t('حجم الملف أكبر من 10 ميجابايت'))
    setError(null)
    onPick(picked)
  }

  return (
    <div className="space-y-1.5">
      <input
        ref={input}
        id="driver-id-image"
        type="file"
        accept={TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          pick(event.target.files?.[0])
          // So the same file can be picked again after removing it.
          event.target.value = ''
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        {source && <ViewDriverIdButton source={source} />}
        <Button type="button" variant="outline" onClick={() => input.current?.click()}>
          <Upload className="h-4 w-4" />
          {source ? t('تغيير الصورة') : t('رفع صورة الهوية')}
        </Button>
        {source && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setError(null)
              onRemove()
            }}
          >
            <Trash2 className="h-4 w-4" />
            {t('إزالة')}
          </Button>
        )}
      </div>
      {source ? (
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
          <FileImage className="h-3.5 w-3.5 shrink-0" />
          <bdi className="truncate">{file?.name ?? saved?.name}</bdi>
        </p>
      ) : (
        <p className="text-xs text-slate-500">{t('صورة أو PDF بحد أقصى 10 ميجابايت')}</p>
      )}
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    </div>
  )
}

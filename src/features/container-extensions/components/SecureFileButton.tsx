import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadSecureFile, openBlobInNewTab, secureDownloadError } from '../utils/secureDownload'

export function SecureFileButton({
  url,
  label,
  fallbackError,
}: {
  url: string
  label: string
  fallbackError: string
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const open = async () => {
    setPending(true)
    setError(null)
    try {
      const blob = await downloadSecureFile(url)
      openBlobInNewTab(blob)
    } catch (err) {
      setError(secureDownloadError(err, fallbackError))
    } finally {
      setPending(false)
    }
  }

  return (
    <span className="inline-flex min-w-0 flex-col items-start gap-1">
      <Button type="button" variant="outline" size="sm" onClick={() => void open()} disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {label}
      </Button>
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </span>
  )
}

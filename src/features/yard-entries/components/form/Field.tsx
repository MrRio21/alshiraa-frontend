import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/** A label over its control, with the error under it. */
export function Field({
  label,
  htmlFor,
  required = false,
  error,
  className,
  children,
}: {
  label: string
  htmlFor?: string
  required?: boolean
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="text-red-500" aria-hidden> *</span>}
      </Label>
      {children}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  )
}

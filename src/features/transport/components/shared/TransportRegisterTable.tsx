import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { AlertTriangle, Clock3, Eye, Pencil, Power, ShieldCheck, Trash2 } from 'lucide-react'
import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns'
import { cn } from '@/lib/utils'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'

/*
 * Register table for transport master data (carriers, drivers, vehicles).
 * GS TRANS UNITED identity: navy leads, status uses green / amber / steel only,
 * IDs, phones and plates use the mono "data voice".
 */

// ── Shell ─────────────────────────────────────────────────────────────────────

export interface RegisterColumn {
  key: string
  label: ReactNode
  className?: string
}

interface RegisterTableProps {
  columns: RegisterColumn[]
  /** Extra classes on <table>, e.g. hideCols(...) for responsive columns. */
  tableClassName?: string
  children: ReactNode
  footer?: ReactNode
}

export function RegisterTable({ columns, tableClassName, children, footer }: RegisterTableProps) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-navy-100 bg-white shadow-[0_1px_2px_rgba(11,30,68,0.04),0_12px_32px_-18px_rgba(11,30,68,0.18)]">
      <div className="overflow-x-auto">
        <table className={cn('w-full border-separate border-spacing-0', tableClassName)}>
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap border-b border-navy-100 bg-navy-50 px-4 py-3 text-start text-[11.5px] font-semibold tracking-wide text-brand-steel',
                    index === columns.length - 1 && 'sticky end-0 z-[2] w-px text-center',
                    column.className
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      {footer}
    </div>
  )
}

/** Body cell. `actions` marks the sticky trailing cell. */
export function RegisterCell({
  children,
  className,
  actions,
  dir,
}: {
  children: ReactNode
  className?: string
  actions?: boolean
  dir?: 'ltr' | 'rtl'
}) {
  return (
    <td
      dir={dir}
      className={cn(
        'whitespace-nowrap border-b border-navy-50 bg-white px-4 py-3.5 align-middle text-sm text-navy-900 transition-colors group-hover:bg-[#F7F8FB] group-last:border-b-0',
        actions &&
          'sticky end-0 z-[1] w-px shadow-[inset_1px_0_0_#EEF0F4] rtl:shadow-[inset_-1px_0_0_#EEF0F4]',
        className
      )}
    >
      {children}
    </td>
  )
}

export function RegisterRow({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={cn('group', className)}>{children}</tr>
}

// ── Identity ──────────────────────────────────────────────────────────────────

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '—'
  // Arabic letters join when placed side by side, so one letter reads cleaner.
  if (/[؀-ۿ]/.test(words[0])) return words[0].charAt(0)
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

export function RegisterAvatar({
  name,
  icon: Icon,
  size = 'md',
  muted,
}: {
  name?: string | null
  icon?: LucideIcon
  size?: 'sm' | 'md'
  muted?: boolean
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-display font-bold ring-1 ring-inset',
        size === 'md' ? 'h-10 w-10 text-[15px]' : 'h-7 w-7 rounded-md text-[12px]',
        muted
          ? 'bg-slate-50 text-slate-400 ring-slate-200'
          : 'bg-navy-50 text-navy-700 ring-navy-100'
      )}
    >
      {Icon ? (
        <Icon className={size === 'md' ? 'h-[18px] w-[18px]' : 'h-3.5 w-3.5'} />
      ) : (
        initialsOf(name ?? '')
      )}
    </span>
  )
}

interface IdentityCellProps {
  title: ReactNode
  subtitle?: ReactNode
  code?: string | null
  avatarName?: string | null
  avatarIcon?: LucideIcon
  to?: string
  inactive?: boolean
}

/** Primary column: avatar, name (links to the record) and its code. */
export function IdentityCell({
  title,
  subtitle,
  code,
  avatarName,
  avatarIcon,
  to,
  inactive,
}: IdentityCellProps) {
  const titleNode = (
    <span
      className={cn(
        'block max-w-[240px] truncate font-semibold text-navy-900',
        to && 'transition-colors hover:text-navy-600 hover:underline hover:underline-offset-4'
      )}
    >
      {title}
    </span>
  )

  return (
    <div className="flex min-w-[200px] items-center gap-3">
      <RegisterAvatar name={avatarName} icon={avatarIcon} muted={inactive} />
      <div className="min-w-0 leading-tight">
        {to ? <Link to={to}>{titleNode}</Link> : titleNode}
        <div className="mt-1 flex items-center gap-2 text-xs text-brand-steel">
          {code ? (
            <span dir="ltr" className="font-mono text-[11.5px] text-navy-500">
              {code}
            </span>
          ) : null}
          {code && subtitle ? <span className="h-3 w-px bg-navy-100" aria-hidden /> : null}
          {subtitle ? (
            <span dir="ltr" className="max-w-[180px] truncate">
              {subtitle}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

// ── Small data pieces ─────────────────────────────────────────────────────────

/** One icon + value line; `mono` for phones / numbers. */
export function MetaLine({
  icon: Icon,
  children,
  mono,
  muted,
}: {
  icon: LucideIcon
  children: ReactNode
  mono?: boolean
  muted?: boolean
}) {
  return (
    <span
      className={cn(
        'flex items-center gap-1.5 leading-tight',
        muted ? 'text-xs text-brand-steel' : 'text-[13px] text-navy-800'
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-navy-300" />
      <span dir={mono ? 'ltr' : undefined} className={cn('truncate', mono && 'font-mono text-[12.5px]')}>
        {children}
      </span>
    </span>
  )
}

export function MetaStack({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-1.5">{children}</div>
}

export function EmptyValue() {
  return <span className="text-navy-200">—</span>
}

/** Neutral tag for categories such as driver type or ownership. */
export function RegisterTag({
  children,
  icon: Icon,
  tone = 'neutral',
}: {
  children: ReactNode
  icon?: LucideIcon
  tone?: 'navy' | 'neutral'
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset',
        tone === 'navy'
          ? 'bg-navy-700/[0.06] text-navy-700 ring-navy-700/10'
          : 'bg-slate-50 text-slate-600 ring-slate-200'
      )}
    >
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </span>
  )
}

/** Compact counter, e.g. drivers / vehicles of a carrier. */
export function CountChip({
  icon: Icon,
  value,
  label,
}: {
  icon: LucideIcon
  value?: number | null
  label: string
}) {
  const empty = value == null || value === 0
  return (
    <span
      title={label}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs',
        empty ? 'border-dashed border-navy-100 text-navy-300' : 'border-navy-100 bg-white text-navy-700'
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="font-mono font-semibold tabular-nums">{value ?? 0}</span>
      <span className="text-brand-steel">{label}</span>
    </span>
  )
}

/** Active / inactive pill — green on track, steel otherwise (never red). */
export function StatusPill({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        isActive
          ? 'bg-[#2E9B6A]/10 text-[#22774F] ring-[#2E9B6A]/20'
          : 'bg-slate-100 text-brand-steel ring-slate-200'
      )}
    >
      <span
        aria-hidden
        className={cn('h-1.5 w-1.5 rounded-full', isActive ? 'bg-brand-green' : 'bg-navy-300')}
      />
      {isActive ? t('نشط') : t('غير نشط')}
    </span>
  )
}

/** Licence / document expiry with a state hint. */
export function ExpiryBadge({ date }: { date?: string | null }) {
  if (!date) return <EmptyValue />
  const parsed = parseISO(date)
  if (!isValid(parsed)) return <span className="font-mono text-xs">{date}</span>

  const days = differenceInCalendarDays(parsed, new Date())
  const formatted = format(parsed, 'dd/MM/yyyy')

  const state =
    days < 0
      ? {
          icon: AlertTriangle,
          text: `${t('منتهية منذ')} ${Math.abs(days)} ${t('يوم')}`,
          className: 'bg-amber-50 text-amber-800 ring-amber-300',
        }
      : days <= 30
        ? {
            icon: Clock3,
            text: `${t('تنتهي خلال')} ${days} ${t('يوم')}`,
            className: 'bg-amber-50/60 text-amber-700 ring-amber-200',
          }
        : {
            icon: ShieldCheck,
            text: t('سارية'),
            className: 'bg-[#2E9B6A]/[0.08] text-[#22774F] ring-[#2E9B6A]/15',
          }

  const Icon = state.icon
  return (
    <div className="flex flex-col items-start gap-1">
      <span dir="ltr" className="font-mono text-[12.5px] text-navy-800">
        {formatted}
      </span>
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset',
          state.className
        )}
      >
        <Icon className="h-3 w-3" />
        {state.text}
      </span>
    </div>
  )
}

/** Plate rendered like a number plate: number + plate type band. */
export function PlateBadge({
  number,
  type,
}: {
  number?: string | null
  type?: string | null
}) {
  if (!number) return <EmptyValue />
  return (
    <span
      dir="ltr"
      className="inline-flex items-stretch overflow-hidden rounded-md border-[1.5px] border-navy-700 bg-white shadow-[0_1px_0_rgba(11,30,68,0.08)]"
    >
      <span aria-hidden className="w-1.5 bg-navy-700" />
      <span className="px-2.5 py-1 font-mono text-[13px] font-semibold tracking-[0.12em] text-navy-900">
        {number}
      </span>
      {type ? (
        <span className="flex items-center border-s border-navy-100 bg-navy-50 px-2 text-[11px] font-medium text-brand-steel">
          {type}
        </span>
      ) : null}
    </span>
  )
}

/** Link to a related record when the viewer may open it, plain text otherwise. */
export function RelatedLink({
  to,
  permission,
  icon: Icon,
  children,
}: {
  to: string
  permission: string
  icon: LucideIcon
  children: ReactNode
}) {
  const canOpen = useAuthStore((s) => s.hasPermission(permission))
  const content = (
    <>
      <Icon className="h-3.5 w-3.5 shrink-0 text-navy-300" />
      <span className="max-w-[200px] truncate">{children}</span>
    </>
  )
  return canOpen ? (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-navy-700 transition-colors hover:text-navy-600 hover:underline hover:underline-offset-4"
    >
      {content}
    </Link>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-navy-800">{content}</span>
  )
}

// ── Row actions ───────────────────────────────────────────────────────────────

const ACTION_BTN =
  'inline-flex h-8 w-8 items-center justify-center rounded-md text-brand-steel transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-300'

interface RegisterRowActionsProps {
  id: number
  basePath: string
  name: string
  isActive: boolean
  showPermission: string
  updatePermission: string
  destroyPermission?: string
  onToggleStatus?: () => void
  onDelete?: () => void
}

export function RegisterRowActions({
  id,
  basePath,
  name,
  isActive,
  showPermission,
  updatePermission,
  destroyPermission,
  onToggleStatus,
  onDelete,
}: RegisterRowActionsProps) {
  return (
    <div className="flex items-center justify-center gap-0.5">
      <Can permission={showPermission}>
        <Link
          to={`${basePath}/${id}`}
          className={cn(ACTION_BTN, 'hover:bg-navy-50 hover:text-navy-700')}
          title={t('عرض')}
          aria-label={`${t('عرض')} ${name}`}
        >
          <Eye className="h-4 w-4" />
        </Link>
      </Can>
      <Can permission={updatePermission}>
        <Link
          to={`${basePath}/${id}/edit`}
          className={cn(ACTION_BTN, 'hover:bg-navy-50 hover:text-navy-700')}
          title={t('تعديل')}
          aria-label={`${t('تعديل')} ${name}`}
        >
          <Pencil className="h-4 w-4" />
        </Link>
      </Can>
      {onToggleStatus ? (
        <Can permission={updatePermission}>
          <button
            type="button"
            onClick={onToggleStatus}
            className={cn(
              ACTION_BTN,
              isActive ? 'hover:bg-amber-50 hover:text-amber-700' : 'hover:bg-[#2E9B6A]/10 hover:text-[#22774F]'
            )}
            title={isActive ? t('إيقاف') : t('تفعيل')}
            aria-label={`${isActive ? t('إيقاف') : t('تفعيل')} ${name}`}
          >
            <Power className="h-4 w-4" />
          </button>
        </Can>
      ) : null}
      {onDelete && destroyPermission ? (
        <Can permission={destroyPermission}>
          <span className="mx-0.5 h-5 w-px bg-navy-100" aria-hidden />
          <button
            type="button"
            onClick={onDelete}
            className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
            title={t('حذف')}
            aria-label={`${t('حذف')} ${name}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </Can>
      ) : null}
    </div>
  )
}

// ── Loading / empty ───────────────────────────────────────────────────────────

const BAR_WIDTHS = [64, 78, 52, 70, 58, 82]

export function RegisterSkeleton({ rows = 8, cols }: { rows?: number; cols: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <RegisterRow key={row}>
          {Array.from({ length: cols }).map((__, col) => (
            <RegisterCell key={col} actions={col === cols - 1}>
              {col === 0 ? (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 animate-pulse rounded-lg bg-navy-50" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-32 animate-pulse rounded bg-navy-50" />
                    <div className="h-2.5 w-20 animate-pulse rounded bg-navy-50/70" />
                  </div>
                </div>
              ) : col === cols - 1 ? (
                <div className="mx-auto h-7 w-24 animate-pulse rounded-md bg-navy-50" />
              ) : (
                <div
                  className="h-3.5 animate-pulse rounded bg-navy-50"
                  style={{
                    width: `${BAR_WIDTHS[(row + col) % BAR_WIDTHS.length]}%`,
                    animationDelay: `${row * 60}ms`,
                  }}
                />
              )}
            </RegisterCell>
          ))}
        </RegisterRow>
      ))}
    </>
  )
}

import { Link } from 'react-router-dom'
import type { AuditTarget } from '../../types/audit.type'
import { getAuditTargetSubtitle, getAuditTargetTitle, looksLikeIdentifier } from '../../utils/auditTarget'
import { getAuditTargetPath } from '../../utils/auditRoutes'

interface AuditTargetLinkProps {
  target: AuditTarget | null | undefined
  className?: string
}

export function AuditTargetLink({ target, className = '' }: AuditTargetLinkProps) {
  const title = getAuditTargetTitle(target)
  const subtitle = getAuditTargetSubtitle(target)
  const path = getAuditTargetPath(target)
  const identifier = looksLikeIdentifier(title)

  const titleNode = (
    <span className={identifier ? 'font-medium' : 'font-medium'} dir={identifier ? 'ltr' : undefined}>
      {title}
    </span>
  )

  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      {path ? (
        <Link to={path} className="text-navy-700 hover:underline" onClick={(event) => event.stopPropagation()}>
          {titleNode}
        </Link>
      ) : (
        titleNode
      )}
      {subtitle && (
        <span className="text-xs text-slate-400" dir="ltr">
          {subtitle}
        </span>
      )}
    </div>
  )
}

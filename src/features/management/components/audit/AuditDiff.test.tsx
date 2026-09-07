import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuditDiff } from './AuditDiff'
import { REDACTED_VALUE_LABEL } from '../../utils/auditLabels'

describe('AuditDiff component', () => {
  it('renders a structured scalar change', () => {
    render(
      <AuditDiff
        item={{
          action: 'USER_DEPARTMENT_CHANGED',
          old_values: { department_id: 3 },
          new_values: { department_id: 2 },
          metadata: {},
        }}
      />
    )
    expect(screen.getByText('القسم')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.queryByText(/department_id/)).not.toBeInTheDocument()
  })

  it('renders added and removed roles', () => {
    render(
      <AuditDiff
        item={{
          action: 'USER_ROLE_SYNCED',
          old_values: {},
          new_values: {},
          metadata: { added: ['manager'], removed: ['operator'], retained: ['viewer'] },
        }}
      />
    )
    expect(screen.getByText('تمت الإضافة')).toBeInTheDocument()
    expect(screen.getByText('تمت الإزالة')).toBeInTheDocument()
    expect(screen.getByText('manager')).toBeInTheDocument()
    expect(screen.getByText('operator')).toBeInTheDocument()
  })

  it('shows the security redaction message for password actions', () => {
    render(
      <AuditDiff
        item={{
          action: 'ADMIN_PASSWORD_CHANGED',
          old_values: {},
          new_values: {},
          metadata: {},
        }}
      />
    )
    expect(screen.getByText(REDACTED_VALUE_LABEL)).toBeInTheDocument()
  })
})

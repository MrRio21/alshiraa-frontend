import { TODO_STATUS_LABELS } from '../constants/todo.constants'
import type { Todo, TodoStatus } from '../types/todo.type'

interface Props {
  todo: Todo
  disabled?: boolean
  onChange: (status: TodoStatus) => void
}

export function TodoStatusSelect({ todo, disabled, onChange }: Props) {
  const current = (todo.status as TodoStatus) || 'pending'

  return (
    <select
      className="input w-[150px]"
      disabled={disabled}
      value={current}
      onChange={(e) => {
        const next = e.target.value as TodoStatus
        if (next === current) return
        onChange(next)
      }}
    >
      {(Object.keys(TODO_STATUS_LABELS) as TodoStatus[]).map((value) => (
        <option key={value} value={value}>
          {TODO_STATUS_LABELS[value]}
        </option>
      ))}
    </select>
  )
}

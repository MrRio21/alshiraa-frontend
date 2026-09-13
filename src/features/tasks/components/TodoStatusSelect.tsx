import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { TODO_STATUS_LABELS } from '../constants/todo.constants'
import type { Todo, TodoStatus } from '../types/todo.type'
import { t } from '@/i18n/t'


interface Props {
  todo: Todo
  disabled?: boolean
  onChange: (status: TodoStatus) => void
}

const STATUS_TEXT_CLASS: Record<TodoStatus, string> = {
  pending: 'text-slate-700',
  completed: 'text-[#15803d]',
  cancelled: 'text-slate-500',
}

interface MenuPosition {
  top: number
  left: number
  width: number
  openUp: boolean
}

function getMenuPosition(trigger: HTMLElement): MenuPosition {
  const rect = trigger.getBoundingClientRect()
  const menuHeight = 132
  const gap = 4
  const spaceBelow = window.innerHeight - rect.bottom
  const openUp = spaceBelow < menuHeight && rect.top > menuHeight
  return {
    top: openUp ? rect.top - gap : rect.bottom + gap,
    left: rect.left,
    width: Math.max(rect.width, 116),
    openUp,
  }
}

export function TodoStatusSelect({ todo, disabled, onChange }: Props) {
  const current = (todo.status as TodoStatus) || 'pending'
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<MenuPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const syncPosition = () => {
    if (!triggerRef.current) return
    setPosition(getMenuPosition(triggerRef.current))
  }

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return
    }
    syncPosition()
  }, [open])

  useEffect(() => {
    if (!open) return

    const closeIfOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('pointerdown', closeIfOutside)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', syncPosition)
    window.addEventListener('scroll', syncPosition, true)
    return () => {
      window.removeEventListener('pointerdown', closeIfOutside)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', syncPosition)
      window.removeEventListener('scroll', syncPosition, true)
    }
  }, [open])

  const menu =
    open && position
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            data-todo-status-menu="true"
            className="rounded-lg border border-slate-200 bg-white py-0.5 shadow-md"
            style={{
              position: 'fixed',
              top: position.top,
              left: position.left,
              width: position.width,
              transform: position.openUp ? 'translateY(-100%)' : undefined,
              zIndex: 80,
            }}
          >
            {(Object.keys(TODO_STATUS_LABELS) as TodoStatus[]).map((value) => (
              <button
                key={value}
                type="button"
                role="option"
                aria-selected={value === current}
                className={cn(
                  'block w-full px-2.5 py-1.5 text-start text-xs hover:bg-slate-50',
                  value === current && 'bg-slate-50',
                  STATUS_TEXT_CLASS[value]
                )}
                onClick={() => {
                  setOpen(false)
                  if (value === current) return
                  onChange(value)
                }}
              >
                {t(TODO_STATUS_LABELS[value])}
              </button>
            ))}
          </div>,
          document.body
        )
      : null

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`حالة المهمة: ${t(TODO_STATUS_LABELS[current])}`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-8 w-[7.25rem] items-center justify-between gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-[#1B4F9C] focus:ring-2 focus:ring-[#1B4F9C]/20"
      >
        <span className={cn('font-semibold', STATUS_TEXT_CLASS[current])}>
          {t(TODO_STATUS_LABELS[current])}
        </span>
        <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
      </button>
      {menu}
    </>
  )
}

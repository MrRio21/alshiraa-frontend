import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

const GAP = 4
const EDGE = 8

interface RowActionsMenuProps {
  /** Accessible name of the "…" trigger. */
  label: string
  /** Menu items; call `close` after an item runs. */
  children: (close: () => void) => ReactNode
  triggerClassName?: string
  menuClassName?: string
  /** Replaces the "…" icon (and its icon-button size) with this content. */
  trigger?: ReactNode
}

/**
 * "…" overflow menu for table rows.
 *
 * The menu is portalled to <body> with fixed positioning, so a table wrapper
 * with `overflow-hidden` / `overflow-x-auto` can no longer clip it. It opens
 * from the trigger towards the inside of the viewport and flips above the
 * trigger when there is no room below.
 */
export function RowActionsMenu({ label, children, triggerClassName, menuClassName, trigger }: RowActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const close = () => setOpen(false)

  // Position before paint, straight on the element (no state round-trip).
  useLayoutEffect(() => {
    if (!open) return
    const trigger = triggerRef.current
    const menu = menuRef.current
    if (!trigger || !menu) return
    const rect = trigger.getBoundingClientRect()
    const width = menu.offsetWidth
    const height = menu.offsetHeight

    let left = rect.left
    if (left + width > window.innerWidth - EDGE) left = rect.right - width
    left = Math.max(EDGE, Math.min(left, window.innerWidth - width - EDGE))

    let top = rect.bottom + GAP
    if (top + height > window.innerHeight - EDGE && rect.top - height - GAP >= EDGE) {
      top = rect.top - height - GAP
    }

    menu.style.left = `${left}px`
    menu.style.top = `${top}px`
    menu.style.visibility = 'visible'
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    // A fixed menu would drift away from its row on scroll — close it instead.
    const onScrollOrResize = (event: Event) => {
      if (event.type === 'scroll' && menuRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScrollOrResize, true)
    window.addEventListener('resize', onScrollOrResize)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={cn(
          trigger
            ? 'inline-flex items-center gap-1 rounded-md transition-colors'
            : 'inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700',
          open && 'bg-slate-100 text-slate-700',
          triggerClassName
        )}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {trigger ?? <MoreHorizontal className="h-4 w-4" />}
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              style={{ position: 'fixed', top: 0, left: 0, visibility: 'hidden' }}
              className={cn(
                'z-50 min-w-[11rem] rounded-lg border border-slate-200 bg-white py-1 shadow-lg',
                menuClassName
              )}
            >
              {children(close)}
            </div>,
            document.body
          )
        : null}
    </>
  )
}

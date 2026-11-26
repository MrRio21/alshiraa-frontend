import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RowActionsMenu } from './RowActionsMenu'

function renderInClippingTable(onPick = vi.fn()) {
  render(
    <div data-testid="clipper" style={{ overflow: 'hidden', height: 20 }}>
      <RowActionsMenu label="more">
        {(close) => (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onPick()
              close()
            }}
          >
            item one
          </button>
        )}
      </RowActionsMenu>
    </div>
  )
  return onPick
}

describe('RowActionsMenu', () => {
  it('renders the menu outside the clipping row container', async () => {
    const user = userEvent.setup()
    renderInClippingTable()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'more' }))

    const menu = screen.getByRole('menu')
    expect(screen.getByTestId('clipper')).not.toContainElement(menu)
    expect(menu.parentElement).toBe(document.body)
    expect(menu.style.position).toBe('fixed')
    expect(menu.style.visibility).toBe('visible')
  })

  it('runs an item and closes', async () => {
    const user = userEvent.setup()
    const onPick = renderInClippingTable()
    await user.click(screen.getByRole('button', { name: 'more' }))
    await user.click(screen.getByRole('menuitem', { name: 'item one' }))
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes on Escape and on an outside click', async () => {
    const user = userEvent.setup()
    renderInClippingTable()
    await user.click(screen.getByRole('button', { name: 'more' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'more' }))
    await user.click(document.body)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})

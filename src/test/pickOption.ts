import { expect } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/**
 * Choose an option of a SelectField: wait until it can be opened (options loaded),
 * open it, then click the row with this value.
 */
export async function pickOption(user: UserEvent, field: HTMLElement, value: string | number): Promise<void> {
  await waitFor(() => expect(field).not.toBeDisabled())
  if (field.getAttribute('aria-expanded') !== 'true') await user.click(field)
  const row = await waitFor(() => {
    const found = within(screen.getByRole('listbox'))
      .getAllByRole('option')
      .find((option) => option.getAttribute('data-value') === String(value))
    if (!found) throw new Error(`No option with value "${value}"`)
    return found
  })
  await user.click(row)
}

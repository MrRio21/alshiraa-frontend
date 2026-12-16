import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { NotFoundPage } from './NotFoundPage'

describe('NotFoundPage', () => {
  it('an address that matches no page says so instead of rendering nothing', () => {
    render(
      <MemoryRouter initialEntries={['/accounting/expenses']}>
        <Routes>
          <Route path="accounting/shipments" element={<p>shipments</p>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'الصفحة غير موجودة' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'العودة للرئيسية' })).toBeInTheDocument()
  })
})

import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs'

function renderTabs(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/:lang/*"
          element={
            <Tabs defaultValue="clearance">
              <TabsList>
                <TabsTrigger value="clearance">متابعة التخليص</TabsTrigger>
              </TabsList>
              <TabsContent value="clearance">محتوى</TabsContent>
            </Tabs>
          }
        />
      </Routes>
    </MemoryRouter>
  )
}

describe('Tabs locale direction', () => {
  it('sets dir=rtl for Arabic so follow-up workspace content is not forced LTR', () => {
    const { container } = renderTabs('/ar/shipments/my/follow-up/1')
    expect(container.querySelector('[data-orientation]') ).toHaveAttribute('dir', 'rtl')
  })

  it('sets dir=ltr for English', () => {
    const { container } = renderTabs('/en/shipments/my/follow-up/1')
    expect(container.querySelector('[data-orientation]')).toHaveAttribute('dir', 'ltr')
  })
})

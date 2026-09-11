type HideFrom = 'lg' | 'xl'

const HIDE_LG: Record<number, string> = {
  1: '[&_th:nth-child(1)]:max-lg:hidden [&_td:nth-child(1)]:max-lg:hidden',
  2: '[&_th:nth-child(2)]:max-lg:hidden [&_td:nth-child(2)]:max-lg:hidden',
  3: '[&_th:nth-child(3)]:max-lg:hidden [&_td:nth-child(3)]:max-lg:hidden',
  4: '[&_th:nth-child(4)]:max-lg:hidden [&_td:nth-child(4)]:max-lg:hidden',
  5: '[&_th:nth-child(5)]:max-lg:hidden [&_td:nth-child(5)]:max-lg:hidden',
  6: '[&_th:nth-child(6)]:max-lg:hidden [&_td:nth-child(6)]:max-lg:hidden',
  7: '[&_th:nth-child(7)]:max-lg:hidden [&_td:nth-child(7)]:max-lg:hidden',
  8: '[&_th:nth-child(8)]:max-lg:hidden [&_td:nth-child(8)]:max-lg:hidden',
  9: '[&_th:nth-child(9)]:max-lg:hidden [&_td:nth-child(9)]:max-lg:hidden',
  10: '[&_th:nth-child(10)]:max-lg:hidden [&_td:nth-child(10)]:max-lg:hidden',
}

const HIDE_XL: Record<number, string> = {
  1: '[&_th:nth-child(1)]:max-xl:hidden [&_td:nth-child(1)]:max-xl:hidden',
  2: '[&_th:nth-child(2)]:max-xl:hidden [&_td:nth-child(2)]:max-xl:hidden',
  3: '[&_th:nth-child(3)]:max-xl:hidden [&_td:nth-child(3)]:max-xl:hidden',
  4: '[&_th:nth-child(4)]:max-xl:hidden [&_td:nth-child(4)]:max-xl:hidden',
  5: '[&_th:nth-child(5)]:max-xl:hidden [&_td:nth-child(5)]:max-xl:hidden',
  6: '[&_th:nth-child(6)]:max-xl:hidden [&_td:nth-child(6)]:max-xl:hidden',
  7: '[&_th:nth-child(7)]:max-xl:hidden [&_td:nth-child(7)]:max-xl:hidden',
  8: '[&_th:nth-child(8)]:max-xl:hidden [&_td:nth-child(8)]:max-xl:hidden',
  9: '[&_th:nth-child(9)]:max-xl:hidden [&_td:nth-child(9)]:max-xl:hidden',
  10: '[&_th:nth-child(10)]:max-xl:hidden [&_td:nth-child(10)]:max-xl:hidden',
}

/**
 * Hide 1-based table columns below lg/xl without converting the register to cards.
 * Class names are static so Tailwind JIT can emit them.
 */
export function hideCols(spec: Record<number, HideFrom>): string {
  return Object.entries(spec)
    .map(([index, from]) => {
      const key = Number(index)
      return from === 'xl' ? HIDE_XL[key] : HIDE_LG[key]
    })
    .filter(Boolean)
    .join(' ')
}

export function columnMetaClass(column: {
  columnDef: { meta?: { className?: string } }
}): string | undefined {
  return column.columnDef.meta?.className
}

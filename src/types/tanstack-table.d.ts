import type { RowData } from '@tanstack/react-table'

declare module '@tanstack/react-table' {
  // Type parameters are required to match TanStack's ColumnMeta signature.
  /* eslint-disable @typescript-eslint/no-unused-vars */
  interface ColumnMeta<TData extends RowData, TValue> {
    className?: string
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */
}

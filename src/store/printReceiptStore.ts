import { create } from 'zustand'
import type { ReceiptData } from '@/features/yards/types/receipt.type'

interface PrintReceiptState {
  data: ReceiptData | null
  openReceipt: (data: ReceiptData) => void
  clearReceipt: () => void
}

export const usePrintReceiptStore = create<PrintReceiptState>((set) => ({
  data: null,
  openReceipt: (data) => {
    set({ data })
    // Wait two frames so the hidden receipt DOM is painted before invoking print.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => window.print())
    })
  },
  clearReceipt: () => set({ data: null }),
}))

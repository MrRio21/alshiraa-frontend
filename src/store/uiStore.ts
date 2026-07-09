import { create } from 'zustand'

interface UIState {
  sidebarOpen: boolean
  toggleSidebar: () => void
  currentModule: string
  setCurrentModule: (module: string) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  currentModule: 'dashboard',
  setCurrentModule: (module) => set({ currentModule: module }),
}))

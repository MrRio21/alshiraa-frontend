import { Outlet } from 'react-router-dom'
import { Search, Bell } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { BreadcrumbNav } from './BreadcrumbNav'
import { PrintableReceipt } from '@/components/shared/PrintableReceipt'

export function AppShell() {
  return (
    <div className="min-h-screen bg-[#f0f4f8]" dir="rtl">
      <Sidebar />

      <div className="mr-64 transition-all duration-300">
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BreadcrumbNav />
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-ghost btn-sm gap-2">
              <Search className="w-4 h-4" />
              <span className="text-slate-400 text-xs">بحث سريع...</span>
              <kbd className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-400">⌘K</kbd>
            </button>
            <button type="button" className="relative btn-ghost p-2">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
            </button>
          </div>
        </header>

        <main className="p-6 animate-fade-in">
          <Outlet />
        </main>
      </div>

      <PrintableReceipt />
    </div>
  )
}

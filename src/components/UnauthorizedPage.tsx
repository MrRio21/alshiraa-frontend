import { Link } from 'react-router-dom'
import { Ship } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f0f4f8] px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-700">
        <Ship className="h-8 w-8 text-white" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900">ليس لديك صلاحية الوصول</h1>
      <p className="max-w-md text-center text-slate-600">
        يرجى التواصل مع مدير نظام GSL ERP للحصول على الصلاحيات المطلوبة.
      </p>
      <Button asChild variant="outline">
        <Link to="/">العودة للرئيسية</Link>
      </Button>
    </div>
  )
}

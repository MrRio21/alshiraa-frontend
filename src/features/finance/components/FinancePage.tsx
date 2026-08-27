import { Link } from 'react-router-dom'
import { FileText, Receipt, Wallet } from 'lucide-react'
import { Can } from '@/components/shared/Can'

export function FinancePage() {
  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Wallet className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">الحسابات</h1>
          <p className="mt-0.5 text-sm text-slate-500">طلبات السداد وفوترة النقل</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Can permission="payment-requests.index">
          <Link to="/finance/payment-requests" className="block h-full">
            <div className="card card-hover flex h-full items-start gap-3 p-5 group">
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-navy-gradient text-white shadow-navy">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-800 group-hover:text-navy-700">طلبات السداد</h2>
                <p className="mt-1 text-sm text-slate-500">
                  فواتير بانتظار السداد لرسوم الشركة
                </p>
              </div>
            </div>
          </Link>
        </Can>
        <Can anyOf={['client-invoices.index', 'client-invoices.store']}>
          <Link to="/finance/transport-invoices" className="block h-full">
            <div className="card card-hover flex h-full items-start gap-3 p-5 group">
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-navy-gradient text-white shadow-navy">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-800 group-hover:text-navy-700">فوترة النقل</h2>
                <p className="mt-1 text-sm text-slate-500">
                  إصدار فاتورة النقل لأوامر جاهزة للفوترة
                </p>
              </div>
            </div>
          </Link>
        </Can>
      </div>
    </div>
  )
}

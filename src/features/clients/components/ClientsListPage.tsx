import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Building2,
  Phone,
  Mail,
  Users,
  UserCheck,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useClients } from '../hooks/useClients'
import { useDeleteClient } from '../hooks/useDeleteClient'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { InvoiceType } from '@/features/master-data/types'
import {
  ClientStatus,
  getClientStatusLabel,
  getClientStatusStyle,
  getInvoiceTypeShortLabel,
} from '../utils/clientEnums'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'

const INVOICE_STYLES: Record<InvoiceType, string> = {
  [InvoiceType.TaxInvoice]: 'bg-blue-100 text-blue-800',
  [InvoiceType.Simplified]: 'bg-green-100 text-green-800',
  [InvoiceType.Proforma]: 'bg-amber-100 text-amber-800',
}

function InvoiceBadge({ type, label }: { type: number; label?: string }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
        INVOICE_STYLES[type as InvoiceType] ?? 'bg-slate-100 text-slate-700'
      }`}
    >
      {label ?? getInvoiceTypeShortLabel(type)}
    </span>
  )
}

function StatusBadge({ status, label }: { status: number; label?: string }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium ${getClientStatusStyle(status)}`}
    >
      {label ?? getClientStatusLabel(status)}
    </span>
  )
}

type StatusFilter = '' | '1' | '0'

export function ClientsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('')
  const { data, isLoading, error } = useClients({
    page,
    per_page: 10,
    search: search || undefined,
    status: statusFilter || undefined,
  })
  const { mutate: deleteClient } = useDeleteClient()

  const clients = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف العميل "${name}"؟`)) {
      deleteClient(id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">قائمة العملاء</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة بيانات العملاء والشركات</p>
        </div>
        <Link to="/clients/create">
          <button type="button" className="btn-primary">
            <Plus className="w-4 h-4" />
            عميل جديد
          </button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
            <Building2 className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{total}</p>
            <p className="text-xs text-slate-500">إجمالي العملاء</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
            <UserCheck className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {clients.filter((c) => c.status === ClientStatus.Active).length}
            </p>
            <p className="text-xs text-slate-500">نشطون (هذه الصفحة)</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
            <Phone className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {clients.filter((c) => c.phone).length}
            </p>
            <p className="text-xs text-slate-500">لديهم هاتف (هذه الصفحة)</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
            <Mail className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {clients.filter((c) => c.email).length}
            </p>
            <p className="text-xs text-slate-500">لديهم بريد (هذه الصفحة)</p>
          </div>
        </div>
      </div>

      <div className="card px-4 py-3 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9 w-full"
            placeholder="البحث بكود العميل أو الاسم أو الهاتف..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input max-w-[180px]"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as StatusFilter)
            setPage(1)
          }}
        >
          <option value="">كل الحالات</option>
          <option value="1">نشط</option>
          <option value="0">غير نشط</option>
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">كود العميل</th>
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell">التواصل</th>
                <th className="table-header-cell">الدولة</th>
                <th className="table-header-cell">المالية</th>
                <th className="table-header-cell w-28">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : clients.length === 0 ? (
                <EmptyState
                  title="لا يوجد عملاء"
                  description="أضف عميلاً جديداً لبدء إدارة العلاقات التجارية"
                  icon={Users}
                  colSpan={7}
                  action={{
                    label: 'إضافة عميل جديد',
                    onClick: () => navigate('/clients/create'),
                  }}
                />
              ) : (
                clients.map((client) => (
                  <tr key={client.id} className="table-row">
                    <td className="table-cell align-top">
                      <div className="font-bold text-navy-700 mono text-sm">
                        {client.client_code}
                      </div>
                      <div className="mt-1.5">
                        <InvoiceBadge
                          type={client.invoice_type}
                          label={client.invoice_type_label}
                        />
                      </div>
                    </td>
                    <td className="table-cell align-top">
                      <div className="font-medium">{client.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{client.name_ar}</div>
                      {client.name_en && (
                        <div className="text-xs text-slate-400 mt-0.5" dir="ltr">
                          {client.name_en}
                        </div>
                      )}
                      {client.group_type && (
                        <div className="text-xs text-slate-400 mt-1">{client.group_type}</div>
                      )}
                    </td>
                    <td className="table-cell align-top">
                      <StatusBadge status={client.status} label={client.status_label} />
                    </td>
                    <td className="table-cell align-top">
                      <div className="space-y-1.5 text-sm">
                        {client.phone ? (
                          <div className="flex items-center gap-2" dir="ltr">
                            <Phone className="h-3 w-3 text-slate-400 flex-shrink-0" />
                            {client.phone}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {client.email && (
                          <div className="flex items-center gap-2" dir="ltr">
                            <Mail className="h-3 w-3 text-slate-400 flex-shrink-0" />
                            {client.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="table-cell align-top text-sm">
                      {client.country ?? <span className="text-slate-400">—</span>}
                    </td>
                    <td className="table-cell align-top text-sm">
                      <div className="space-y-1">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-500">حد الائتمان:</span>
                          <span className="font-medium">
                            {client.credit_limit != null
                              ? `${client.credit_limit.toLocaleString('ar-SA')} ر.س`
                              : '—'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-500">أيام:</span>
                          <span className="font-medium">
                            {client.credit_days ?? '—'}
                          </span>
                        </div>
                        {client.vat_number && (
                          <div className="text-xs text-slate-400" dir="ltr">
                            VAT: {client.vat_number}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="table-cell align-top">
                      <div className="flex items-center gap-1">
                        <Link to={`/clients/${client.id}`}>
                          <button
                            type="button"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                            title="عرض"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </Link>
                        <Link to={`/clients/${client.id}/edit`}>
                          <button
                            type="button"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title="تعديل"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(client.id, client.name || client.name_ar)
                          }
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && clients.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}

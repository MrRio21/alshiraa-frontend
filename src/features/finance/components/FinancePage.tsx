import { Link } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Handshake,
  FileText,
  Landmark,
  Receipt,
  Settings,
  Truck,
  Wallet,
} from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { t } from '@/i18n/t'

const CARDS = [
  {
    to: '/finance/payment-requests',
    title: 'طلبات السداد',
    description: 'فواتير بانتظار السداد لرسوم الشركة',
    icon: Receipt,
    permission: 'payment-requests.index',
  },
  {
    to: '/finance/invoices',
    title: 'سجل الفواتير',
    description: 'عرض وتحصيل فواتير التخليص والنقل والساحات والمجمّعة',
    icon: FileText,
    anyOf: [CLIENT_INVOICE_PERMISSIONS.index, CLIENT_INVOICE_PERMISSIONS.show],
  },
  {
    to: '/finance/broker-commissions',
    title: 'عمولات الوسطاء',
    description: 'سداد عمولة الوسيط من الصندوق أو البنك إلى حساب الوسيط',
    icon: Handshake,
    anyOf: [CLIENT_INVOICE_PERMISSIONS.index, CLIENT_INVOICE_PERMISSIONS.collect],
  },
  {
    to: '/finance/carrier-payables',
    title: 'ذمم الناقلين',
    description: 'عرض ذمم الناقلين الخارجيين وسداد المتبقي من الصندوق أو البنك',
    icon: Truck,
    anyOf: ['carrier-payables.index', 'carrier-payables.show'],
  },
  {
    to: '/finance/invoicing',
    title: 'فوترة الشحنات',
    description: 'لوحة واحدة: تخليص ونقل وساحة ومجمّعة حسب الشحنة',
    icon: FileText,
    anyOf: [CLIENT_INVOICE_PERMISSIONS.index, CLIENT_INVOICE_PERMISSIONS.store],
  },
  {
    to: '/finance/advances',
    title: 'الدفعات المقدمة',
    description: 'تسجيل عهدة العملاء وتطبيقها لاحقاً على الفواتير',
    icon: Wallet,
    anyOf: [FINANCE_PERMISSIONS.advancesIndex, FINANCE_PERMISSIONS.advancesStore],
  },
  {
    to: '/finance/employee-advances',
    title: 'عهدة الموظفين',
    description: 'صرف عهدة من الصندوق أو البنك وتسويتها لاحقاً',
    icon: Wallet,
    anyOf: [
      FINANCE_PERMISSIONS.employeeAdvancesIndex,
      FINANCE_PERMISSIONS.employeeAdvancesStore,
    ],
  },
  {
    to: '/finance/expenses',
    title: 'المصروفات العامة',
    description: 'مصروفات إدارية مدفوعة من حساب صندوق أو بنك ترحيلي',
    icon: Receipt,
    anyOf: [FINANCE_PERMISSIONS.expensesIndex, FINANCE_PERMISSIONS.expensesStore],
  },
  {
    to: '/finance/transport-expenses',
    title: 'مصروفات النقل',
    description: 'مصروف مركبة ومصروف رحلة على حساب مصروفات النقل، مع فاتورة مشتريات عند الترحيل',
    icon: Truck,
    anyOf: ['transport-expenses.index', 'transport-expenses.show'],
  },
  {
    to: '/finance/extra-services',
    title: 'خدمات إضافية',
    description:
      'خدمات تُضاف على الشحنة وتُفوتر مع الفاتورة المجمّعة، مع مصروف الشركة من الصندوق أو البنك',
    icon: Briefcase,
    anyOf: [
      FINANCE_PERMISSIONS.extraServicesIndex,
      FINANCE_PERMISSIONS.extraServicesStore,
    ],
  },
  {
    to: '/finance/accounts',
    title: 'دليل الحسابات',
    description: 'شجرة الحسابات المعرّفة في النظام',
    icon: Landmark,
    permission: FINANCE_PERMISSIONS.accountsChartIndex,
  },
  {
    to: '/finance/opening-balances',
    title: 'الأرصدة الافتتاحية',
    description: 'رصيد افتتاحي لحسابات الصندوق والبنك',
    icon: Landmark,
    anyOf: [
      FINANCE_PERMISSIONS.openingBalancesIndex,
      FINANCE_PERMISSIONS.openingBalancesStore,
    ],
  },
  {
    to: '/finance/ledgers',
    title: 'كشف العميل',
    description: 'حركة الذمم والدفعات المقدمة للعميل',
    icon: BookOpen,
    permission: FINANCE_PERMISSIONS.ledgersIndex,
  },
  {
    to: '/finance/reports',
    title: 'التقارير المالية',
    description: 'ميزان المراجعة وقائمة الدخل والميزانية والكشوف',
    icon: BarChart3,
    anyOf: [
      FINANCE_PERMISSIONS.reportTrialBalance,
      FINANCE_PERMISSIONS.reportProfitLoss,
      FINANCE_PERMISSIONS.reportBalanceSheet,
      FINANCE_PERMISSIONS.reportAccountStatement,
      FINANCE_PERMISSIONS.reportClientStatement,
      FINANCE_PERMISSIONS.reportClients,
      FINANCE_PERMISSIONS.reportUninvoicedFees,
      FINANCE_PERMISSIONS.reportPaidReturnedFees,
      FINANCE_PERMISSIONS.reportVehicles,
      FINANCE_PERMISSIONS.reportExpenses,
    ],
  },
  {
    to: '/finance/settings',
    title: 'إعدادات الحسابات',
    description: 'بيانات الشركة والضريبة وإقفال السنة المالية',
    icon: Settings,
    anyOf: [
      FINANCE_PERMISSIONS.settingsIndex,
      FINANCE_PERMISSIONS.fiscalPreview,
      FINANCE_PERMISSIONS.fiscalClose,
    ],
  },
] as const

export function FinancePage() {
  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Wallet className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('الحسابات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('الفوترة والتحصيل والدفعات والتقارير المالية')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card) => (
          <Can
            key={card.to}
            permission={'permission' in card ? card.permission : undefined}
            anyOf={'anyOf' in card ? [...card.anyOf] : undefined}
          >
            <Link to={card.to} className="block h-full">
              <div className="card card-hover group flex h-full items-start gap-3 p-5">
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-navy-gradient text-white shadow-navy">
                  <card.icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-800 group-hover:text-navy-700">{t(card.title)}</h2>
                  <p className="mt-1 text-sm text-slate-500">{t(card.description)}</p>
                </div>
              </div>
            </Link>
          </Can>
        ))}
      </div>
    </div>
  )
}

import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, Home } from 'lucide-react';
import { getModuleIdFromPath, getModuleNav } from '@/config/moduleNavigation';
import { stripLocale } from '@/i18n/locale';
import { t } from '@/i18n/t';
const ROUTE_LABELS: Record<string, string> = {
    '': 'لوحة التحكم',
    shipments: 'الشحنات',
    my: 'معاملاتي',
    representative: 'أذونات التسليم',
    'follow-up': 'متابعة العملاء',
    details: 'تفاصيل الشحنة',
    clients: 'العملاء',
    'client-branches': 'العميل الفرعي',
    contracts: 'العقود',
    create: 'إضافة جديد',
    edit: 'تعديل',
    agents: 'الوكلاء',
    brokers: 'الوسطاء',
    drivers: 'السائقين',
    hr: 'الموارد البشرية',
    employees: 'الموظفين',
    'job-titles': 'الصفات الوظيفية',
    finance: 'الحسابات',
    'payment-requests': 'طلبات السداد',
    'transport-invoices': 'فوترة النقل',
    invoicing: 'فوترة الشحنات',
    invoices: 'سجل الفواتير',
    'broker-commissions': 'عمولات الوسطاء',
    'carrier-payables': 'ذمم الناقلين',
    advances: 'الدفعات المقدمة',
    'employee-advances': 'عهدة الموظفين',
    expenses: 'المصروفات العامة',
    'transport-expenses': 'مصروفات النقل',
    'extra-services': 'خدمات إضافية',
    'extra-service-types': 'أنواع الخدمات الإضافية',
    accounts: 'دليل الحسابات',
    ledgers: 'كشف العميل',
    suppliers: 'الموردون',
    ports: 'الموانئ',
    terminals: 'المحطات',
    'attachment-names': 'أسماء المرفقات',
    'freight-forwarders': 'وكلاء الشحن',
    'shipping-lines': 'شركات الشحن',
    'shipment-statuses': 'حالات الشحنات',
    departments: 'الأقسام',
    admin: 'الإدارة',
    users: 'المستخدمون',
    roles: 'الأدوار والصلاحيات',
    settings: 'الإعدادات',
    company: 'بيانات الشركة',
    clearance: 'التخليص',
    reports: 'التقارير',
    transport: 'النقل',
    'work-queue': 'قائمة العمل',
    orders: 'سجل أوامر النقل',
    trips: 'سجل الرحلات',
    'trip-steps': 'خطوات الرحلة',
    carriers: 'موردين النقل',
    vehicles: 'المركبات',
    notifications: 'الإشعارات',
    tasks: 'المهام العامة',
    workspace: 'تشغيل الشحنة',
    dispatch: 'تجهيز النقل',
    yards: 'الساحات',
    dashboard: 'نظرة عامة',
    inbound: 'دخول دفعة',
    outbound: 'تسجيل خروج',
    'yard-entries': 'سجلات الدخول والخروج',
    'yard-service-rates': 'أسعار وخدمات الساحات',
    management: 'مركز التحكم',
    exceptions: 'التنبيهات التشغيلية',
    workloads: 'أحمال العمل',
    audit: 'سجل النشاط',
    'access-control': 'التحكم في الوصول',
};
function resolveCurrentLabel(segments: string[]): string {
    if (segments.length === 0)
        return t(ROUTE_LABELS['']);
    const last = segments[segments.length - 1];
    if (segments[0] === 'driver' && segments[1] === 'trips') {
        return t(segments.length >= 3 ? 'تفاصيل الرحلة' : 'رحلاتي');
    }
    if (segments[0] === 'shipments' && segments.length === 2 && /^\d+$/.test(last)) {
        return t(ROUTE_LABELS.details);
    }
    if (segments[0] === 'shipments' && last === 'create') {
        return t('إضافة شحنة جديدة');
    }
    if (segments[0] === 'shipments' && segments.length === 3 && segments[2] === 'edit') {
        return t('تعديل الشحنة');
    }
    if (segments[0] === 'attachment-names' && last === 'create') {
        return t('إضافة نوع مرفق');
    }
    if (segments[0] === 'attachment-names' && last === 'edit') {
        return t('تعديل نوع المرفق');
    }
    if (segments[0] === 'clients' && last === 'create') {
        return t('عميل جديد');
    }
    if (segments[0] === 'clients' && last === 'edit') {
        return t('تعديل العميل');
    }
    if (segments[0] === 'client-branches' && last === 'create') {
        return t('إضافة عميل فرعي جديد');
    }
    if (segments[0] === 'client-branches' && last === 'edit') {
        return t('تعديل فرع');
    }
    if (segments[0] === 'client-branches' && segments.length === 2 && /^\d+$/.test(last)) {
        return t('تفاصيل الفرع');
    }
    if (segments[0] === 'departments' && last === 'create') {
        return t('إضافة قسم جديد');
    }
    if (segments[0] === 'departments' && last === 'edit') {
        return t('تعديل القسم');
    }
    if (segments[0] === 'shipments' && segments[1] === 'representative') {
        return t(segments.length >= 3 ? 'تفاصيل الإذن' : ROUTE_LABELS.representative);
    }
    if (segments[0] === 'shipments' && segments[1] === 'my' && segments[2] === 'follow-up') {
        return t('متابعة العملاء');
    }
    if (segments[0] === 'finance' && segments[1] === 'invoices') {
        return t(segments.length >= 3 ? 'تفاصيل الفاتورة' : ROUTE_LABELS.invoices);
    }
    if (segments[0] === 'finance' && segments[1] === 'carrier-payables') {
        return t(segments.length >= 3 ? 'تفاصيل ذمة الناقل' : ROUTE_LABELS['carrier-payables']);
    }
    if (segments[0] === 'finance' && segments[1] === 'expenses' && segments[2] === 'create') {
        return t('تسجيل مصروف عام');
    }
    if (segments[0] === 'finance' && segments[1] === 'invoicing') {
        if (segments[3] === 'review') {
            return t('مراجعة الرسوم والإصدار');
        }
        return t(ROUTE_LABELS.invoicing);
    }
    if (segments[0] === 'finance' && segments[1] === 'clearance-invoices') {
        return t(segments.length >= 4 && segments[2] === 'issue' ? 'إصدار فاتورة تخليص' : ROUTE_LABELS.invoicing);
    }
    if (segments[0] === 'finance' && segments[1] === 'transport-invoices') {
        return t(segments.length >= 3 ? 'سياق فاتورة النقل' : ROUTE_LABELS.invoicing);
    }
    if (segments[0] === 'transport' && last === 'workspace') {
        return t('تشغيل الشحنة');
    }
    if (segments[0] === 'transport' && last === 'dispatch') {
        return t('تجهيز النقل');
    }
    if (segments[0] === 'transport' && segments[1] === 'work-queue' && last === 'create-order') {
        return t('إنشاء أمر نقل');
    }
    if (segments[0] === 'yards' && segments.length === 2 && /^\d+$/.test(last)) {
        return t('تفاصيل الساحة');
    }
    if (segments[0] === 'yards' && last === 'new') {
        return t('إضافة ساحة');
    }
    if (segments[0] === 'yard-entries' && last === 'new') {
        return t('تسجيل دخول');
    }
    if (segments[0] === 'yard-entries' && segments.length === 2 && /^\d+$/.test(last)) {
        return t('تفاصيل الدخول');
    }
    if (segments[0] === 'management' && segments[1] === 'access-control' && segments[2] === 'users') {
        return t('وصول المستخدم');
    }
    return t(ROUTE_LABELS[last] ?? last);
}
export function BreadcrumbNav() {
    const location = useLocation();
    const segments = stripLocale(location.pathname).split('/').filter(Boolean);
    const currentLabel = resolveCurrentLabel(segments);
    const moduleNav = getModuleNav(getModuleIdFromPath(location.pathname));
    const showAdminGroup = moduleNav?.id === 'admin' && (segments[0] !== 'admin' || segments.length > 1);
    return (<nav className="flex min-w-0 items-center gap-1 text-sm sm:gap-2">
      <Link to="/" className="shrink-0 text-slate-400 hover:text-navy-700 transition-colors">
        <Home className="w-4 h-4"/>
      </Link>
      {showAdminGroup && (<>
          <ChevronLeft className="h-3 w-3 shrink-0 text-slate-300 ltr:rotate-180"/>
          <Link to="/admin" className="shrink-0 text-slate-500 hover:text-navy-700 transition-colors">
            {t('الإدارة')}
          </Link>
        </>)}
      {segments.length > 0 && (<>
          <ChevronLeft className="h-3 w-3 shrink-0 text-slate-300 ltr:rotate-180"/>
          <span className="truncate font-medium text-slate-700">{currentLabel}</span>
        </>)}
      {segments.length === 0 && (<span className="truncate font-medium text-slate-700">{currentLabel}</span>)}
    </nav>);
}

import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, Home } from 'lucide-react';
import { getModuleIdFromPath, getModuleNav } from '@/config/moduleNavigation';
import { stripLocale } from '@/i18n/locale';
import { t } from '@/i18n/t';
const ROUTE_LABELS: Record<string, string> = {
    '': t('لوحة التحكم'),
    shipments: t('الشحنات'),
    my: t('معاملاتي'),
    representative: t('أذونات التسليم'),
    'follow-up': t('متابعة العملاء'),
    'daily-updates': t('التحديث اليومي'),
    details: t('تفاصيل الشحنة'),
    clients: t('العملاء'),
    'client-branches': t('العميل الفرعي'),
    contracts: t('العقود'),
    create: t('إضافة جديد'),
    edit: t('تعديل'),
    agents: t('الوكلاء'),
    drivers: t('السائقين'),
    finance: t('الحسابات'),
    'payment-requests': t('طلبات السداد'),
    'transport-invoices': t('فوترة النقل'),
    invoicing: t('فوترة الشحنات'),
    invoices: t('سجل الفواتير'),
    advances: t('الدفعات المقدمة'),
    'employee-advances': t('عهدة الموظفين'),
    expenses: t('المصروفات العامة'),
    accounts: t('دليل الحسابات'),
    ledgers: t('كشف العميل'),
    suppliers: t('الموردون'),
    ports: t('الموانئ'),
    terminals: t('المحطات'),
    'attachment-names': t('أسماء المرفقات'),
    'freight-forwarders': t('وكلاء الشحن'),
    'shipping-lines': t('شركات الشحن'),
    'shipment-statuses': t('حالات الشحنات'),
    departments: t('الأقسام'),
    admin: t('الإدارة'),
    users: t('المستخدمون'),
    roles: t('الأدوار والصلاحيات'),
    settings: t('الإعدادات'),
    company: t('بيانات الشركة'),
    clearance: t('التخليص'),
    reports: t('التقارير'),
    transport: t('النقل'),
    'work-queue': t('قائمة العمل'),
    orders: t('سجل أوامر النقل'),
    trips: t('سجل الرحلات'),
    carriers: t('شركات النقل'),
    vehicles: t('المركبات'),
    notifications: t('الإشعارات'),
    tasks: t('المهام العامة'),
    workspace: t('تشغيل الشحنة'),
    dispatch: t('تجهيز النقل'),
    yards: t('الساحات'),
    dashboard: t('نظرة عامة'),
    inbound: t('دخول دفعة'),
    outbound: t('تسجيل خروج'),
    'yard-entries': t('سجلات الدخول والخروج'),
    'yard-service-rates': t('أسعار وخدمات الساحات'),
    management: t('مركز التحكم'),
    exceptions: t('التنبيهات التشغيلية'),
    workloads: t('أحمال العمل'),
    audit: t('سجل النشاط'),
    'access-control': t('التحكم في الوصول'),
};
function resolveCurrentLabel(segments: string[]): string {
    if (segments.length === 0)
        return t(ROUTE_LABELS['']);
    const last = segments[segments.length - 1];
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
        return t(segments.length >= 3 ? t('تفاصيل الإذن') : ROUTE_LABELS.representative);
    }
    if (segments[0] === 'shipments' && segments[1] === 'my' && segments[2] === 'follow-up') {
        return t('متابعة العملاء');
    }
    if (segments[0] === 'finance' && segments[1] === 'invoices') {
        return t(segments.length >= 3 ? t('تفاصيل الفاتورة') : ROUTE_LABELS.invoices);
    }
    if (segments[0] === 'finance' && segments[1] === 'expenses' && segments[2] === 'create') {
        return t('تسجيل مصروف عام');
    }
    if (segments[0] === 'finance' && segments[1] === 'invoicing') {
        return t(ROUTE_LABELS.invoicing);
    }
    if (segments[0] === 'finance' && segments[1] === 'clearance-invoices') {
        return t(segments.length >= 4 && segments[2] === 'issue' ? t('إصدار فاتورة تخليص') : ROUTE_LABELS.invoicing);
    }
    if (segments[0] === 'finance' && segments[1] === 'transport-invoices') {
        return t(segments.length >= 3 ? t('سياق فاتورة النقل') : ROUTE_LABELS.invoicing);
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

import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, Home } from 'lucide-react';
import { getModuleIdFromPath, getModuleNav } from '@/config/moduleNavigation';
import { stripLocale } from '@/i18n/locale';
import { t } from '@/i18n/t';
const ROUTE_LABELS: Record<string, string> = {
    '': 'لوحة التحكم',
    shipments: 'الشحنات',
    my: 'معاملاتي',
    'follow-up': 'متابعة العملاء',
    details: 'تفاصيل الشحنة',
    clients: 'العملاء',
    'yard-clients': 'العملاء',
    'yard-suppliers': 'موردو الساحات',
    'financial-reports': 'التقارير المالية',
    'client-branches': 'المستوردون',
    contracts: 'العقود',
    'carrier-contracts': 'عقود الناقلين',
    create: 'إضافة جديد',
    edit: 'تعديل',
    agents: 'الوكلاء',
    brokers: 'الوسطاء',
    drivers: 'السائقين',
    hr: 'الموارد البشرية',
    employees: 'الموظفين',
    'job-titles': 'الصفات الوظيفية',
    'services': 'الخدمات',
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
    'yard-entries': 'سجلات الدخول',
    'yard-exits': 'سجلات الخروج',
    'yard-container-reports': 'تقارير الحاويات',
    'yard-walk-ins': 'العملاء غير المسجلين',
    'yard-services': 'خدمات الساحات',
    'yard-invoices': 'فواتير الساحات',
    'yard-receipts': 'سندات قبض الساحات',
    'yard-vouchers': 'مصروفات وسندات صرف الساحات',
    'yard-payroll': 'رواتب موظفي الساحات',
    'yard-purchases': 'فواتير موردي الساحات',
    'yard-transfers': 'تحويلات الساحات',
    'yard-chart': 'دليل حسابات الساحات',
    'yard-reports': 'تقارير الساحات',
    'yard-container-types': 'أنواع الحاويات',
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
    if (['clients', 'yard-clients'].includes(segments[0]) && last === 'create') {
        return t('عميل جديد');
    }
    if (['clients', 'yard-clients'].includes(segments[0]) && last === 'edit') {
        return t('تعديل العميل');
    }
    if (['suppliers', 'yard-suppliers'].includes(segments[0]) && last === 'create') {
        return t('إضافة مورد');
    }
    if (['suppliers', 'yard-suppliers'].includes(segments[0]) && last === 'edit') {
        return t('تعديل المورد');
    }
    if (['suppliers', 'yard-suppliers'].includes(segments[0]) && segments.length === 2 && /^\d+$/.test(last)) {
        return t('تفاصيل المورد');
    }
    if (['clients', 'yard-clients'].includes(segments[0]) && segments.length === 2 && /^\d+$/.test(last)) {
        return t('تفاصيل العميل');
    }
    if (segments[0] === 'client-branches' && last === 'create') {
        return t('إضافة مستورد جديد');
    }
    if (segments[0] === 'client-branches' && last === 'edit') {
        return t('تعديل المستورد');
    }
    if (segments[0] === 'client-branches' && segments.length === 2 && /^\d+$/.test(last)) {
        return t('تفاصيل المستورد');
    }
    if (segments[0] === 'departments' && last === 'create') {
        return t('إضافة قسم جديد');
    }
    if (segments[0] === 'departments' && last === 'edit') {
        return t('تعديل القسم');
    }
    if (segments[0] === 'shipments' && segments[1] === 'my' && segments[2] === 'follow-up') {
        return t('متابعة العملاء');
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
    if (segments[0] === 'yards' && segments[1] === 'outbound') {
        return t('تسجيل خروج');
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
    if (segments[1] === 'yard-invoices' && last === 'new') {
        return t('فاتورة ساحة جديدة');
    }
    // a new or opened accounting document: its section's name, not «new» or a number
    if (segments[0] === 'accounting' && segments.length > 2 && (last === 'new' || /^\d+$/.test(last)) && ROUTE_LABELS[segments[1]]) {
        return t(ROUTE_LABELS[segments[1]]);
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

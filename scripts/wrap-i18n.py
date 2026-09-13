#!/usr/bin/env python3
"""Wrap Arabic UI strings with t() and build locale catalogs."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path("src")
SKIP_PARTS = {"locales", "i18n"}
AR = re.compile(r"[\u0600-\u06FF]")
QUOTED = re.compile(r"(['\"])((?:\\.|[^\\])*?)\1")

GLOSSARY = {
    "حفظ": "Save",
    "إلغاء": "Cancel",
    "حذف": "Delete",
    "تعديل": "Edit",
    "إضافة": "Add",
    "بحث": "Search",
    "رجوع": "Back",
    "تأكيد": "Confirm",
    "نعم": "Yes",
    "لا": "No",
    "إغلاق": "Close",
    "تحميل": "Loading",
    "جارٍ التحميل...": "Loading...",
    "لا توجد نتائج": "No results",
    "تفاصيل": "Details",
    "الحالة": "Status",
    "إجراءات": "Actions",
    "مطلوب": "Required",
    "نشط": "Active",
    "غير نشط": "Inactive",
    "العملاء": "Clients",
    "العميل": "Client",
    "الشحنات": "Shipments",
    "الشحنة": "Shipment",
    "العقود": "Contracts",
    "العقد": "Contract",
    "النقل": "Transport",
    "الحسابات": "Accounts",
    "الفاتورة": "Invoice",
    "الفواتير": "Invoices",
    "المستخدمون": "Users",
    "المستخدم": "User",
    "الصلاحيات": "Permissions",
    "الأدوار": "Roles",
    "الساحات": "Yards",
    "الساحة": "Yard",
    "السائقون": "Drivers",
    "السائق": "Driver",
    "المركبات": "Vehicles",
    "المركبة": "Vehicle",
    "الموانئ": "Ports",
    "الميناء": "Port",
    "المحطات": "Terminals",
    "المحطة": "Terminal",
    "الموردون": "Suppliers",
    "المورد": "Supplier",
    "الوكلاء": "Agents",
    "الوكيل": "Agent",
    "الدول": "Countries",
    "الدولة": "Country",
    "المدن": "Cities",
    "المدينة": "City",
    "القسم": "Department",
    "الأقسام": "Departments",
    "الاسم": "Name",
    "الاسم بالعربية": "Arabic name",
    "الاسم بالإنجليزية": "English name",
    "البريد الإلكتروني": "Email",
    "كلمة المرور": "Password",
    "الهاتف": "Phone",
    "العنوان": "Address",
    "التاريخ": "Date",
    "المبلغ": "Amount",
    "الكمية": "Quantity",
    "الوصف": "Description",
    "ملاحظات": "Notes",
    "ملاحظة": "Note",
    "كود": "Code",
    "الرمز": "Code",
    "رقم": "Number",
    "جديد": "New",
    "عرض": "View",
    "طباعة": "Print",
    "تصدير": "Export",
    "تصفية": "Filter",
    "الكل": "All",
    "من": "From",
    "إلى": "To",
    "أو": "or",
    "و": "and",
    "ر.س": "SAR",
    "نجح": "Succeeded",
    "فشل": "Failed",
    "خطأ": "Error",
    "تم الحفظ": "Saved",
    "تم الحذف": "Deleted",
    "تم التحديث": "Updated",
    "تم الإنشاء": "Created",
    "قيد التطوير": "Under development",
    "إضافة جديد": "Add new",
    "إضافة عميل جديد": "Add new client",
    "تعديل العميل": "Edit client",
    "بحث بالكود...": "Search by code...",
    "البحث بالكود...": "Search by code...",
    "تم تسجيل الخروج بنجاح": "Signed out successfully",
    "فشل تسجيل الدخول": "Sign-in failed",
    "مرحباً {{name}}، تم تسجيل الدخول بنجاح": "Welcome {{name}}, you are signed in",
    "البريد الإلكتروني غير صالح": "Invalid email address",
    "كلمة المرور يجب أن تكون 6 أحرف على الأقل": "Password must be at least 6 characters",
    "لوحة التحكم": "Dashboard",
    "الإدارة": "Administration",
    "الإشعارات": "Notifications",
    "المهام": "Tasks",
    "إعدادات": "Settings",
    "الإعدادات": "Settings",
}


def should_skip(path: Path) -> bool:
    parts = set(path.parts)
    if parts & SKIP_PARTS:
        return True
    if path.name.endswith(".d.ts"):
        return True
    return False


def unescape(val: str) -> str:
    return bytes(val, "utf-8").decode("unicode_escape") if "\\" in val else val


def collect_quoted(text: str) -> list[str]:
    found: list[str] = []
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("import ") or stripped.startswith("export ") and " from " in stripped:
            continue
        if stripped.startswith("//"):
            continue
        for m in QUOTED.finditer(line):
            raw = m.group(2)
            if "${" in raw:
                continue
            if not AR.search(raw):
                continue
            if len(raw.strip()) < 2:
                continue
            # skip regex-looking fragments
            if raw.startswith("\\") or raw.startswith("^"):
                continue
            found.append(raw.replace("\\'", "'").replace('\\"', '"'))
    return found


def wrap_line(line: str) -> str:
    if "import " in line and " from " in line:
        return line
    if line.strip().startswith("//"):
        return line

    def repl(m: re.Match[str]) -> str:
        quote, val = m.group(1), m.group(2)
        if "${" in val or not AR.search(val) or len(val.strip()) < 2:
            return m.group(0)
        start = m.start()
        before = line[:start].rstrip()
        if before.endswith("t(") or before.endswith("t ("):
            return m.group(0)
        # already inside t('...')
        if re.search(r"\bt\(\s*$", before):
            return m.group(0)
        return f"t({quote}{val}{quote})"

    return QUOTED.sub(repl, line)


def wrap_jsx_text(text: str) -> str:
    def repl(m: re.Match[str]) -> str:
        inner = m.group(1)
        stripped = inner.strip()
        if not AR.search(stripped):
            return m.group(0)
        if stripped.startswith("{") or "t(" in stripped:
            return m.group(0)
        # preserve surrounding whitespace inside tag by using trimmed key
        return f">{{t('{stripped.replace(chr(39), chr(92)+chr(39))}')}}<"

    return re.sub(r">([^<>{]*[\u0600-\u06FF][^<>{]*)<", repl, text)


def ensure_import(text: str) -> str:
    if "from '@/i18n/t'" in text or 'from "@/i18n/t"' in text:
        return text
    if "from '@/i18n/t.js'" in text:
        return text
    # avoid colliding with useTranslation t by importing anyway; files that
    # already bind t locally will fail typecheck — skip those.
    if re.search(r"const \{[^}]*\bt\b[^}]*\} = useTranslation", text):
        return text
    if re.search(r"\bt\(", text) is None:
        return text
    insert = "import { t } from '@/i18n/t'\n"
    lines = text.splitlines(keepends=True)
    last_import = 0
    for i, line in enumerate(lines):
        if line.startswith("import "):
            last_import = i + 1
    lines.insert(last_import, insert)
    return "".join(lines)


def translate_phrase(ar: str) -> str:
    if ar in GLOSSARY:
        return GLOSSARY[ar]
    # common prefixes
    rules = [
        ("إضافة ", "Add "),
        ("تعديل ", "Edit "),
        ("حذف ", "Delete "),
        ("تفاصيل ", "Details: "),
        ("فشل ", "Failed to "),
        ("تم ", ""),
        ("البحث ", "Search "),
        ("عرض ", "View "),
        ("إنشاء ", "Create "),
        ("حفظ ", "Save "),
        ("تسجيل ", "Record "),
        ("إدارة ", "Manage "),
        ("لا توجد ", "No "),
        ("جارٍ ", ""),
    ]
    suffixes = [
        (" بنجاح", " successfully"),
        (" مطلوب", " is required"),
        ("...", "..."),
        ("…", "..."),
    ]
    # word map for leftover tokens
    words = {
        "جديد": "new",
        "جديدة": "new",
        "العميل": "client",
        "عميل": "client",
        "الشحنة": "shipment",
        "شحنة": "shipment",
        "الشحنات": "shipments",
        "العقد": "contract",
        "عقد": "contract",
        "فاتورة": "invoice",
        "الفاتورة": "invoice",
        "المستخدم": "user",
        "صلاحية": "permission",
        "دور": "role",
        "ساحة": "yard",
        "سائق": "driver",
        "مركبة": "vehicle",
        "ميناء": "port",
        "محطة": "terminal",
        "مورد": "supplier",
        "وكيل": "agent",
        "نقل": "transport",
        "رحلة": "trip",
        "أمر": "order",
        "حاوية": "container",
        "الحاوية": "container",
        "التخليص": "clearance",
        "تخليص": "clearance",
        "الجمركي": "customs",
        "جمركي": "customs",
        "التحديث": "update",
        "اليومي": "daily",
        "التقارير": "reports",
        "تقرير": "report",
        "الإعدادات": "settings",
        "بيانات": "data",
        "الشركة": "company",
        "الاسم": "name",
        "بالعربية": "in Arabic",
        "بالإنجليزية": "in English",
        "مطلوب": "required",
        "اختياري": "optional",
        "نشط": "active",
        "غير": "not",
        "من": "from",
        "إلى": "to",
        "تاريخ": "date",
        "مبلغ": "amount",
        "رسوم": "charges",
        "رسم": "charge",
        "دفع": "payment",
        "سداد": "payment",
        "طلب": "request",
        "طلبات": "requests",
        "قائمة": "list",
        "العمل": "work",
        "نظرة": "overview",
        "عامة": "general",
        "الفرعي": "branch",
        "فرع": "branch",
        "دخول": "inbound",
        "خروج": "outbound",
        "سجل": "log",
        "النشاط": "activity",
        "تحميل": "loading",
        "الرجاء": "please",
        "اختيار": "select",
        "اختر": "select",
        "حدد": "select",
        "هذا": "this",
        "هذه": "this",
        "الحقل": "field",
        "الحقول": "fields",
        "خطأ": "error",
        "حدث": "an",
        "غير": "not",
        "متوقع": "expected",
        "الصفحة": "page",
        "صفحة": "page",
        "قيد": "under",
        "التطوير": "development",
        "التالي": "next",
        "السابق": "previous",
        "إرسال": "submit",
        "اعتماد": "approve",
        "رفض": "reject",
        "إلغاء": "cancel",
        "تأكيد": "confirm",
        "هل": "are",
        "أنت": "you",
        "متأكد": "sure",
        "من": "of",
        "لا": "no",
        "نعم": "yes",
        "يوجد": "exists",
        "توجد": "exist",
        "نتائج": "results",
        "بيانات": "data",
        "المستندات": "documents",
        "مستند": "document",
        "المرفقات": "attachments",
        "مرفق": "attachment",
        "حالة": "status",
        "الحالات": "statuses",
        "تحديث": "update",
        "تحديثات": "updates",
        "موظف": "employee",
        "الموظف": "employee",
        "المسؤول": "assignee",
        "تعيين": "assign",
        "مرحلة": "stage",
        "المرحلة": "stage",
        "جاهز": "ready",
        "الجاهزية": "readiness",
        "فاتورة": "invoice",
        "فوترة": "invoicing",
        "تحصيل": "collection",
        "مصروف": "expense",
        "المصروفات": "expenses",
        "عهدة": "advance",
        "دفعة": "payment",
        "مقدم": "advance",
        "صندوق": "cash",
        "بنك": "bank",
        "حساب": "account",
        "كشف": "statement",
        "رصيد": "balance",
        "إجمالي": "total",
        "عدد": "count",
        "الكل": "all",
        "اليوم": "today",
        "أمس": "yesterday",
        "أيام": "days",
        "ساعة": "hour",
        "ساعات": "hours",
        "دقيقة": "minute",
        "مفتوح": "open",
        "مغلق": "closed",
        "مكتمل": "completed",
        "معلق": "pending",
        "معتمد": "approved",
        "ملغي": "cancelled",
        "مسودة": "draft",
        "صادر": "issued",
        "وارد": "inbound",
        "بحري": "sea",
        "جوي": "air",
        "بري": "land",
        "وزن": "weight",
        "حجم": "volume",
        "قيمة": "value",
        "العملة": "currency",
        "الرقم": "number",
        "الكود": "code",
        "النوع": "type",
        "أنواع": "types",
        "خط": "line",
        "الشحن": "shipping",
        "وكالة": "agency",
        "شركة": "company",
        "شركات": "companies",
        "تشغيل": "operations",
        "إدخال": "data entry",
        "متابعة": "follow-up",
        "إذن": "permit",
        "التسليم": "delivery",
        "وصول": "access",
        "الوصول": "access",
        "تنبيه": "alert",
        "تنبيهات": "alerts",
        "استثناء": "exception",
        "أحمال": "workloads",
        "العمل": "work",
        "مركز": "center",
        "التحكم": "control",
        "الرئيسية": "home",
        "خروج": "sign out",
        "الملف": "profile",
        "الشخصي": "personal",
        "صورة": "image",
        "الحالي": "current",
        "الجديدة": "new",
        "تأكيد": "confirm",
        "كلمة": "password",
        "المرور": "password",
        "الحالية": "current",
        "تذكرني": "remember me",
        "نسيت": "forgot",
    }
    out = ar
    for a, b in rules:
        if out.startswith(a):
            out = b + out[len(a) :]
            break
    for a, b in suffixes:
        if out.endswith(a):
            out = out[: -len(a)] + b
    # if still mostly Arabic, map token by token
    if AR.search(out):
        tokens = re.findall(r"\S+", ar)
        mapped = [words.get(tok, words.get(tok.strip("؟،.") , tok)) for tok in tokens]
        # If we mapped at least half, join in English order (keep original order)
        mapped_en = sum(1 for tok, m in zip(tokens, mapped) if tok != m and not AR.search(str(m)))
        if mapped_en >= max(1, len(tokens) // 3):
            sentence = " ".join(str(m) for m in mapped)
            sentence = sentence.replace(" ؟", "?").replace(" ،", ",")
            return sentence[0].upper() + sentence[1:] if sentence else ar
        return ar
    if out and out[0].islower():
        out = out[0].upper() + out[1:]
    return out


def convert_logical_css(text: str) -> str:
    # className / @apply utilities only — skip dir="ltr" islands by not touching those attrs
    replacements = [
        (r"\bright-1/4\b", "end-1/4"),
        (r"\bleft-1/4\b", "start-1/4"),
        (r"\bright-(\d+)\b", r"end-\1"),
        (r"\bleft-(\d+)\b", r"start-\1"),
        (r"\bpr-(\d+)\b", r"pe-\1"),
        (r"\bpl-(\d+)\b", r"ps-\1"),
        (r"\bmr-(\d+)\b", r"me-\1"),
        (r"\bml-(\d+)\b", r"ms-\1"),
        (r"\bpadding-right\b", "padding-inline-end"),
        (r"\bpadding-left\b", "padding-inline-start"),
        (r"\btext-right\b", "text-start"),
        (r"\btext-left\b", "text-end"),
        (r"\bright-0\b", "end-0"),
        (r"\bleft-0\b", "start-0"),
        (r"\bright-3\b", "end-3"),
        (r"\bleft-3\b", "start-3"),
    ]
    for pat, repl in replacements:
        text = re.sub(pat, repl, text)
    return text


def add_date_locale_import(text: str) -> str:
    if "getDateLocale" in text and "from '@/i18n/locale'" not in text and 'from "@/i18n/locale"' not in text:
        insert = "import { getDateLocale } from '@/i18n/locale'\n"
        lines = text.splitlines(keepends=True)
        last_import = 0
        for i, line in enumerate(lines):
            if line.startswith("import "):
                last_import = i + 1
        lines.insert(last_import, insert)
        return "".join(lines)
    if "'ar-SA'" in text or '"ar-SA"' in text:
        if "from '@/i18n/locale'" not in text:
            insert = "import { getDateLocale } from '@/i18n/locale'\n"
            lines = text.splitlines(keepends=True)
            last_import = 0
            for i, line in enumerate(lines):
                if line.startswith("import "):
                    last_import = i + 1
            lines.insert(last_import, insert)
            text = "".join(lines)
        text = text.replace("'ar-SA'", "getDateLocale()")
        text = text.replace('"ar-SA"', "getDateLocale()")
    return text


def main() -> None:
    keys: set[str] = set()
    for path in ROOT.rglob("*"):
        if path.suffix not in {".ts", ".tsx"}:
            continue
        if should_skip(path):
            continue
        original = path.read_text()
        text = original

        # collect keys from original first
        keys.update(collect_quoted(text))
        for m in re.finditer(r">([^<>{]*[\u0600-\u06FF][^<>{]*)<", text):
            s = m.group(1).strip()
            if s:
                keys.add(s)

        if path.name.endswith(".test.tsx") or path.name.endswith(".test.ts"):
            # still convert dates and css in tests? skip wrapping tests
            new = convert_logical_css(text)
            if new != original:
                path.write_text(new)
            continue

        if re.search(r"const \{[^}]*\bt\b[^}]*\} = useTranslation", text):
            new = convert_logical_css(add_date_locale_import(text))
            if new != original:
                path.write_text(new)
            continue

        wrapped_lines = "\n".join(wrap_line(line) for line in text.splitlines())
        if text.endswith("\n"):
            wrapped_lines += "\n"
        wrapped_lines = wrap_jsx_text(wrapped_lines)
        wrapped_lines = ensure_import(wrapped_lines)
        wrapped_lines = convert_logical_css(wrapped_lines)
        wrapped_lines = add_date_locale_import(wrapped_lines)
        if wrapped_lines != original:
            path.write_text(wrapped_lines)

    ar_map = {k: k for k in sorted(keys)}
    en_map = {k: translate_phrase(k) for k in sorted(keys)}
    Path("src/locales/ar/translation.json").write_text(
        json.dumps(ar_map, ensure_ascii=False, indent=2) + "\n"
    )
    Path("src/locales/en/translation.json").write_text(
        json.dumps(en_map, ensure_ascii=False, indent=2) + "\n"
    )
    still_ar = sum(1 for v in en_map.values() if AR.search(v))
    print(f"keys={len(keys)} still_arabic_en={still_ar}")


if __name__ == "__main__":
    main()

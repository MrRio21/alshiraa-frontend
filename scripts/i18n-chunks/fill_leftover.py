#!/usr/bin/env python3
"""Fill leftover Arabic catalog keys with structured English."""
from __future__ import annotations

import json
import re
from pathlib import Path

AR = re.compile(r"[\u0600-\u06FF]")

PHRASES: dict[str, str] = {
    " (أقل من الحد الأدنى)": " (below minimum)",
    " (استبدال بعد نجاح الرفع)": " (replace after successful upload)",
    " (بانتظار الرفع)": " (pending upload)",
    " (غير متاحة في البيانات المرجعية)": " (not in reference data)",
    " (فشل الرفع)": " (upload failed)",
    " (مرفوع)": " (uploaded)",
    " · إضافة": " · Add",
    " · تعديل": " · Edit",
    " · حذف": " · Delete",
    " · عرض": " · View",
    " — السعر أقل من الحد الأدنى": " — price is below the minimum",
    "(اختياري)": "(optional)",
    "+ إدخال موقع يدوي": "+ Enter a location manually",
    ". اختياري:": ". Optional:",
    "0 ر.س": "0 SAR",
    "B/L أو AWB": "B/L or AWB",
    "،": ",",
    "؟": "?",
    "ات": "",
    "اذن": "Permit",
    "ادخال": "Entry",
    "أحمد": "Ahmed",
    "أحمد العمليات": "Ahmed (operations)",
    "أحمد محمد": "Ahmed Mohammed",
}

PREFIXES = [
    ("أضف ", "Add "),
    ("إضافة ", "Add "),
    ("إدارة ", "Manage "),
    ("اختر ", "Select "),
    ("إنشاء ", "Create "),
    ("إلغاء ", "Cancel "),
    ("إكمال ", "Complete "),
    ("إصدار ", "Issue "),
    ("إرفاق ", "Attach "),
    ("إزالة ", "Remove "),
    ("إظهار ", "Show "),
    ("إخفاء ", "Hide "),
    ("إعادة ", "Redo "),
    ("إيقاف ", "Deactivate "),
    ("ابحث ", "Search "),
    ("ابدأ ", "Start "),
    ("اترك ", "Leave "),
    ("ارفق ", "Attach "),
    ("ارفع ", "Upload "),
    ("استبدال ", "Replace "),
    ("اسم ", "Name: "),
    ("أدخل ", "Enter "),
    ("أرفق ", "Attach "),
    ("أكد ", "Confirm "),
    ("أكمل ", "Complete "),
    ("أنشئ ", "Create "),
]

SUFFIXES = [
    (" للبدء", " to get started"),
    ("...", "..."),
    ("…", "..."),
    (":", ":"),
    (" —", " —"),
]


def translate(ar: str) -> str:
    if ar in PHRASES:
        return PHRASES[ar]
    out = ar
    for a, b in PREFIXES:
        if out.startswith(a):
            rest = out[len(a) :]
            for sa, sb in SUFFIXES:
                if rest.endswith(sa):
                    rest = rest[: -len(sa)] + sb
                    break
            # light token map on remainder
            rest_en = TOKEN_MAP.get(rest.strip(), rest)
            if AR.search(str(rest_en)):
                return b + rest
            return (b + str(rest_en)).replace("  ", " ").strip()
    return ar


TOKEN_MAP = {
    "شحنة": "shipment",
    "شحنة جديدة": "a new shipment",
    "عميل جديد": "a new client",
    "عميل": "client",
    "عميل فرعي": "sub-client",
    "عميل فرعي جديد": "a new sub-client",
    "عقد": "contract",
    "عقداً جديداً": "a new contract",
    "مستخدم": "user",
    "مستخدم جديد": "a new user",
    "مستخدماً جديداً": "a new user",
    "دور": "role",
    "دور جديد": "a new role",
    "دوراً جديداً": "a new role",
    "ساحة": "yard",
    "ساحة جديدة": "a new yard",
    "ساحة تخزين جديدة": "a new storage yard",
    "سائق": "driver",
    "سائقاً جديداً": "a new driver",
    "مركبة": "vehicle",
    "مركبة جديدة": "a new vehicle",
    "مدينة": "city",
    "مدينة جديدة": "a new city",
    "دولة": "country",
    "دولة جديدة": "a new country",
    "ميناء": "port",
    "ميناءً جديداً": "a new port",
    "محطة": "terminal",
    "محطة مرتبطة بميناء": "a terminal linked to a port",
    "مورد": "supplier",
    "مورداً": "a supplier",
    "وكيل": "agent",
    "وكيلاً": "an agent",
    "وكيل شحن": "a freight forwarder",
    "خط شحن": "a shipping line",
    "شركة نقل": "a carrier",
    "شركة نقل جديدة": "a new carrier",
    "قسم": "department",
    "قسماً جديداً": "a new department",
    "نوع رسوم": "a charge type",
    "نوع مستند": "a document type",
    "نوع مرفق جديد للاستخدام في الشحنات": "a new attachment type for shipments",
    "حاوية": "container",
    "حاوية لهذه الشحنة": "a container to this shipment",
    "سعر": "rate",
    "سعراً لهذا العقد": "a rate to this contract",
    "خدمة تسعير جديدة": "a new service rate",
    "متطلب مستند لهذه الشحنة": "a document requirement to this shipment",
    "صفاً واحداً على الأقل": "at least one row",
    "حالة تحديث": "an update status",
    "أول سجل زمني للشحنة": "the first timeline record for the shipment",
}


def main() -> None:
    leftover = json.loads(Path("scripts/i18n-chunks/i18n-keys-leftover.json").read_text())
    overlay: dict[str, str] = {}
    chunk_path = Path("scripts/i18n-chunks/en-chunk-leftover.json")
    if chunk_path.exists():
        overlay.update(json.loads(chunk_path.read_text()))
    filled = 0
    for k in leftover:
        if k in overlay and not AR.search(str(overlay[k])):
            continue
        v = translate(k)
        if not AR.search(str(v)):
            overlay[k] = v
            filled += 1
    en = json.loads(Path("src/locales/en/translation.json").read_text())
    en.update(overlay)
    Path("src/locales/en/translation.json").write_text(
        json.dumps(en, ensure_ascii=False, indent=2) + "\n"
    )
    still = sum(1 for v in en.values() if AR.search(str(v)))
    print(f"overlay={len(overlay)} rule_filled={filled} still_arabic={still}")


if __name__ == "__main__":
    main()

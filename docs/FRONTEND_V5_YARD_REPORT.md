# Frontend V5 Yard Module Report

> Logistics Flow ERP — Yard Master Data + Slots + Entries + Exits + Service Rates  
> Date: 2026-08-07  
> Scope: Yard only. **No Finance Invoice / Container Return-Extension / Transport Locations / Shipments-Clearance-Transport rework.**

---

## 1. الملفات المقروءة فعليًا

### Docs / API
- `docs/FRONTEND_V5_TRANSPORT_FLOW_REPORT.md`
- `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` — مجلد **Yard** فقط:
  - Yards
  - Yard Slots (nested)
  - Yard Entries (+ batch)
  - Yard Service Rates
  - Yard Exits (check-out)
- Backend (عند اختلاف واضح فقط):
  - `Modules/Yard/app/Http/Resources/*Resource.php`
  - `Modules/Yard/app/Http/Requests/Store*Request.php`
  - `Modules/Yard/app/Http/Controllers/Api/V1/YardEntryController.php`
  - `Modules/Yard/app/Models/{Yard,YardEntry,YardSlot,YardServiceRate}.php`
  - `Modules/Yard/database/migrations/2025_01_01_170{100,200,300,400}_*.php`
  - `Modules/Yard/app/Services/YardEntryService.php`
  - `app/Enums/{YardEntryStatus,YardSlotStatus,YardEntryType,YardBillingUnit,ActiveStatus}.php`

### Frontend in-scope
- `src/features/yards/**`
- `src/features/yard-entries/**`
- `src/features/yard-service-rates/**`
- `src/routes/AppRoutes.tsx` (مسارات الساحة)
- `src/config/moduleNavigation.ts` (قسم الساحات)
- `src/lib/query-keys.ts` (مفاتيح الساحة)
- `src/features/dashboard/constants/modules.ts` (صلاحيات وحدة الساحات)
- `src/components/shared/Can.tsx`
- `src/features/transport/components/shared/ShipmentSelect.tsx`
- `src/features/cities/components/CitySelect.tsx` (مرجع نمط Select — لم يُستخدم لأن Resource الساحة لا يعيد `city_id`)

---

## 2. الملفات الجديدة / المعدّلة / المحذوفة

### جديدة
- `src/features/yards/components/YardSelect.tsx`
- `src/features/yard-service-rates/components/YardServiceRatesSection.tsx`
- `docs/FRONTEND_V5_YARD_REPORT.md`

### معدّلة (أبرزها)
- Types/schemas: `yard.type.ts`, `yard.schema.ts`, `yardEntry.schema.ts`, `yardServiceRate.type.ts`
- Hooks consolidated: `useYards`, `useYardSlots`, `useYardEntries`, `useYardExits`, `useYardServiceRates` (+ re-exports من الملفات القديمة)
- UI: `YardsListPage`, `YardFormPage`, `YardDetailPage` (تبويبات), `YardEntriesListPage`, `YardEntryFormPage`, `YardEntryDetailPage`, `YardInboundPage`, `YardOutboundPage`, `YardServiceRatesPage`
- Routes / Nav / Dashboard module permissions

### محذوفة
- لا حذف ملفات — تم الإبقاء على مسارات dashboard/inbound/outbound كـ routes محمية بدون Sidebar رئيسي

---

## 3. Yard CRUD status — ✅ (حسب Postman/Resource)

| Item | Status |
|------|--------|
| List / Show / Create / Update / Delete | ✅ |
| Search + Pagination | ✅ |
| Active filter (`status=active\|inactive\|all`) | ✅ |
| Fields من Resource: `name_ar`, `name_en`, `name`, `location`, `capacity`, `status`, `status_label` | ✅ |
| Permissions + Route Guards + `Can` | ✅ |
| `YardSelect` | ✅ |

---

## 4. Yard Service Rates status — ✅

| Item | Status |
|------|--------|
| List / Create / Update / Delete عبر `/yard-service-rates` | ✅ |
| داخل Yard Details (تبويب) + صفحة إعدادات منفصلة | ✅ |
| Fields: `service_key`, `name_ar/en`, `amount`, `pricing_basis`, `is_active` | ✅ |
| لا VAT / لا Currency selector / لا Finance Invoice | ✅ |
| ملاحظة: API عام (بدون `yard_id` في Postman) رغم أن Migration V5 تحتوي `yard_id` | ⚠️ Backend blocker |

---

## 5. Yard Entries status — ✅

| Item | Status |
|------|--------|
| List / Show / Create / Update / Delete | ✅ |
| Batch check-in `POST /yard-entries/batch` | ✅ (Inbound page) |
| Filters: status / entry_type / search | ✅ |
| Relations: yard_slot, client, shipment (اختياري), container (إن وُجد) | ✅ |
| Status عبر check-in/check-out فقط — لا dropdown حر للحالة | ✅ |
| Exits: create/update/delete nested تحت entry | ✅ |

---

## 6. Yard Movements status — ❌ N/A

لا يوجد أي endpoint باسم Yard Movements في Postman.  
تبويب **السجل** في Yard Details يعرض سجلات `Exited` فقط كبديل عرض — بدون State Machine مخترع.

---

## 7. Shipment / Container integration

| Item | Status |
|------|--------|
| `shipment_id` اختياري عبر `ShipmentSelect` | ✅ |
| لا جعل Yard إجباريًا لكل Shipment | ✅ |
| لا تغيير Shipment Stage من Frontend | ✅ |
| لا إنشاء Shipment/Transport من Yard | ✅ |
| عرض relation الشحنة في Detail/List tabs | ✅ |
| `container_id` في Postman → `exists:containers` (جدول قديم) بينما Migration/Model تستخدم `shipment_container_id` | ⚠️ Backend blocker — لم يُربط UI بـ old containers API ولا بـ shipment_containers حتى يُصلَّح Backend |

---

## 8. Workflow / status behavior

| Domain | Values (من Postman/Resource) | UI |
|--------|------------------------------|-----|
| Yard active | `ActiveStatus` 0/1 + `status_label` | عرض + list filter |
| Slot | 0 Empty, 1 Occupied, 2 Reserved, 3 Blocked | labels/colors |
| Entry | 0 InYard, 1 Exited, 2 OnHold | عرض فقط؛ الانتقال عبر exit endpoints |
| Condition / pricing / storage | numeric enums من Postman | forms/labels |
| Exit fees | server-computed (`total_*` prohibited) | عرض نتائج الخروج؛ لا Invoice |

عند 409/422 تُعرض رسالة Backend عبر interceptor / toast helpers الحالية.

---

## 9. Endpoint mapping

| Area | Endpoint | FE |
|------|----------|-----|
| Yards | CRUD `/yards` | ✅ |
| Slots | nested `/yards/{id}/yard-slots` | ✅ |
| Entries | CRUD `/yard-entries` + `/batch` | ✅ |
| Exits | `/yard-exits` + nested `/yard-entries/{id}/exit` | ✅ |
| Service Rates | CRUD `/yard-service-rates` | ✅ |
| Movements | — | ❌ غير موجود |

---

## 10. Permissions mapping (من Postman)

| Resource | Permissions |
|----------|-------------|
| Yards | `yards.index/store/show/update/destroy` |
| Slots | `yard-slots.index/store/show/update/destroy` |
| Entries | `yard-entries.index/store/show/update/destroy` |
| Exits | `yard-exits.index/show/store/update/destroy` |
| Service Rates | `yard-service-rates.index/store/show/update/destroy` |

مطبّق عبر: `ProtectedRoute` + `Can` + Sidebar `permission` + Dashboard `requiredAnyPermission`.

---

## 11. Navigation

```
الساحات
- الساحات (/yards)
- سجلات الدخول (/yard-entries)
```

- Service Rates داخل Yard Details + رابط إعدادات تحت Master Data (`yard-service-rates.index`)
- Dashboard / Inbound / Outbound: routes محمية متاحة من أزرار قائمة السجلات — ليست في Sidebar الرئيسي
- لا Container Extension / Finance من Yard

---

## 12. Legacy cleanup (داخل Yard فقط)

| Item | Action |
|------|--------|
| Nav: dashboard / inbound / outbound / «الفوترة» | أُزيل من Sidebar؛ عُنون Outbound كـ Check-out |
| Permissions غائبة | أُضيفت |
| Hooks مبعثرة | وُحّدت مع re-exports |
| `YardSelect` ناقص | أُنشئ |
| Detail بدون تبويبات rates/entries | أُضيفت مع `enabled` lazy للـrates |
| Mock / transport_locations / return-extension | غير موجودة داخل Yard |

---

## 13. Backend blockers

1. **Schema V5 vs HTTP layer mismatch (حرج)**  
   - Migration/Model للساحة: `code`, `city_id`, `is_active`, `notes`  
   - Postman/Resource/Request: `location`, `capacity`, `status` (ActiveStatus)  
   - نفس التعارض في Slots (`slot_code`… vs `slot_number/zone/row/column`) و Entries (`entry_number/shipment_container_id/string enums` vs `entry_reference_number/container_id/numeric enums`) و Service Rates (`service_code/rate/yard_id` vs `service_key/amount` عام)

2. **Enums في `app/Enums` لا تطابق Service layer**  
   - Service يستدعي `YardEntryStatus::InYard` / `YardSlotStatus::Empty` بينما ملفات Enum الحالية string cases مختلفة.

3. **Container FK**  
   - Request: `exists:containers,id`  
   - Migration: `shipment_container_id` → `shipment_containers`  
   - Frontend لم يربط old containers عمدًا.

4. **لا Yard Movements API**  
   - لا تنفيذ.

5. **لا filter `yard_id` على قائمة Entries**  
   - تبويب السجلات في Yard Details يصفّي client-side عبر `yard_slot.yard_id`.

Frontend يتبع **Postman + Resource/Request** كعقد API. تشغيل إنتاجي آمن يتطلب محاذاة Backend HTTP مع Schema V5 (أو العكس) — **بدون تعديل Backend من هذه المرحلة**.

---

## 14. Typecheck

```
npx tsc --noEmit
→ exit 0 (نجاح)
```

---

## 15. Targeted tests

لا توجد `*.test.*` / `*.spec.*` لـ Yard.  
**N/A — لا tests مستهدفة للتشغيل.**

---

## 16. Build

```
npm run build
→ tsc && vite build
→ ✓ built successfully
```

تحذيرات موجودة مسبقًا: chunk > 500KB، ineffective dynamic import لـ sonner.

---

## 17. git diff --stat (نطاق Yard + routes/nav/keys ذات الصلة)

```
42 files changed, ~1734 insertions(+), ~956 deletions(-)
```

ملفات جديدة غير متتبّعة سابقًا:
```
src/features/yards/components/YardSelect.tsx
src/features/yard-service-rates/components/YardServiceRatesSection.tsx
docs/FRONTEND_V5_YARD_REPORT.md
```

> ملاحظة: جزء من إحصاء `AppRoutes.tsx` / `moduleNavigation.ts` / `query-keys.ts` قد يشمل تغييرات مراحل سابقة في نفس الـworking tree.

---

## 18. هل Yard Frontend V5 مكتمل؟

**نعم — مكتمل ضد عقد Postman/Resource الحالي** ضمن شروط الإغلاق:

- Yard / Slots / Entries / Exits / Service Rates متكاملة مع Endpoints الموجودة ✅  
- Yard اختياري للشحنة ✅  
- لا Container Return/Extension / لا Transport Locations / لا Finance Invoice ✅  
- لا Endpoint مفترض لـ Movements ✅  
- Permissions + Guards ✅  
- Typecheck + Build ✅  
- Backend لم يُعدَّل ✅  

**تحفظ إغلاق:** Backend blockers أعلاه تمنع الاعتماد التشغيلي الكامل على Schema V5 في Models/Migrations حتى تُحاذى طبقة HTTP. Frontend جاهز للـAPI كما هو موثّق في Postman.

---

*End of report.*

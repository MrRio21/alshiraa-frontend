# Logistics Flow ERP — ملخص Cloud (وحدة الساحات Yards)

> ملف مختصر للرفع على Cursor Cloud Agent لبدء تطوير وحدة **الساحات** في الفrontend.
> مصدر الـ API: `LogisticsFlowERP.postman_collection.json` — قسم **Yard**.

---

## 1. نظرة عامة على المشروع

| البند | القيمة |
|-------|--------|
| **المشروع** | Logistics Flow ERP — نظام ERP لوجستي |
| **Frontend** | React 19 + TypeScript + Vite 8 |
| **Routing** | react-router-dom v7 |
| **State/Data** | TanStack Query v5 + Zustand |
| **Forms** | react-hook-form + zod |
| **HTTP** | axios (`src/lib/axios.ts`) |
| **UI** | Tailwind CSS + Radix + lucide-react |
| **اللغة** | واجهة عربية (RTL) |
| **Backend API** | Laravel REST — `http://logistics.test/api/v1` (أو `VITE_API_URL`) |
| **Auth** | Bearer token في `localStorage.auth_token` |

### شكل الاستجابة من الـ API

```json
{ "success": true, "message": "...", "data": { } }
```

الـ interceptor في `src/lib/axios.ts` يفك الـ envelope تلقائياً — الكود يتعامل مع `data` مباشرة.

### قوائم paginated

بعد unwrap: `{ data: T[], meta: { current_page, per_page, total, ... }, links }`

**Query params مشتركة:** `search`, `sort_by`, `sort_dir`, `per_page` (max 200), `status` (`active|inactive|all`)

---

## 2. بنية الفrontend (النمط المتبع)

كل feature في `src/features/<name>/`:

```
api/          → service (غالباً createCrudService)
hooks/        → useQuery / useMutation
types/        → interfaces
schemas/      → zod validation
components/   → صفحات List / Form / Detail
```

**مرجع جاهز للنسخ:** `src/features/client-branches/` (CRUD كامل + pagination + بحث)

**أدوات مشتركة:**
- `src/lib/genericCrudService.ts` — CRUD جاهز
- `src/lib/query-keys.ts` — مفاتيح React Query
- `src/components/shared/` — Pagination, TableSkeleton, EmptyState, ...

**المسار الحالي للساحات:** `/yards` → `YardsPage.tsx` (**stub فقط** — `ModuleStubPage`)

---

## 3. وحدة الساحات — الهيكل المنطقي

```
Yard (ساحة)
  └── Yard Slot (موقع/خلية داخل الساحة)
        └── Yard Entry (تسجيل دخول / check-in)
              └── Yard Exit (تسجيل خروج / check-out)
```

---

## 4. Enums (مرجع سريع)

| الحقل | القيم |
|-------|-------|
| `yard_slots.status` | 0=Empty, 1=Occupied, 2=Reserved, 3=Blocked |
| `yard_entries.entry_type` | 0=Container, 1=Cargo, 2=Vehicle |
| `yard_entries.status` | 0=InYard, 1=Exited, 2=OnHold |
| `yard_entries.condition_status` | 0=Sound, 1=Damaged, 2=PartialDamage |
| `yard_exits.condition_on_exit` | 0=Sound, 1=Damaged, 2=PartialDamage |
| `yard_entries.storage_type` | 0=Paid, 1=Free |
| `yard_entries.pricing_basis` | 0=Daily, 1=Hourly, 2=Flat |

---

## 5. Endpoints — Yards (CRUD)

| Method | Endpoint | Permission | ملاحظات |
|--------|----------|------------|---------|
| GET | `/yards` | `yards.index` | قائمة paginated |
| POST | `/yards` | `yards.store` | إنشاء |
| GET | `/yards/{id}` | `yards.show` | عرض |
| PUT | `/yards/{id}` | `yards.update` | تحديث جزئي |
| DELETE | `/yards/{id}` | `yards.destroy` | حذف |

### Create body (مثال)

```json
{
  "name_ar": "الساحة الرئيسية",
  "name_en": "Main Yard",
  "location": "Jeddah Industrial Area",
  "capacity": 200
}
```

---

## 6. Endpoints — Yard Slots (متداخلة تحت Yard)

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/yards/{yard_id}/yard-slots` | `yard-slots.index` |
| POST | `/yards/{yard_id}/yard-slots` | `yard-slots.store` |
| GET | `/yards/{yard_id}/yard-slots/{id}` | `yard-slots.show` |
| PUT | `/yards/{yard_id}/yard-slots/{id}` | `yard-slots.update` |
| DELETE | `/yards/{yard_id}/yard-slots/{id}` | `yard-slots.destroy` |

### Create slot body

```json
{
  "zone": "A",
  "row": 1,
  "column": 1,
  "slot_number": "A-1-1"
}
```

**Required:** `slot_number` (فريد لكل تركيبة yard_id + zone + row + column)

**Optional:** `zone`, `row`, `column`, `status` (default 0=Empty)

**ممنوع إرساله:** `active_entry_id` — يُدار تلقائياً عند check-in/out

**قواعد الحذف (409):**
- `yard.slot_has_active_entry` — إذا فيه entry نشط
- `yard.slot_has_entry_history` — إذا فيه أي سجل entries (ON DELETE RESTRICT)

---

## 7. Endpoints — Yard Entries (check-in)

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/yard-entries` | `yard-entries.index` |
| POST | `/yard-entries` | `yard-entries.store` |
| GET | `/yard-entries/{id}` | `yard-entries.show` |
| PUT | `/yard-entries/{id}` | `yard-entries.update` |
| DELETE | `/yard-entries/{id}` | `yard-entries.destroy` |

### Filters إضافية (GET list)

`yard_slot_id`, `client_id`, `status` (0/1/2), `entry_type` (0/1/2)

**Relations في القائمة:** yardSlot, client  
**Relations في Show:** yardSlot, client, container, shipment, createdBy, exit

### Create entry (check-in) — حقول مطلوبة

| Field | Type | Notes |
|-------|------|-------|
| `entry_reference_number` | string | فريد، max 100 |
| `entry_type` | int | 0/1/2 |
| `yard_slot_id` | int | يجب أن يكون Slot **Empty** |
| `client_id` | int | FK clients |

### Create entry — حقول اختيارية

`container_id`, `shipment_id`, `goods_description`, `inspection_notes`, `special_instructions`,  
`weight_kg`, `volume_cbm`, `packages_count`, `seal_number`, `driver_name`, `driver_phone`,  
`vehicle_plate`, `transport_notice_number`, `scanned_by_device`,  
`condition_status` (default 0), `storage_type` (default 0), `pricing_basis` (default 0),  
`price`, `grace_period_hours`, `is_hazardous`, `is_refrigerated`, `needs_special_handling`,  
`entry_date` (default: now)

**ممنوع:** `status`, `created_by`

### مثال body

```json
{
  "entry_reference_number": "YE-2026-001",
  "entry_type": 0,
  "yard_slot_id": 1,
  "client_id": 1,
  "container_id": 1,
  "goods_description": "General cargo",
  "weight_kg": 12000,
  "packages_count": 1,
  "driver_name": "Mohammed Al-Otaibi",
  "vehicle_plate": "ABC 1234",
  "price": 50,
  "grace_period_hours": 48
}
```

### قواعد العمل

- Slot يجب **Empty** وإلا `409 yard.slot_not_empty`
- عند النجاح: Slot → **Occupied** + `active_entry_id` يُربط
- Update: **ممنوع** `yard_slot_id`, `status`, `created_by`
- Delete: إذا InYard → Slot يعود **Empty**

---

## 8. Endpoints — Yard Exits (check-out)

| Method | Endpoint | Permission | ملاحظات |
|--------|----------|------------|---------|
| GET | `/yard-exits` | `yard-exits.index` | كل المخارج |
| GET | `/yard-exits/{id}` | `yard-exits.show` | بالـ exit ID |
| GET | `/yard-entries/{id}/exit` | `yard-exits.show` | exit لـ entry معيّن |
| POST | `/yard-entries/{id}/exit` | `yard-exits.store` | **check-out** |
| PUT | `/yard-entries/{id}/exit` | `yard-exits.update` | تحديث رسوم/ملاحظات |
| DELETE | `/yard-entries/{id}/exit` | `yard-exits.destroy` | إعادة فتح entry |

### Create exit body (مثال)

```json
{
  "handling_fees": 15,
  "extra_fees": 0,
  "receiver_name": "Ali Al-Ghamdi",
  "receiver_phone": "0511111111",
  "condition_on_exit": 0
}
```

**Optional:** `exit_date`, `grace_period_days`, `storage_fees`, `handling_fees`, `extra_fees`,  
`condition_on_exit`, `inspection_notes`, `receiver_name`, `receiver_phone`, `notes`

**محسوب server-side (ممنوع إرساله):** `total_duration_days`, `billable_days`, `total_amount`

### قواعد check-out

- Entry لا يملك exit مسبقاً → وإلا `409 yard.exit_already_exists`
- `total_duration_days` = أيام شاملة (يوم الدخول = يوم 1)
- `grace_period_days` = ceil(grace_period_hours/24) ما لم يُ overridden
- `billable_days` = total - grace (min 0)
- `storage_fees` من `pricing_basis` × المدة (أو flat `price`)
- `total_amount` = storage + handling + extra
- عند النجاح: entry → **Exited**, slot → **Empty**
- Delete exit: entry → **InYard**, slot → **Occupied** مرة أخرى
- Update exit: **لا** يعيد حساب الرسوم تلقائياً

---

## 9. ما المطلوب بناؤه في الفrontend

### المرحلة 1 — Yards CRUD
- [ ] `src/features/yards/types/yard.type.ts`
- [ ] `src/features/yards/api/yardService.ts` → `createCrudService('/yards')`
- [ ] hooks: useYards, useYard, useCreateYard, useUpdateYard, useDeleteYard
- [ ] صفحات: YardsListPage, YardFormPage, YardDetailPage
- [ ] routes في `AppRoutes.tsx`
- [ ] schema zod للنموذج

### المرحلة 2 — Slots (داخل تفاصيل الساحة)
- [ ] nested service: `/yards/{yardId}/yard-slots`
- [ ] جدول/شبكة slots مع status badges (Empty/Occupied/Reserved/Blocked)

### المرحلة 3 — Entries & Exits
- [ ] قائمة entries + فلاتر (client, slot, status, type)
- [ ] نموذج check-in
- [ ] check-out من صفحة entry + عرض exit + fees

### ملاحظة
Yard Slots و Exits **لا** تستخدم `createCrudService` مباشرة — endpoints متداخلة أو غير قياسية. أنشئ services مخصصة.

---

## 10. ملفات مرجعية في المشروع

| الغرض | المسار |
|-------|--------|
| Stub الحالي | `src/features/yards/components/YardsPage.tsx` |
| نمط CRUD كامل | `src/features/client-branches/` |
| CRUD factory | `src/lib/genericCrudService.ts` |
| axios + auth | `src/lib/axios.ts` |
| Routes | `src/routes/AppRoutes.tsx` |
| Sidebar | `src/config/moduleNavigation.ts` |
| Postman (مصدر API) | `c:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` |

---

## 11. تعليمات للـ Cloud Agent

1. اتبع نفس أسلوب `client-branches` (عربي RTL، pagination، confirm قبل delete).
2. لا تغيّر axios interceptor أو بنية المشروع العامة.
3. استخدم `getErrorMessage()` و `getValidationErrors()` لعرض أخطاء 422/409.
4. أخطاء 409 للساحات: اعرض `message` من الـ API (مثل slot_not_empty).
5. `yard_id` Postman variable = ID الساحة عند عمل slots nested.
6. Backend local: `http://logistics.test/api/v1` — Postman default: `http://localhost:8005/api/v1`.

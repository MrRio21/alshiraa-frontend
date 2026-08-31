# Transport Frontend Module

> **SUPERSEDED / HISTORICAL — DO NOT USE FOR CURRENT TRANSPORT IMPLEMENTATION**
>
> Current source of truth: `docs/TRANSPORT_CURRENT_SOURCE.md`  
> Backend: `docs/TRANSPORT_V1_CURRENT_FLOW.md`  
> Transport Requests are retired. Do not implement from this document.

> آخر مراجعة: 2026-07-28 (Batch 7 — Finalization)  
> مرجع Backend: `C:\Users\Rio\Herd\logistics\docs\TRANSPORT_MODULE.md`  
> Postman: `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` (مجلد Transport)

> آخر مراجعة: 2026-07-28 (Batch 7 — Finalization)  
> مرجع Backend: `C:\Users\Rio\Herd\logistics\docs\TRANSPORT_MODULE.md`  
> Postman: `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` (مجلد Transport)

---

## 1. Overview

وحدة **Transport** على الواجهة تغطي دورة حياة النقل الكاملة المدعومة في Backend V1:

- **البيانات الأساسية:** شركات النقل، السائقون، المركبات، المواقع
- **طلبات النقل:** إنشاء، تعديل، تفاصيل، جاهزية، تعيين مسؤول، إلغاء، ملخص الفوترة، تقييم الجاهزية
- **الرحلات:** قائمة، إنشاء، تفاصيل، تعيين أسطول/ناقل، إعادة تعيين، إلغاء تعيين، إلغاء
- **سير العمل التشغيلي:** إشعار السائق (تسجيل فقط)، قبول/رفض، وصول/تحميل/عبور/تسليم، فشل، خط زمني
- **POD:** إنشاء، عرض، تحديث قبل القفل، مرفقات، توليد/إعادة توليد/تنزيل PDF
- **المصروفات والتكاليف:** قائمة، تفاصيل، إنشاء، تعديل (معلق)، اعتماد/رفض، إيصال، تكاليف الرحلة، جاهزية الفوترة

**غير مشمول (مؤجل):** إشعارات حقيقية، GPS، تطبيق السائق، فواتير المالية، حذف مصروف معلّق من الواجهة (API موجود).

---

## 2. Architecture

```
src/features/transport/
├── api/              # transport*Service.ts — Axios فقط
├── hooks/            # React Query (useQuery / useMutation)
├── types/            # Enums + entities + payloads
├── schemas/          # Zod + RHF
├── constants/        # Status labels, permissions, workflow defs
├── utils/            # Helpers (costs extract, POD blob, validation mapping)
└── components/
    ├── carriers/ drivers/ vehicles/ locations/
    ├── orders/ trips/ pod/ expenses/ billing/
    ├── shared/       # SearchableSelect, Can-guarded row actions
    └── TransportPage.tsx  # Hub
```

| Layer | Responsibility |
|-------|----------------|
| `api/*Service.ts` | HTTP paths, methods, FormData, blob download |
| `hooks/*.ts` | Query keys, invalidation, toasts |
| `lib/query-keys.ts` | `transportCarrierKeys`, `transportOrderKeys`, `transportTripKeys`, `transportPodKeys`, `transportExpenseKeys` |
| `components/shared/Can.tsx` | Permission-aware UI |
| `routes/AppRoutes.tsx` | `ProtectedRoute` + `requiredPermission` |

**Factory patterns:** `createTransportService` + `createTransportHooks` للبيانات الأساسية (CRUD + status).

---

## 3. Routes

| Route | Purpose | Permission |
|-------|---------|------------|
| `/transport` | Hub cards | أي من: `transport-carriers.index`, `transport-drivers.index`, `transport-vehicles.index`, `transport-locations.index`, `transport-orders.index`, `transport-trips.index` |
| `/transport/carriers` | قائمة شركات النقل | `transport-carriers.index` |
| `/transport/carriers/create` | إنشاء | `transport-carriers.store` |
| `/transport/carriers/:id` | تفاصيل | `transport-carriers.show` |
| `/transport/carriers/:id/edit` | تعديل | `transport-carriers.update` |
| `/transport/drivers` … | سائقو النقل (نفس نمط CRUD) | `transport-drivers.*` |
| `/transport/vehicles` … | مركبات | `transport-vehicles.*` |
| `/transport/locations` … | مواقع (بدون destroy) | `transport-locations.*` (لا `.destroy`) |
| `/transport/orders` | قائمة الطلبات | `transport-orders.index` |
| `/transport/orders/create` | إنشاء | `transport-orders.store` |
| `/transport/orders/:id` | تفاصيل + billing | `transport-orders.show` |
| `/transport/orders/:id/edit` | تعديل | `transport-orders.update` |
| `/transport/trips` | قائمة الرحلات | `transport-trips.index` |
| `/transport/trips/create` | إنشاء | `transport-trips.store` |
| `/transport/orders/:orderId/trips/create` | إنشاء من طلب | `transport-trips.store` |
| `/transport/trips/:id` | تفاصيل (POD, expenses, workflow) | `transport-trips.show` |

لا توجد مسارات مستقلة لـ POD أو المصروفات — كلاهما داخل صفحة تفاصيل الرحلة.

---

## 4. Navigation

- **Module id:** `transport` في `src/config/moduleNavigation.ts`
- **Sidebar:** يُفلتر عبر `filterNavItemsByPermission` — عناصر الطلبات/الرحلات/البيانات الأساسية تتطلب `.index` المناسب
- **Hub:** `TransportPage` يعرض بطاقات `<Can permission="…">` فقط

---

## 5. API Integration

جميع المسارات تحت `/api/v1` عبر `axiosInstance` (Bearer + unwrap envelope).

| Group | Base path | Notes |
|-------|-----------|-------|
| Carriers / Drivers / Vehicles | `/transport-{resource}` | CRUD + `PUT …/status` |
| Locations | `/transport-locations` | بدون DELETE |
| Orders | `/transport-orders` | mark-ready, cancel, assign, billing-summary, evaluate-billing-readiness |
| Trips | `/transport-trips` | assignment PATCHes, workflow POSTs, timeline GET |
| Trip costs | `PATCH /transport-trips/{id}/costs` | `driver_cost`, `carrier_cost` |
| POD | `/transport-trips/{id}/pod/*` | nested under trip |
| Expenses | `/transport-trips/{id}/expenses/*` | nested under trip |

**Selects:** لا endpoints مخصصة — `GET` على قوائم CRUD مع `search`, `per_page`, filters (`status`, `driver_type`, `carrier_id`, …).

---

## 6. Permissions

| Resource / action | Permission |
|-------------------|------------|
| Carriers CRUD + status + destroy | `transport-carriers.{index,store,show,update,status,destroy}` |
| Drivers CRUD + status + destroy | `transport-drivers.*` |
| Vehicles CRUD + status + destroy | `transport-vehicles.*` |
| Locations CRUD + status | `transport-locations.{index,store,show,update,status}` |
| Orders list/show/store/update/mark-ready/cancel/assign/billing | `transport-orders.{index,show,store,update,cancel,assign}` — mark-ready & evaluate-billing: `.update` |
| Trips list/show/store/assign/cancel/costs | `transport-trips.{index,show,store,assign,cancel}` |
| Workflow transitions | `transport-trips.update-status` |
| POD | `transport-pod.{show,store,update,generate,download}` |
| Expenses | `transport-expenses.{index,store,update,approve,reject}` |

**Enforcement:** Route guards (`ProtectedRoute`) + `<Can>` على الأزرار/الأقسام. Super-roles bypass في `authStore`.

---

## 7. Status Workflows

### Order
`Draft → Ready → Assigned/InProgress → Completed` أو `Cancelled`. الإجراءات: mark-ready, assign user, cancel — لا dropdown حالة.

### Trip operational
`Draft → Assigned → DriverNotified → Accepted → ArrivedPickup → Loaded → InTransit → ArrivedDelivery → Delivered`  
بدائل: reject (→ Assigned), fail, cancel. تعريفات في `transportTripWorkflow.constants.ts`.

### POD lock
Editable while `editable === true` && `pdf_generated === false`. Generate PDF locks record.

### Expense
`Pending → Approved | Rejected`. Edit/receipt upload للـ Pending فقط.

### Billing readiness
Backend-driven blockers — `POST …/evaluate-billing-readiness` + auto after POD PDF / expense approve-reject.

---

## 8. Forms and Validation

- **RHF + zodResolver** في كل نموذج/حوار
- **422:** `applyServerValidationErrors` + `getValidationErrors`
- **Conditional fields:**
  - Driver `driver_type` → `carrier_id`
  - Vehicle `ownership_type` / `vehicle_category` → carrier / parent vehicle
  - Order `shipment_id` → containers
  - Order `client_id` → sub-client
  - Trip assignment → company vs external fields
  - POD `delivery_status` → damage quantities
  - Expense status → edit controls

**SearchableSelect:** debounced search, pagination `per_page: 50`, `selectedFallback` من `getById`.

---

## 9. Uploads and Downloads

| Operation | Endpoint | Field |
|-----------|----------|-------|
| POD signature | `POST …/pod/signature` | `file` |
| POD stamp | `POST …/pod/stamp` | `file` |
| POD photos | `POST …/pod/photos` | `photos[]` (append, max 20) |
| Expense receipt | `POST/PATCH …/expenses` | `receipt` |
| POD PDF | `GET …/pod/download` | Blob + `Accept: application/pdf` |

- MIME/size validation client-side في `podFileValidation.ts` / `expenseFileValidation.ts`
- PDF: authenticated axios, `responseType: 'blob'`, JSON error parsing, `revokeObjectURL`
- Attachment preview uses Backend `url` only — never raw storage paths
- POD photo link `target="_blank"` uses signed/public Backend URL

---

## 10. Cache Invalidation

| Mutation | Invalidated |
|----------|-------------|
| Master data CRUD/status | list + detail |
| Order mutations | order list, detail, billingSummary |
| Trip assignment/cancel/costs | trip list, detail, costs, order list/detail/billing if linked |
| Workflow transition | + timeline |
| POD mutations | pod by trip, trip detail, order billing |
| Expense mutations | expense list/detail, trip costs, order billing |

لا optimistic updates لانتقالات سير العمل أو POD lock أو billing.

---

## 11. RTL and Responsive

- Pages use app-wide `dir="rtl"`
- Technical values: `dir="ltr"` on order/trip numbers, plates, phones, money
- Tables: horizontal scroll on small viewports (`overflow-x-auto`)
- Dialogs: `max-h-[90vh] overflow-y-auto`
- Trip progress/timeline: flex-wrap for mobile

---

## 12. Error Handling

| Code | Behavior |
|------|----------|
| 401 | Global logout |
| 403 | Toast + hidden actions |
| 404 | POD: treated as not created; scoped resources: empty/not found |
| 409 | Assignment double-booking — dialog stays open, message shown |
| 422 | Field errors mapped; dialogs remain open |
| Blob errors | Parsed JSON message for PDF download |

---

## 13. Deferred Scope

- Email / WhatsApp / SMS / push notifications
- Delay alerts / SLA
- Driver mobile app
- Live GPS
- Finance invoicing (`billing_status=Invoiced` display only)
- Container extension/return
- Pending expense DELETE from UI (API exists)
- MySQL concurrency verification

**Notify driver** = status recording only (wording in UI confirms no real notification).

---

## 14. Development Checklist

1. Read Backend `TRANSPORT_MODULE.md` before new endpoints
2. Add service method → hook with invalidation → `<Can>` + route guard
3. Register query keys in `query-keys.ts`
4. Never call legacy `/drivers` — use `/transport-drivers`
5. Never compute financial totals client-side
6. Test with user lacking permission (403/ hidden UI)

---

## 15. Manual QA Checklist

### Master data
- [ ] Create / edit carrier, driver, vehicle, location
- [ ] Toggle status (active/inactive or driver/vehicle multi-state)
- [ ] Delete carrier/driver/vehicle when unused (409 when referenced)
- [ ] Location: no delete — deactivate via status

### Order
- [ ] Create from shipment with container
- [ ] Edit draft order
- [ ] Mark ready
- [ ] Assign responsible user
- [ ] Cancel (no active trips)
- [ ] Billing summary + evaluate readiness + blockers display

### Trip
- [ ] Create from ready order
- [ ] Company fleet assignment (409 on conflict)
- [ ] External carrier assignment
- [ ] Reassign / unassign / cancel
- [ ] Update direct costs (driver/carrier)
- [ ] View costs rollup after expense approve

### Workflow
- [ ] Full happy path: notify → accept → pickup → load → transit → delivery → deliver
- [ ] Reject driver / fail / cancel paths
- [ ] Timeline updates after each step
- [ ] Replacement trip button from terminal trip

### POD
- [ ] Create on delivered trip
- [ ] Upload signature/stamp/photos; delete attachments
- [ ] Generate PDF → lock → cannot edit
- [ ] Download PDF (authenticated)
- [ ] Regenerate PDF

### Expenses & billing
- [ ] Create pending expense with receipt
- [ ] Edit pending only
- [ ] Approve / reject
- [ ] Costs refresh on trip card
- [ ] Billing readiness after POD + expenses

---

# Frontend V5 Transport Operational Flow Report

> **SUPERSEDED / HISTORICAL — DO NOT USE FOR CURRENT TRANSPORT IMPLEMENTATION**
>
> Current source of truth: `docs/TRANSPORT_CURRENT_SOURCE.md`  
> Backend: `docs/TRANSPORT_V1_CURRENT_FLOW.md`  
> Transport Requests are retired. Do not implement from this document.

> Logistics Flow ERP — Transport Request → Order → Trip → POD → Expenses → Cost Summary → Billing Readiness  
> Date: 2026-08-07  
> Scope: Transport Master Data + Operational Flow only. **No Yard / Finance Invoice / GPS / Notifications / Driver Mobile.**

> Logistics Flow ERP — Transport Request → Order → Trip → POD → Expenses → Cost Summary → Billing Readiness  
> Date: 2026-08-07  
> Scope: Transport Master Data + Operational Flow only. **No Yard / Finance Invoice / GPS / Notifications / Driver Mobile.**

---

## 1. الملفات المقروءة فعليًا

### Docs / API
- `docs/FRONTEND_V5_CLEARANCE_WORKFLOW_REPORT.md`
- `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` — أقسام Transport فقط:
  - Transport Carriers / Drivers / Vehicles
  - Transport Requests / Orders / Order Containers
  - Transport Trips / Assign / Transition / Cancel / Status History
  - POD / Expenses / Cost Summary / Billing Readiness
- `docs/TRANSPORT_FRONTEND.md` (مرجع حالة V1 السابقة — للقراءة فقط)

### Frontend in-scope
- `src/features/transport/**` (api / hooks / types / schemas / components)
- `src/routes/AppRoutes.tsx` (مسارات النقل)
- `src/config/moduleNavigation.ts` (قسم النقل)
- `src/lib/query-keys.ts` (مفاتيح النقل)
- `src/components/shared/Can.tsx`
- `src/features/clients/components/ClientSelect.tsx`
- `src/features/cities/components/CitySelect.tsx`
- `src/features/shipments/hooks/useContainers.ts` + `ContainerSelect` (حاويات الشحنة)
- نمط تبويبات: `ShipmentDetailPage` (مرجع lazy tabs)

---

## 2. الملفات الجديدة / المعدّلة / المحذوفة

### جديدة (أبرزها)
- Requests: `api/transportRequestService.ts`, `hooks/useTransportRequests.ts`, `types/transportRequest.type.ts`, `schemas/transportRequest.schema.ts`, `constants/transportRequest.constants.ts`, `components/requests/*`
- Order containers / cost / billing: `api/transportOrderContainerService.ts`, `TransportOrderContainersTab.tsx`, `TransportOrderCostBillingCards.tsx`
- Trips V5: `api/transportTripService.ts`, `hooks/useTransportTrips.ts`, `types/transportTrip.type.ts`, `constants/transportTrip.constants.ts`, `components/trips/*` (assign / transition / status history)
- POD: `api/transportPodService.ts`, `hooks/useTransportPod.ts`, `components/pod/*`
- Expenses: `api/transportExpenseService.ts`, `hooks/useTransportExpenses.ts`, `components/expenses/*`
- Selects: `TransportCarrierSelect` (alias), `TransportDriverSelect`, `TransportVehicleSelect`, `TransportCarrierSearchSelect`

### معدّلة
- Master data: carriers / drivers / vehicles (types, schemas, forms, lists, details) → `city_id` / `is_active` / string enums
- Orders: list/form/details tabs + price floor + assign POST + cost/billing GET
- Nav / hub / routes / query-keys / dashboard module permissions
- `createTransportService` / `createTransportHooks` — بدون `changeStatus`

### محذوفة (legacy داخل Transport)
- Locations slice (service/hooks/types/schemas/pages/LocationSelect)
- `AssignResponsibleUserDialog`, old `TransportOrderBillingCard`
- Driver/Vehicle status badges, `ParentVehicleSelect`
- مراجع nav/routes لـ `transport-locations`

---

## 3. Master Data status — ✅

| Entity | Status |
|--------|--------|
| Carriers (`city_id`, `is_active`, fields من Postman) | ✅ |
| Drivers (`driver_type` company\|external, `carrier_id`, license/identity, `is_active`) | ✅ |
| Vehicles (`ownership_type`, `carrier_id`, `plate_number`, `plate_type`, `vehicle_type`, `is_active`) | ✅ |
| بدون `TransportDriverStatus` / `TransportVehicleStatus` / `vehicle_category` / `plate_key` / trailer | ✅ |
| Selects: Carrier / Driver / Vehicle (active-only عبر filter list) | ✅ |
| لا `PUT …/status` | ✅ — التفعيل عبر `update({ is_active })` |

---

## 4. Requests status — ✅

| Item | Status |
|------|--------|
| List / Show / Create / Update / Delete | ✅ |
| Accept / Cancel / Convert to Order | ✅ |
| عرض request number, shipment, client, cities, cargo, status | ✅ |
| Create: اختيار shipment عبر `ShipmentSelect` — بدون filter readiness مخترع | ✅ |
| 409/422 + `missing_requirements` في نموذج الإنشاء | ✅ |
| لا إنشاء Order تلقائي إلا عبر convert | ✅ |
| Actions حسب status (`convert` فقط عند `accepted`) | ✅ |
| Routes `/transport/requests` + permissions | ✅ |

---

## 5. Orders status — ✅

| Item | Status |
|------|--------|
| List / Show / Create (من request) / Update / Delete | ✅ |
| Mark Ready / Cancel / Assign (POST fleet) | ✅ |
| `contract_minimum_price` ظاهر + UI floor لـ `customer_price` | ✅ |
| لا Override / لا recalculate snapshot | ✅ |
| لا `billing_status` / `transport_scope` / location ids | ✅ |

---

## 6. Order containers — ✅

| Item | Status |
|------|--------|
| List / Attach / Detach nested API | ✅ |
| اختيار من `shipment_containers` لشحنة الأمر فقط (`ContainerSelect`) | ✅ |
| لا old containers API | ✅ |

---

## 7. Trips — ✅

| Item | Status |
|------|--------|
| List / Show / Create / Update / Delete | ✅ |
| حقول تشغيلية V5 بدون legacy notify/fail/costs | ✅ |

---

## 8. Assignment — ✅

| Item | Status |
|------|--------|
| DriverSelect + VehicleSelect + Assign | ✅ |
| Order assign + Trip assign عبر Endpoints الفعلية فقط | ✅ |
| تعارض 409 يعرضه الـ interceptor / helpers | ✅ |
| لا availability وهمي | ✅ |

---

## 9. Workflow — ✅

| Item | Status |
|------|--------|
| Transition POST بحالة التالية فقط | ✅ |
| زر خطوة تالية (بدون dropdown حر) | ✅ |
| Cancel للحالات غير الطرفية | ✅ |
| Flow: planned→…→completed (+ cancelled) من Postman | ✅ |

---

## 10. Status history — ✅

| Item | Status |
|------|--------|
| `GET …/status-history` read-only timeline | ✅ |
| from/to, changed_by, notes, timestamp | ✅ |
| تحميل عند تبويب السجل فقط (`enabled`) | ✅ |

---

## 11. POD — ✅

| Item | Status |
|------|--------|
| Show / Create / Update | ✅ |
| Signature/Stamp upload-delete FormData | ✅ |
| Generate / Regenerate / Download PDF (blob) | ✅ |
| Statuses: delivered \| partial \| rejected | ✅ |
| Create فقط بعد delivered (أو completed لعرض) | ✅ |
| Lock بعد PDF حسب `editable` / `pdf_generated_at` | ✅ |
| لا photos / لا polymorphic attachments | ✅ |
| Tab lazy داخل Trip Details | ✅ |

---

## 12. Expenses — ✅

| Item | Status |
|------|--------|
| List / Create / Show / Update (PATCH) / Delete | ✅ |
| Approve / Cancel (ليس Reject) | ✅ |
| Fields: expense_type, amount, currency_code, expense_date, status, notes | ✅ |
| Terminal statuses غير قابلة للتعديل في UI | ✅ |
| لا receipt / لا invoice | ✅ |

---

## 13. Cost Summary — ✅

| Item | Status |
|------|--------|
| `GET /transport-orders/{id}/cost-summary` | ✅ |
| Card read-only + Refresh | ✅ |
| لا حساب محلي كمصدر حقيقة | ✅ |
| Permission: `transport-orders.cost-summary` | ✅ |

---

## 14. Billing Readiness — ✅

| Item | Status |
|------|--------|
| `GET /transport-orders/{id}/billing-readiness` | ✅ |
| Ready / Not Ready + missing_requirements + details | ✅ |
| لا evaluate mutation / لا billing_status / لا Generate Invoice | ✅ |
| Permission: `transport-orders.billing-readiness` | ✅ |

---

## 15. Navigation — ✅

```
Transport
- Requests
- Orders
- Trips
- Carriers
- Drivers
- Vehicles
```

- POD / Expenses داخل Trip Details (تبويبات)
- Cost / Billing داخل Order Details (تبويب Costs)
- لا Transport Locations في Sidebar/Routes/Hub

---

## 16. Endpoint mapping

| Area | Endpoint | FE |
|------|----------|-----|
| Carriers/Drivers/Vehicles | CRUD `/transport-{resource}` | ✅ |
| Requests | `/transport-requests` + accept/cancel/convert-to-order | ✅ |
| Orders | CRUD + mark-ready + cancel + assign | ✅ |
| Cost summary | `GET …/cost-summary` | ✅ |
| Billing readiness | `GET …/billing-readiness` | ✅ |
| Order containers | nested containers list/attach/detach | ✅ |
| Trips | CRUD + assign + transition + cancel + status-history | ✅ |
| POD | nested pod + signature/stamp + generate/regenerate/download | ✅ |
| Expenses | nested expenses + approve/cancel | ✅ |

---

## 17. Permissions mapping (Postman)

| Resource | Permissions |
|----------|-------------|
| Carriers | `transport-carriers.*` |
| Drivers | `transport-drivers.*` |
| Vehicles | `transport-vehicles.*` |
| Requests | `transport-requests.index/store/show/update/destroy/accept/cancel/convert` |
| Orders | `transport-orders.*` + `.cost-summary` + `.billing-readiness` + `.assign` + `.cancel` |
| Containers | `transport-order-containers.index/store/destroy` |
| Trips | `transport-trips.*` + `.assign` + `.transition` + `.cancel` |
| Status logs | `transport-trip-status-logs.index` |
| POD | `transport-pod.show/store/update/generate/download` |
| Expenses | `transport-expenses.*` + `.approve` + `.cancel` |

مطبّق عبر: `ProtectedRoute` + `Can` + Sidebar filter + Hub cards.

---

## 18. Legacy cleanup (Transport فقط)

أُزيل الاعتماد النشط على:
- `transport_locations`
- notify-driver / vehicle / driver-notified
- old trip action endpoints / timeline / update-trip-costs
- billing-summary / evaluate-billing-readiness
- pod/photos
- billing_status / transport_scope / location ids
- old Driver/Vehicle status enums / vehicle_category / plate_key / trailer parent

ملاحظة: مفتاح `transportLocationKeys` قد يبقى في `query-keys.ts` كبقايا غير مستخدمة — غير موصول بالمسارات.

---

## 19. Backend blockers

| # | Item | Impact |
|---|------|--------|
| 1 | لا endpoint موثّق لفلترة الشحنات «جاهزة للنقل» فقط | FE يختار shipment عام؛ Backend يتحقق ويعيد 409/422 + missing_requirements — **مقبول حسب المواصفات** |
| 2 | لا ContractSelect مخصص بفلتر client | Convert/Create يستخدم قائمة العقود العامة — **غير blocker** |
| 3 | شكل `details` في billing-readiness مرن (`Record`) | FE يعرض المفاتيح/القيم كما هي | 

لا يوجد blocker يمنع إكمال الفلو التشغيلي.

---

## 20. Typecheck

```
npx tsc --noEmit → exit 0 ✅
```

---

## 21. Tests

لا توجد `*.test.*` / `*.spec.*` داخل `src/features/transport`.  
**N/A** — لم تُنشأ suite كبيرة.

---

## 22. Build

```
npm run build → tsc && vite build → ✓ built successfully
```

لا أعطال خارج Transport تطلب إصلاحًا إضافيًا.

---

## 23. git diff --stat

Transport-scoped (تقريبي للمعدّل + الجديد):

```
src/features/transport/** + routes/nav/query-keys/dashboard modules
~56 tracked files changed in transport-related paths (+1705 / -3353)
+ untracked: requests/, trips/, pod/, expenses/, transportRequest*, transportTrip*, order containers, cost/billing cards, …
Branch cumulative (أوسع من Transport فقط): 135+ files changed
```

Backend لم يُعدَّل.

---

## 24. هل Transport Frontend V5 مكتمل؟

**نعم — مكتمل** ضمن شروط الإغلاق:

- Master Data متوافقة ✅  
- Requests / Orders / Containers ✅  
- Price Floor ظاهر ومحترم في UI ✅  
- Trips + Assignment + Workflow + Status History ✅  
- POD + PDF ✅  
- Expenses ✅  
- Cost Summary ✅  
- Billing Readiness ✅ (read-only evaluation)  
- لا Locations / Notifications / Billing Status / Finance Invoice / endpoints مفترضة ✅  
- Typecheck + Build ✅  
- Backend لم يُعدَّل ✅  

---

*End of report.*

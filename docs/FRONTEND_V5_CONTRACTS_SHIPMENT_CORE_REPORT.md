# Frontend V5 Contracts + Shipment Core Report

> Logistics Flow ERP — Contracts + Shipment Core alignment with Backend V5  
> Date: 2026-08-06  
> Scope: Client Contracts, Clearance Rates, Transport Rates, Contract Documents, Shipments, Shipment Containers, Apply Contract Clearance Price only.

---

## 1. الملفات التي تمت قراءتها فعليًا

### Docs / API reference
- `docs/FRONTEND_V5_FOUNDATION_AUDIT_REPORT.md`
- `docs/FRONTEND_V5_OPERATIONAL_MASTER_DATA_REPORT.md`
- `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` — أقسام:
  - Contracts (Client Contracts / Clearance Rates / Transport Rates / Documents)
  - Logistics → Shipments (incl. Apply/Get Contract Price)
  - Logistics → Containers (nested under Shipment)

### Backend V5 (مرجع شكل الحقول فقط)
- `ContractResource`, `ContractValidationRules`, Store/Update Contract Requests
- `ContractClearanceRateResource` + ValidationRules (`base_price`, `additional_container_price`)
- `ContractTransportRateResource` + ValidationRules
- `ContractDocumentResource`, `StoreContractDocumentRequest` (file max 20480 KB; **لا** `document_type_id`)
- `ShipmentResource`, `ShipmentValidationRules`, Store/Update Shipment Requests
- `ContainerResource`, Store/Update Container Requests (`shipment_containers`)
- `ShipmentContractPriceResource`, `ApplyContractPriceRequest`
- Enums: `ContractStatus`, `CargoCategory`, `CargoForm`, `OperationType`, `ShipmentMode`, `ShipmentStage`, `ShipmentLifecycleStatus`, `ContainerStatus`, `ContractDocumentStatus`, `BayanStatus`
- Repositories: `ContractRepository`, `ShipmentRepository`, `ContractClearanceRateRepository` (list filters = search/sort/pagination فقط)

### Frontend pattern reference
- `src/features/ports/**` (List/Form/hooks/service)
- `src/features/clients/**` (CRUD pattern)

### Frontend in-scope (قبل/أثناء)
- `src/features/shipments/**` (legacy types/forms/list/detail/containers)
- Selects: Port/Terminal/ShippingLine/FreightForwarder/Agent/Supplier/City/DocumentType
- `AppRoutes.tsx`, `moduleNavigation.ts`, `query-keys.ts`, `apiConfig.ts`, `Can`, permissions helpers

---

## 2. الملفات الجديدة / المعدّلة / المحذوفة

### جديدة
- `src/features/contracts/**` (types, schemas, api, hooks, utils, list/form/detail, rates, documents)
- `src/features/clients/components/ClientSelect.tsx`
- `src/features/client-branches/components/SubClientSelect.tsx`
- `src/features/shipments/api/shipmentService.ts`
- `src/features/shipments/api/shipmentContainerService.ts`
- `src/features/shipments/api/shipmentContractPriceService.ts`
- `src/features/shipments/hooks/useShipmentContractPrice.ts`
- `src/features/shipments/components/ApplyContractPriceCard.tsx`
- `src/features/shipments/utils/shipmentLabels.ts`
- `src/features/shipments/utils/shipmentPayload.ts`
- `src/hooks/useDebouncedValue.ts`
- `docs/FRONTEND_V5_CONTRACTS_SHIPMENT_CORE_REPORT.md`

### معدّلة
- Shipments types/schemas/hooks/apis/list/form/detail/containers
- `AppRoutes.tsx` (contracts + shipment permission guards)
- `moduleNavigation.ts` (العقود + shipments.index)
- `query-keys.ts`, `apiConfig.ts`
- Minimal build fixes: `TransactionBadge`, `RecentShipments`, `containerSync`, `statusLogSync`, `ShipmentStatsCards`, `useShipmentColumns`

### محذوفة
- لا حذف ملفات؛ أُزيلت حقول/افتراضات legacy داخل Shipment Core فقط. تبويبات Clearance/Updates/… أصبحت مُعطّلة في التفاصيل دون بناء بيانات وهمية.

---

## 3. Contracts list/form/detail status

| Area | Status |
|------|--------|
| List `GET /contracts` | ✅ search + pagination + sort |
| Show `GET /contracts/{id}` | ✅ + tabs |
| Create/Update/Delete | ✅ |
| Fields | ✅ `client_id`, `contract_number`, dates, `status`, `payment_terms_days`, `notes` |
| لا currency / representative / vehicle / yard | ✅ |
| Permissions + Route Guards | ✅ `contracts.*` |
| Detail tabs | ✅ Overview / Clearance / Transport / Documents |

---

## 4. Clearance rates status

| Area | Status |
|------|--------|
| Nested CRUD تحت العقد | ✅ |
| Fields | ✅ `cargo_category`, `base_price`, `additional_container_price`, `is_active` |
| عرض سعر أول حاوية / إضافي / نوع حمولة | ✅ (`base_price` هو اسم Backend الفعلي) |
| Permissions | ✅ `contract-clearance-rates.*` |

---

## 5. Transport rates status

| Area | Status |
|------|--------|
| Nested CRUD | ✅ |
| Fields | ✅ `from_city_id`, `to_city_id`, `cargo_category`, `price`, `is_active` |
| CitySelect | ✅ |
| لا vehicle/size/currency/override | ✅ |
| Permissions | ✅ `contract-transport-rates.*` |

---

## 6. Contract documents status

| Area | Status |
|------|--------|
| List / Upload (FormData) / Show-download / Delete | ✅ |
| Update status only | ✅ |
| Validation | ✅ max 20MB من `StoreContractDocumentRequest` |
| `document_type_id` | ❌ غير موجود في Backend — لم يُستخدم DocumentTypeSelect |
| لا polymorphic `/attachments` | ✅ |

---

## 7. Shipment list status

| Area | Status |
|------|--------|
| `GET /shipments` | ✅ |
| Pagination / Search debounce / Sort | ✅ |
| Loading / Empty / Error | ✅ |
| Permissions | ✅ `shipments.index` |
| Client/Sub-client/Stage/Port dedicated filters | ❌ **غير موجودة في Backend Repository** — لم تُختلق |

---

## 8. Shipment create/update status

| Area | Status |
|------|--------|
| Store/Update مطابقة V5 string enums | ✅ |
| Selects (Client/SubClient/Port/Terminal/ShippingLine/FF/Agent + Supplier) | ✅ |
| Client change clears SubClient | ✅ |
| Port change clears Terminal | ✅ |
| IDs only / empty → null | ✅ |
| 422 field errors / disable while saving | ✅ |
| لا إرسال current_stage / lifecycle / follow-up | ✅ |
| Bayan fields على Store فقط (ليست Clearance Workflow UI) | ✅ اختيارية |

---

## 9. Shipment details status

| Area | Status |
|------|--------|
| Core info + parties + weights + stage + contract snapshot | ✅ |
| Containers tab | ✅ |
| Contract pricing tab | ✅ |
| Clearance / Updates / Delivery / Charges / Transport tabs | ✅ disabled placeholders فقط |

---

## 10. Shipment containers status

| Area | Status |
|------|--------|
| Nested `/shipments/{id}/containers` | ✅ |
| Fields | ✅ number/size/type/seal/gross_weight/current_status… |
| Unique container_number → 422/409 surfaced | ✅ via API errors |
| Types باسم `shipment_containers` / `ShipmentContainer` | ✅ |
| لا return/extension workflow | ✅ |
| Permissions | ✅ `containers.*` (اسم Postman الفعلي) |

---

## 11. Contract clearance pricing status

| Area | Status |
|------|--------|
| `POST /shipments/{id}/apply-contract-price` | ✅ |
| `GET /shipments/{id}/contract-price` | ✅ |
| Snapshot display (base/additional/count/total/applied_at) | ✅ |
| Optional `client_contract_id` | ✅ |
| لا Price Override / لا Transport Price | ✅ |
| Refetch shipment + price بعد Apply | ✅ |
| Permissions | ✅ `shipment-contract-prices.apply` / `.show` |

---

## 12. Endpoint mapping

| Area | Endpoint | Method | FE | Permission |
|------|----------|--------|----|------------|
| Contracts | `/contracts` | GET/POST | ✅ | `contracts.index/store` |
| Contracts | `/contracts/{id}` | GET/PUT/DELETE | ✅ | show/update/destroy |
| Clearance Rates | `/contracts/{id}/clearance-rates` | * | ✅ | `contract-clearance-rates.*` |
| Transport Rates | `/contracts/{id}/transport-rates` | * | ✅ | `contract-transport-rates.*` |
| Documents | `/contracts/{id}/documents` | * | ✅ | `contract-documents.*` |
| Shipments | `/shipments` | GET/POST | ✅ | `shipments.index/store` |
| Shipments | `/shipments/{id}` | GET/PUT/DELETE | ✅ | show/update/destroy |
| Containers | `/shipments/{id}/containers` | * | ✅ | `containers.*` |
| Apply price | `/shipments/{id}/apply-contract-price` | POST | ✅ | `shipment-contract-prices.apply` |
| Get price | `/shipments/{id}/contract-price` | GET | ✅ | `shipment-contract-prices.show` |

---

## 13. Permissions mapping

| Resource | Names (actual Postman/Backend) |
|----------|--------------------------------|
| Contracts | `contracts.index/show/store/update/destroy` |
| Clearance rates | `contract-clearance-rates.*` |
| Transport rates | `contract-transport-rates.*` |
| Documents | `contract-documents.*` |
| Shipments | `shipments.*` |
| Containers | `containers.*` (**ليس** `shipment-containers.*`) |
| Contract prices | `shipment-contract-prices.apply`, `shipment-contract-prices.show` |

التطبيق: Route Guards + Sidebar `permission` + `<Can>` على الأزرار.

> ملاحظة: مواصفات المرحلة ذكرت `client-contracts.*` / `shipment-containers.*` — الأسماء الفعلية من Postman مختلفة واتُبعت.

---

## 14. Legacy dependencies removed (داخل النطاق)

- Numeric `transaction_type` / `cargo_type` / `shipment_type` / workflow status enums من Shipment Core UI
- `client_code` داخل nested client → `code`
- Lookups: shipment-statuses / clearance-statuses / vessel-statuses من نموذج الإنشاء
- Multi-step form + inline containers/attachments على Create
- Polymorphic attachment API من مسار العقد
- Old container fields (`goods_type`, `weight_kg`, `vehicle_info`, numeric status) من Containers UI
- Unsupported list filters المختلقة سابقًا

---

## 15. Legacy dependencies خارج النطاق (لم تُطوَّر)

- Clearance Workflow / Stage transfer / Assignments
- Shipment Updates / Daily Updates
- Delivery / Charges / Payment Requests
- Transport / POD / Expenses / Billing / Yard
- Attachment Names / polymorphic attachments pages
- ملفات status-logs / shipment-attachments legacy بقيت للـ compile فقط

---

## 16. Backend mismatches / blockers

1. **لا فلاتر مخصصة لـ Shipments list** (`client_id`, `sub_client_id`, `current_stage`, `port_of_entry_id`, date range) في `ShipmentRepository` — فقط `search`/`sort`/`per_page`.  
   → FE لم يختلق فلاتر؛ البحث يغطي أسماء العلاقات.
2. **لا فلتر `client_id` على Contracts list** — اختيار العقد عند Apply يصفّي محليًا من صفحة نتائج كبيرة.
3. **Clearance rate field name** = `base_price` (ليس `first_container_price`) — عُرض كـ «سعر أول حاوية / الأساسي».
4. **Contract documents** لا تدعم `document_type_id` ولا قيود امتداد في Request (فقط `max:20480`).
5. **Permissions naming** في مواصفات المرحلة (`client-contracts.*`, `shipment-containers.*`) تختلف عن Postman الفعلي.
6. فجوات Master Data السابقة (Ports Request/Resource) ما زالت كما في تقرير Operational Master Data — لم تُلمَس هنا.

---

## 17. Typecheck result

```
npx tsc --noEmit
→ exit 0 (نجاح)
```

---

## 18. Targeted tests result

لا توجد `*.test.*` / `*.spec.*` للعقود أو الشحنات.  
**N/A — لا tests مستهدفة للتشغيل.**

---

## 19. Build result

```
npm run build
→ tsc && vite build
→ ✓ built successfully
```

تحذيرات موجودة مسبقًا: chunk > 500KB، ineffective dynamic import لـ sonner.

---

## 20. git diff --stat (نطاق هذه المرحلة)

Tracked changes (تقريبي على ملفات الشحنات + routes/nav/keys + badge/dashboard):

```
26 files changed, ~2260 insertions(+), ~2518 deletions(-)
```

+ مجلد جديد غير متتبّع:

```
src/features/contracts/**
src/features/clients/components/ClientSelect.tsx
src/features/client-branches/components/SubClientSelect.tsx
src/features/shipments/api/shipmentService.ts
src/features/shipments/api/shipmentContainerService.ts
src/features/shipments/api/shipmentContractPriceService.ts
src/features/shipments/components/ApplyContractPriceCard.tsx
src/features/shipments/hooks/useShipmentContractPrice.ts
src/features/shipments/utils/shipmentLabels.ts
src/features/shipments/utils/shipmentPayload.ts
src/hooks/useDebouncedValue.ts
docs/FRONTEND_V5_CONTRACTS_SHIPMENT_CORE_REPORT.md
```

---

## 21. هل Shipment Core جاهز لبدء Clearance Workflow؟

**نعم — جاهز للبدء** ضمن شروط الإغلاق:

- Contracts CRUD + rates + documents ✅
- Shipment List/Create/Update/Details (Core) ✅
- Shipment Containers ✅
- Apply Contract Clearance Price ✅
- Permissions + Route Guards ✅
- لا Endpoint مفترض / لا Price Override / لا Clearance Workflow مُنفَّذ ✅
- Typecheck + Build ✅
- Backend لم يُعدَّل ✅

**تحفظات قبل Clearance Workflow:** إضافة فلاتر list على Backend إن لزم تشغيليًا؛ والاعتماد على Snapshot السعر فقط كما هو مطبق.

---

*End of report.*

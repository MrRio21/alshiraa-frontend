# Frontend V5 Clearance Workflow Report

> Logistics Flow ERP — Shipment Details operational workflow (Clearance → Ready for Transport)  
> Date: 2026-08-07  
> Scope: Stage, Assignment, Clearance, Requirements, Documents, Updates, Delivery, Charges, Payment Requests, Transport Readiness, Closure Checks (read-only in early stages). **No Transport Request / POD / Expenses / Billing / Yard.**

---

## 1. الملفات التي تمت قراءتها فعليًا

### Docs / API
- `docs/FRONTEND_V5_CONTRACTS_SHIPMENT_CORE_REPORT.md`
- `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` — أقسام Logistics:
  - Shipment Workflow (Stage / Assignment)
  - Clearance
  - Stage Requirements Catalog + Document Requirements
  - Shipment Documents
  - Shipment Updates
  - Delivery Details / Delivery Orders
  - Charges & Payment Requests
  - Transport Readiness / Closure Checks

### Backend Resources (مرجع حقول فقط — لم يُعدَّل Backend)
- `ShipmentClearanceResource`, `ShipmentStageLogResource`, `ShipmentAssignmentLogResource`
- `ShipmentDocumentRequirementResource`, `ShipmentDocumentResource`
- `ShipmentUpdateResource`, `ShipmentDeliveryDetailResource`, `ShipmentDeliveryOrderResource`
- `ShipmentChargeResource`, `PaymentRequestResource`
- `ShipmentTransportReadinessService`, `ShipmentClosureCheckResource`

### Frontend in-scope
- `src/features/shipments/components/ShipmentDetailPage.tsx` (قبل التعديل)
- `src/features/shipments/types/shipment.type.ts`, `shipmentService.ts`, `useShipments.ts`
- `src/routes/AppRoutes.tsx`, `moduleNavigation.ts`, `query-keys.ts`, `Can.tsx`
- Selects: `DocumentTypeSelect`, `ChargeTypeSelect`, `CitySelect`, `AgentSelect`
- `src/features/contracts/components/ContractDocumentsSection.tsx` (نمط رفع FormData)
- `src/features/users/hooks/useUsers.ts`

---

## 2. الملفات الجديدة / المعدّلة / المحذوفة

### جديدة (Clearance Workflow)
- `src/features/shipments/types/clearanceWorkflow.type.ts`
- `src/features/shipments/api/clearanceWorkflowServices.ts`
- `src/features/shipments/hooks/useClearanceWorkflow.ts`
- `src/features/shipments/utils/clearanceWorkflowLabels.ts`
- `src/features/shipments/components/shared/EmployeeUserSelect.tsx`
- `src/features/shipments/components/workflow/ShipmentStageSection.tsx`
- `src/features/shipments/components/workflow/ShipmentAssignmentSection.tsx`
- `src/features/shipments/components/workflow/ShipmentClearanceTab.tsx`
- `src/features/shipments/components/workflow/ShipmentRequirementsTab.tsx`
- `src/features/shipments/components/workflow/ShipmentDocumentsTab.tsx`
- `src/features/shipments/components/workflow/ShipmentUpdatesTab.tsx`
- `src/features/shipments/components/workflow/ShipmentDeliveryTab.tsx`
- `src/features/shipments/components/workflow/ShipmentChargesTab.tsx`
- `src/features/shipments/components/workflow/TransportReadinessCard.tsx`
- `src/features/shipments/components/workflow/ShipmentClosureChecksSection.tsx`
- `src/features/shipment-update-statuses/components/ShipmentUpdateStatusSelect.tsx`
- `docs/FRONTEND_V5_CLEARANCE_WORKFLOW_REPORT.md`

### معدّلة
- `src/features/shipments/components/ShipmentDetailPage.tsx` — تبويبات تشغيلية + lazy mount
- `src/lib/query-keys.ts` — مفاتيح workflow تحت shipment id

### محذوفة
- لا حذف ملفات؛ تبويبات placeholder أُزيل تعطيلها واستُبدلت بـ UI فعلي

---

## 3. Stage UI — ✅

| Item | Status |
|------|--------|
| Current stage badge (header + section) | ✅ |
| `POST /shipments/{id}/transfer-stage` | ✅ |
| Stage history `GET .../stage-history` | ✅ |
| Override checkbox (`shipment-stages.override-requirements`) | ✅ |
| Business errors `missing_requirements` surfaced | ✅ |
| No local stage mutation before API success | ✅ |
| Permissions | ✅ `shipment-stages.transfer`, `.index`, `.override-requirements` |

---

## 4. Assignment UI — ✅

| Item | Status |
|------|--------|
| Current assignee + client follow-up officer | ✅ |
| `POST .../assign` with `user_id`, `assignment_type` | ✅ |
| Employee user picker via `GET /users?user_type=employee` | ✅ |
| Assignment history `GET .../assignment-history` | ✅ |
| Permissions | ✅ `shipment-assignments.store`, `.index` |

---

## 5. Clearance / Bayan UI — ✅

| Item | Status |
|------|--------|
| `GET/POST/PUT .../clearance` | ✅ |
| Fields: bayan_number, bayan_status (preliminary/final), bayan_date, fasah_status, customs_payment_status, inspection_*, customs_released_at, last_checked_at | ✅ |
| Single bayan record per shipment | ✅ |
| 409 on duplicate create handled globally | ✅ |
| Permissions | ✅ `shipment-clearances.show/store/update` |

---

## 6. Requirements — ✅ (Document Requirements)

| Item | Status |
|------|--------|
| List/create/update/delete document requirements | ✅ |
| Fields: document type, is_required, status, reviewed_at, notes | ✅ |
| Status values from Backend: missing/uploaded/reviewed/not_required | ✅ |
| Transport readiness impact via Backend evaluator | ✅ |
| Permissions | ✅ `shipment-document-requirements.*` |

> **ملاحظة:** لا يوجد endpoint `shipment-clearance-requirements` مع mark complete/reopen في Postman V5. المتطلبات التشغيلية الفعلية = `shipment-document-requirements` + تقييم `transport-readiness`.

---

## 7. Documents — ✅

| Item | Status |
|------|--------|
| List/upload/update/delete nested documents | ✅ |
| FormData upload, max 20MB | ✅ |
| DocumentTypeSelect | ✅ |
| View/download via `file_url` | ✅ |
| `is_client_visible` toggle | ✅ |
| Permissions | ✅ `documents.index/store/show/update/destroy` |

---

## 8. Shipment Updates — ✅

| Item | Status |
|------|--------|
| List `GET .../updates` | ✅ |
| Create `POST .../updates` | ✅ |
| Update `PUT /shipment-updates/{id}` | ✅ |
| No delete (Backend historical log) | ✅ respected |
| ShipmentUpdateStatusSelect | ✅ |
| No daily-updates / shares | ✅ |
| Permissions | ✅ `shipment-updates.*` |

---

## 9. Delivery Details — ✅

| Item | Status |
|------|--------|
| Show/create/update singleton delivery-details | ✅ |
| delivery_city_id, recipient_phone (required), recipient_name, location_url, pickup_city, notes | ✅ |
| CitySelect | ✅ |
| No maps/GPS UI | ✅ |
| Permissions | ✅ `shipment-delivery-details.*` |

---

## 10. Delivery Orders — ✅

| Item | Status |
|------|--------|
| List/create/update/delete | ✅ |
| DO number, agent, status enum, linked_at display | ✅ |
| AgentSelect | ✅ |
| Permissions | ✅ `shipment-delivery-orders.*` |

---

## 11. Charges — ✅

| Item | Status |
|------|--------|
| Nested CRUD | ✅ |
| ChargeTypeSelect, amount, payment_responsibility, payment_status | ✅ |
| Mark paid via update `payment_status=paid` | ✅ |
| No Finance/VAT | ✅ |
| Permissions | ✅ `shipment-charges.*` |

---

## 12. Payment Requests — ✅

| Item | Status |
|------|--------|
| List via `GET /payment-requests?shipment_id=` (Repository filter — undocumented in Postman) | ✅ |
| Create nested `POST .../payment-requests` | ✅ |
| Update status (incl. paid) | ✅ |
| Permissions | ✅ `payment-requests.*` |

---

## 13. Transport Readiness — ✅

| Item | Status |
|------|--------|
| `GET .../transport-readiness` | ✅ |
| ready / missing_requirements / details from Backend only | ✅ |
| Refresh button (refetch) | ✅ |
| Ready → "Ready for Transport" message only | ✅ |
| No Transport Request creation | ✅ |
| Permissions | ✅ `shipment-transport-readiness.show` |

---

## 14. Closure checks status — ✅ (read-only in clearance phase)

| Item | Status |
|------|--------|
| `GET .../closure-checks` when exists | ✅ |
| Read-only display during operation/entry/follow_up/transport | ✅ |
| No final finance closure from this page | ✅ |
| Permissions | ✅ `shipment-closure-checks.show` |

---

## 15. Endpoint mapping

| Area | Endpoint | FE |
|------|----------|-----|
| Transfer stage | `POST /shipments/{id}/transfer-stage` | ✅ |
| Stage history | `GET /shipments/{id}/stage-history` | ✅ |
| Assign | `POST /shipments/{id}/assign` | ✅ |
| Assignment history | `GET /shipments/{id}/assignment-history` | ✅ |
| Clearance | `GET/POST/PUT /shipments/{id}/clearance` | ✅ |
| Document requirements | `/shipments/{id}/document-requirements` | ✅ |
| Documents | `/shipments/{id}/documents` | ✅ |
| Updates | `/shipments/{id}/updates`, `/shipment-updates/{id}` | ✅ |
| Delivery details | `/shipments/{id}/delivery-details` | ✅ |
| Delivery orders | `/shipments/{id}/delivery-orders` | ✅ |
| Charges | `/shipments/{id}/charges` | ✅ |
| Payment requests | `/payment-requests`, `/shipments/{id}/payment-requests` | ✅ |
| Transport readiness | `GET /shipments/{id}/transport-readiness` | ✅ |
| Closure checks | `GET /shipments/{id}/closure-checks` | ✅ read-only |

---

## 16. Permissions mapping (Postman actual)

| Resource | Permission names |
|----------|------------------|
| Stages | `shipment-stages.transfer`, `.index`, `.override-requirements` |
| Assignments | `shipment-assignments.store`, `.index` |
| Clearance | `shipment-clearances.show`, `.store`, `.update` |
| Doc requirements | `shipment-document-requirements.*` |
| Documents | `documents.*` |
| Updates | `shipment-updates.*` |
| Delivery | `shipment-delivery-details.*`, `shipment-delivery-orders.*` |
| Charges | `shipment-charges.*` |
| Payments | `payment-requests.*` |
| Readiness | `shipment-transport-readiness.show` |
| Closure | `shipment-closure-checks.show` |

---

## 17. Legacy cleanup (shipment detail scope)

- Disabled placeholder tabs → active V5 workflow tabs
- No daily-updates / daily-update-shares / status-logs UI on detail page
- No polymorphic shipment attachments on detail page
- Shipment Updates replace legacy daily updates pattern
- Legacy files (`ShipmentAttachmentsTab`, `ShipmentStatusLogsTab`) remain in repo for compile/out-of-scope but **not wired** in ShipmentDetailPage

---

## 18. Backend blockers / mismatches

1. **Clearance Requirements API name:** مو spec ذكر `shipment-clearance-requirements` مع mark complete/reopen — Backend V5 يستخدم `shipment-document-requirements` (status missing/uploaded/reviewed) + `transport-readiness` evaluator. **FE طبّق API الفعلي.**
2. **`payment-requests` list filter `shipment_id`:** موجود في `PaymentRequestRepository` لكن **غير موثّق في Postman** — FE يستخدمه.
3. **Permissions naming:** `shipment-clearances.*` (جمع) وليس `shipment-clearance.*` — اتُبع Postman.
4. **Documents permissions:** `documents.*` وليس `shipment-documents.*`.
5. **Shipment updates:** لا delete endpoint — FE لا يعرض حذف.
6. **Closure checks update:** UI read-only في مراحل Clearance — التحديث الكامل لاحقاً بعد Transport.

---

## 19. Typecheck

```
npx tsc --noEmit → exit 0 ✅
```

---

## 20. Tests

لا توجد `*.test.*` / `*.spec.*` لـ shipment/clearance في Frontend.  
**N/A**

---

## 21. Build

```
npm run build → tsc && vite build → ✓ built successfully
```

---

## 22. git diff --stat (branch cumulative)

```
86 files changed, ~3893 insertions(+), ~4617 deletions(-)
```

+ untracked جديد لهذه المرحلة: `src/features/shipments/components/workflow/**`, `clearanceWorkflow*`, `docs/FRONTEND_V5_CLEARANCE_WORKFLOW_REPORT.md`

---

## 23. هل Clearance Workflow جاهز للربط مع Transport Frontend?

**نعم — جاهز** ضمن شروط الإغلاق:

- Stage transfer + history ✅
- Assignment ✅
- Clearance/Bayan ✅
- Document requirements ✅
- Documents ✅
- Shipment Updates ✅
- Delivery details + orders ✅
- Charges + payment requests ✅
- Transport Readiness (Backend-only evaluation) ✅
- لا Transport Request من هذه الصفحة ✅
- Typecheck + Build ✅
- Backend لم يُعدَّل ✅

**الخطوة التالية لـ Transport Frontend:** استهلاك `ready=true` + stage `transport` transfer فقط؛ إنشاء `transport-orders` من module Transport المنفصل.

---

*End of report.*

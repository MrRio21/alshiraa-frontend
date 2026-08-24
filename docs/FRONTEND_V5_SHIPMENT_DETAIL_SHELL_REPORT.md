# Frontend V5 — Shipment Detail Shell and Operation Actions Report

**Date:** 2026-08-15  
**Scope:** Shipment Detail page structure, workflow presentation, Operation-stage actions, Operation → Entry transfer  
**Backend modified:** NO  
**Shipment List / filters modified:** NO  
**My Shipments started:** NO  
**Entry / Customer Service / Accounts / Transport business logic rebuilt:** NO  
**Transport Order / Trip auto-created:** NO

---

## A. Final Header

The Detail header now answers the operational questions in one compact RTL block:

| Element | Source | Presentation |
|---|---|---|
| `transaction_number` | ShipmentResource | Primary title (mono) |
| Client | nested `client` | Always |
| Sub-client | nested `sub_client` | Only when `sub_client_id` is present |
| `bl_number` | ShipmentResource | Shown; empty → `—` |
| `current_stage` | ShipmentResource | **Primary badge** (colored) |
| Responsible department | presentation map of `current_stage` | العمليات / الإدخال / خدمة العملاء / النقل; later stages use the translated stage |
| `current_assignee` | nested `current_assignee` | Name, or «لا يوجد مسؤول معيّن» |
| `lifecycle_status` | ShipmentResource | Muted secondary: «دورة الحياة: …» |
| Next required action | derived from stage | Short Arabic summary |
| Back | `/shipments` | «العودة إلى الشحنات» |
| Edit | `/shipments/:id/edit` | «تعديل بيانات الشحنة» — only when `current_stage === operation` **and** `shipments.update` |
| Daily Update | `/daily-updates` | Existing link, gated by `daily-updates.index` |

`shipment_status_id` is not displayed. It is not sent or edited from Detail.

Stage badge labels on Detail use the department-style names (العمليات, الإدخال, خدمة العملاء, النقل). List-page `STAGE_LABELS` were **not** changed.

---

## B. Workflow Strip

Non-clickable strip on Overview:

**العمليات → الإدخال → خدمة العملاء → النقل**

- Completed steps: green + check
- Current step: navy highlight + current assignee
- Upcoming steps: muted
- Not the Create Shipment stepper
- `current_stage` is never written locally

If the Shipment is already beyond Transport (`yard` / `closure` / `closed`):

- Operation through Transport render as completed
- Actual later stage is shown separately

Cancelled shipments show a cancellation banner; the strip is not treated as a completed Transport flow.

After a successful Backend transfer, `useTransferShipmentStage` already:

- refetches Shipment Detail
- invalidates Shipment List cache
- refetches stage history
- refetches assignment history
- refetches transport readiness

The UI then renders the stage returned by Backend.

---

## C. Final Tabs

Eight approved tabs:

1. نظرة عامة  
2. بيانات الشحنة  
3. الحاويات والمستندات  
4. التخليص والبيان  
5. التسليم  
6. الرسوم والمدفوعات  
7. جاهزية النقل  
8. السجل  

### Old tab → new location

| Old tab | Where the content went |
|---|---|
| تفاصيل الشحنة (header + summary cards) | Header + نظرة عامة + بيانات الشحنة |
| تفاصيل الشحنة → generic «الحالات» card (`shipment_status_id` + mixed statuses) | **Removed as a combined card.** Stage stays in header. Lifecycle is secondary. Clearance/Vessel/Bayan moved to التخليص والبيان. `shipment_status_id` hidden. |
| تفاصيل الشحنة → ShipmentStageSection (transfer + history) | Operation → Entry moved to Overview next-action card. Remaining non-Operation transfer UI preserved in السجل. Stage history in السجل. |
| تفاصيل الشحنة → ShipmentAssignmentSection | Current assignee on header/Overview. Reassign form + assignment history in السجل. |
| الحاويات | الحاويات والمستندات → section «الحاويات» |
| المستندات | الحاويات والمستندات → section «المستندات» |
| التخليص | التخليص والبيان (Bayan display + statuses + existing clearance record) |
| التسليم | التسليم (unchanged component) |
| الرسوم والدفع | الرسوم والمدفوعات (unchanged component) |
| جاهزية النقل | جاهزية النقل (readiness + closure checks) |
| التحديثات | السجل — renamed «سجل تحديثات الشحنة». Daily Update form is **not** embedded. Link remains in header and التخليص والبيان. |
| سعر العقد | نظرة عامة (`ApplyContractPriceCard`) |
| المتطلبات | جاهزية النقل (`ShipmentRequirementsTab`) — moved, not deleted. Affects readiness; business logic unchanged. |

No working nested CRUD was removed.

---

## D. Status Separation

Kept separate:

| Status | Where it appears |
|---|---|
| `current_stage` | Header primary badge + workflow strip |
| `lifecycle_status` | Header muted secondary only |
| Responsible department | Header + Overview (presentation map only, not authorization) |
| Clearance Status | التخليص والبيان only |
| Vessel Status | التخليص والبيان only |
| Bayan | Overview summary + التخليص والبيان |
| Transport Readiness | جاهزية النقل only |
| `shipment_status_id` | Hidden everywhere on Detail |

There is no generic «حالة الشحنة» card combining these values. Ready for Clearance is not treated as Cleared. Cleared is not required for Transport Readiness (existing readiness copy preserved).

---

## E. Operation Actions

When `current_stage === operation` and actual permissions allow:

- «تعديل بيانات الشحنة» navigates to the existing Operation Edit wizard
- Container add/edit/remove (`containers.store` / `update` / `destroy`)
- Optional document upload/manage (`documents.store` / `update` / `destroy` / `show`)

After leaving Operation:

- Master fields are read-only on Detail
- Edit wizard action is hidden
- Container add/edit/delete controls are hidden
- Document actions continue according to existing Backend permissions (no extra frontend stage lock)
- Admin role is not used as a substitute for API permissions

---

## F. Bayan Display

Bayan is always visible on Overview and التخليص والبيان.

- Empty: «لم تتم إضافة رقم البيان بعد»
- During Operation: «تتم إضافة رقم البيان بواسطة قسم الإدخال بعد تحويل الشحنة.»
- Operation cannot edit Bayan
- Bayan is not added to an Operation Update payload from this page
- Existing clearance edit form is preserved for **post-Operation** stages only (not rebuilt as the Entry phase)

---

## G. Containers and Documents

### Containers

- Shown when `cargo_form === 'container'`
- Non-container: «غير منطبق» — no empty edit controls, no list fetch
- During Operation + permission: add / edit / remove
- After Operation: read-only
- Operation UI does **not** restore `driver_id`, `vehicle_info`, `from_city`, `to_city`, `temperature`, `goods_type`, old `cargo_type`, or free-days fields as editable Operation controls

### Documents

- Optional; empty state: «لا مستندات — المستندات اختيارية لهذه الشحنة»
- Upload/manage uses existing `documents.*` permissions
- No stage-only lock after Operation
- Replacement uploads the **new** file first, then deletes the old one only after upload success. If upload fails, the old document remains.

**Replacement gap:** there is no dedicated replace endpoint. If Backend uniqueness on `(shipment, document_type)` rejects a second upload of the same type, replacement cannot complete without delete-first, which this UI refuses to do. The old file is kept and the Backend validation message is shown. If upload succeeds but delete then fails, both files can remain until cleaned up.

---

## H. Operation → Entry Transfer

Shown only on Overview when:

- `current_stage === operation`
- user has `shipment-stages.transfer`
- frontend eligibility checks pass (B/L present per Product rule)

### Department lookup

- `GET /departments` via existing `useEntryDepartment`
- Match exact `code === "entry"` and `is_active`
- Uses the real database ID
- ID is never hardcoded

### Employee filtering

- `GET /users?user_type=employee&department_id={entryDepartmentId}`
- No all-employees fallback
- Role name is not used to infer Entry

### Payload

```json
{
  "to_stage": "entry",
  "assignee_id": selectedEmployeeId
}
```

`POST /api/v1/shipments/{id}/transfer-stage`

Operation → Customer Service and Operation → Transport are not offered.

### Permissions / configuration messages

| Case | UI |
|---|---|
| Missing Entry department | Transfer disabled + configuration message |
| Departments 403 | «ليست لديك صلاحية عرض الأقسام (departments.index)» |
| Users 403 | «ليست لديك صلاحية عرض الموظفين (users.index)» |
| No Entry employees | Transfer disabled + «لا يوجد موظفون في قسم الإدخال» |
| Missing assignee | Confirm/submit disabled |
| Backend rejects `shipment-stages.accept-entry` | Backend validation message shown |
| Missing B/L | Transfer disabled; Product-required; Backend still nullable |

### Confirmation

Before submit:

- Shipment transaction number
- Selected Entry employee
- Destination: الإدخال
- Warning that Operation core fields and containers become read-only

Duplicate submit is disabled while pending. Stage is not changed until Backend success. Dialog closes, toast shows, Detail/List/history/readiness refetch, Entry + new assignee render from the response, Operation edit/container controls disappear.

---

## I. Read-only Rules

- Department labels are presentation only
- `Can` + exact permission strings remain authoritative
- Operation master data is editable on this page only during Operation **and** with `shipments.update` / container permissions
- Accounts and other authorized departments can still view full Detail
- Later stages show information read-only rather than hiding the Shipment
- Existing Entry → Customer Service transfer UI was preserved in السجل (not rebuilt, not shown as Operation actions)
- Existing follow_up → Transport action remains on جاهزية النقل when Backend readiness is READY

---

## J. Files Changed

### Added

- `src/features/shipments/utils/shipmentDetailPresentation.ts`
- `src/features/shipments/components/detail/DetailRow.tsx`
- `src/features/shipments/components/detail/ShipmentDetailHeader.tsx`
- `src/features/shipments/components/detail/ShipmentWorkflowStrip.tsx`
- `src/features/shipments/components/detail/BayanDisplayCard.tsx`
- `src/features/shipments/components/detail/OperationToEntryTransfer.tsx`
- `src/features/shipments/components/detail/ShipmentNextActionCard.tsx`
- `src/features/shipments/components/detail/ShipmentOverviewTab.tsx`
- `src/features/shipments/components/detail/ShipmentMasterDataTab.tsx`
- `src/features/shipments/components/detail/ShipmentHistoryTab.tsx`

### Modified

- `src/features/shipments/components/ShipmentDetailPage.tsx`
- `src/features/shipments/components/workflow/ShipmentStageSection.tsx`
- `src/features/shipments/components/workflow/ShipmentClearanceTab.tsx`
- `src/features/shipments/components/workflow/ShipmentDocumentsTab.tsx`
- `src/features/shipments/components/workflow/ShipmentUpdatesTab.tsx`
- `src/features/shipments/components/ShipmentContainersTab.tsx`
- `src/features/shipments/components/shared/EmployeeUserSelect.tsx`
- `src/features/shipments/hooks/useClearanceWorkflow.ts`
- `src/features/shipments/hooks/useContainers.ts`
- `src/features/users/api/users.api.ts` (optional `skipGlobalErrorHandler` for inline 403)
- `src/features/users/hooks/useUsers.ts` (pass-through of that option)

### Not modified

- Backend
- Shipment List / filters (`ShipmentsPage`, table filters)
- Create wizard (except existing `/edit` navigation still used)
- My Shipments
- Daily Update architecture
- Transport / Yard / Roles-Permissions architecture

---

## K. Typecheck

```
npx tsc --noEmit
```

**Passed** (exit 0).

---

## L. Build

```
npm run build
```

**Passed** (exit 0). Vite production build completed.

---

## M. Manual Smoke Test

No frontend test suite is configured (`package.json` has no `test` script).

Live authenticated Backend session was **not** executed in this task. Manual checklist to run locally:

1. Shipment Detail opens  
2. Stage is the primary status  
3. `shipment_status_id` is not displayed  
4. Lifecycle is secondary  
5. Responsible department is correct for the four workflow stages  
6. Workflow strip displays completed / current / upcoming  
7. Current assignee displays (or empty-assignee state)  
8. Next-action card displays  
9. Eight approved tabs work  
10. Previous Detail functionality is still reachable in the new tabs  
11. Empty Bayan shows the required Arabic copy  
12. Operation cannot edit Bayan  
13. Operation Edit button appears only during Operation  
14. Container controls appear only during Operation  
15. Non-container shipments have no container edit controls  
16. Documents are optional  
17. Old document remains if replacement upload fails  
18. Entry Department ID is resolved dynamically by `code === "entry"`  
19. Only Entry Department employees appear  
20. Transfer requires an assignee  
21. Confirmation warns about locking  
22. Successful transfer refetches data  
23. Stage becomes Entry only after Backend response  
24. Operation edit/container controls disappear after transfer  
25. No Customer Service or Transport auto-transfer  
26. No Transport Order or Trip is created  

---

## N. Backend and Permission Gaps

Only actual gaps:

1. **B/L still nullable on Backend.** Frontend Product rule requires B/L before Operation → Entry. Backend still accepts null B/L. Reported previously; Backend was not changed here.

2. **No document replace endpoint.** Safe replacement is upload-first then delete-old. If Backend uniqueness on document type blocks a second file, replacement cannot complete without deleting first — which this UI will not do. Old document is preserved.

3. **Replace delete-after-upload race.** If the new upload succeeds and the subsequent delete of the old file fails (permission or server error), both documents can remain.

4. **`current_assignee` is typed on ShipmentResource** and used for header/Overview. If a live payload omits the nested object, the UI shows «لا يوجد مسؤول معيّن» rather than crashing. No Backend change was made.

5. **Entry employee eligibility** still depends on Backend `shipment-stages.accept-entry`. There is no eligible-users endpoint (as required). Invalid employees surface the Backend validation message.

6. **No frontend automated tests** exist to lock this shell.

### Confirmations

- Backend was not modified  
- Shipment List was not modified  
- My Shipments was not started  
- Entry / Customer Service / Accounts business logic was not rebuilt  
- No automatic Transport Order or Trip was created  

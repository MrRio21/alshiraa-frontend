# Frontend V5 — Create Shipment Rebuild Report

**Date:** 2026-08-15  
**Scope:** Create/Edit Shipment Operation wizard only  
**Backend modified:** NO  
**Shipment List / filters modified:** NO  
**Shipment Detail rebuilt:** NO  
**My Shipments / Entry / CS / Accounts / Transport started:** NO

---

## A. Final Wizard Steps

The stepper is for **Shipment creation only** (not Operation → Entry → CS → Transport).

| # | Label | Shown |
|---|--------|--------|
| 1 | البيانات الأساسية والموانئ | Always |
| 2 | الأطراف | Always |
| 3 | بيانات الشحن | Always |
| 4 | الحاويات | Always in the stepper; **content applies only when `cargo_form === 'container'`** (current V5 condition). Otherwise a skip message is shown and Next jumps 3 → 5. |
| 5 | المستندات | Always — **required**, not optional |
| 6 | المراجعة والحفظ | Always — Operation summary + Create/Save |

Visual language kept: sticky stepper, RTL, compact cards, Back/Next, completed/current states, inline validation, review summary.

---

## B. Fields Per Step

### Step 1 — البيانات الأساسية والموانئ

- `transaction_number` (auto on create, required)
- `operation_type` — `import` \| `export` \| `transit`
- `shipment_mode` — `sea` \| `air` \| `land`
- `cargo_form` — `container` \| `bulk` \| `general_cargo` \| `air_cargo` \| `land_cargo`
- `transaction_date`
- `port_of_loading_id` — `GET /ports`
- `port_of_entry_id` — `GET /ports` (clears terminal on change)
- `terminal_id` — `GET /terminals?port_id=`

No old numeric enums (`transaction_type`, `cargo_type`, `shipment_type`).

### Step 2 — الأطراف

- `client_id` *required* — `GET /clients`
- `sub_client_id` — depends on selected client (`GET /sub-clients?client_id=`)
- `agent_id`, `shipping_line_id`, `freight_forwarder_id`, `supplier_id`
- Customer Service employee: **read-only** from `Client.default_follow_up_user` when the Client API returns it
- `client_follow_up_user_id` is **not** sent and **not** assignable in the form

### Step 3 — بيانات الشحن

- `bl_number` *required on the frontend*
- `expected_arrival_date`
- `shipping_date`
- `gross_weight`, `net_weight`, `volume_cbm`
- `containers_count` (synced to entered containers when `cargo_form === 'container'`)
- `packages_count`
- `free_days`

Not in this step: Bayan, DO expiry, clearance/vessel/customs payment, actual arrival, discharge.

### Step 4 — الحاويات

Verified V5 fields: `container_number`*, `container_size`, `container_type`, `seal_number`, `gross_weight`, `current_status`, `notes`.

Optional API-supported Operation fields also in the modal: `free_days`, `last_free_day`, `return_due_at`.

Compact table + Add/Edit/Remove modal. Duplicate `container_number` blocked inside the form.

### Step 5 — المستندات

- `document_type_id` (from `GET /document-types`)
- `file`
- `is_client_visible`

Minimum rule: **at least one document**, every file must have a type.

### Step 6 — المراجعة والحفظ

Read-only Operation summary only. Final submit button. Disabled while pending.

---

## C. Removed Fields

Removed from the Create/Edit wizard UI **and** from the create/update payload:

- `shipment_status_id`
- `clearance_status_id`
- `vessel_status_id`
- `customs_payment_status`
- `bayan_number`, `bayan_status`, `bayan_date`, `bayan_date_hijri`
- `do_expiry_date`
- `actual_arrival_at`, `discharged_at`
- `current_stage`, `lifecycle_status`
- `current_assignee_id`, `assigned_to`
- `client_follow_up_user_id`
- `notes` (not in the approved Operation create steps)
- old `status` / numeric shipment workflow
- `transaction_date_hijri`
- old container routing fields (`driver_id`, `vehicle_info`, `from_city`, `to_city`, `temperature`, `goods_type`)

Empty/null optional fields are **omitted**, not sent as `null`/empty strings.

---

## D. B/L Validation

### Frontend validation

- Zod: `bl_number` is trimmed then `min(1)` / `max(100)`
- Step 3 blocks Next without a non-empty B/L
- Submit is blocked if B/L is missing
- Payload always sends the trimmed non-empty string
- A valid B/L is **not** converted to `null` via `emptyToNull`

Whitespace-only values fail validation instead of becoming `null`.

### Current Backend validation gap

`Modules/Logistics/app/Http/Requests/Concerns/ShipmentValidationRules.php`:

```php
'bl_number' => ['nullable', 'string', 'max:100'],
```

Postman Create Shipment lists `bl_number` as optional. The column is nullable.

**Backend still allows `bl_number = null`.** This task did not change Backend. Product requires B/L on create; Frontend enforces it. Backend should later make `bl_number` required on Store (and likely Update while in Operation).

---

## E. Containers

- Applicability: **`cargo_form === 'container'`** (current V5 `CargoForm`, not FCL/LCL / old `cargo_type`)
- Nested API: `POST/PUT/DELETE /shipments/{id}/containers`
- `container_number` required for every added row; in-form uniqueness enforced
- `containers_count` is set to the actual entered count for container cargo
- Add / Edit / Remove before final submit
- After leaving Operation, Backend container CRUD lock remains authoritative; this wizard is not offered

---

## F. Required Documents

### Minimum current rule

- At least **one** document with `document_type_id` + file
- Every selected file must have a document type
- Size: **20 MB** (`StoreShipmentDocumentRequest`: `file` + `max:20480`)
- Backend has **no mime whitelist** — Frontend does not invent one
- Types loaded from `GET /document-types` (active)

### Exact required document types

**Still awaiting Product decision.** No hardcoded required-type catalog.

### Upload retry behavior

Backend does **not** require documents transactionally on `POST /shipments`. No combined endpoint was invented.

Flow:

1. `POST /shipments` (or `PUT` if the shipment was already created in this session)
2. Sync containers via nested Container API
3. Upload pending files via `POST /shipments/{id}/documents`

On document failure:

- The created Shipment ID is retained (`createdId` + URL `replaceState` to `/shipments/{id}/edit` without remounting, so `File` objects survive)
- Retry **does not** create another Shipment
- The review step names the failed files
- Submit becomes **إعادة رفع المستندات**
- Navigation to Shipment Detail happens only after required uploads succeed

Existing documents on Edit count toward the minimum. Replacing an already-uploaded file deletes the old nested document first.

---

## G. Create Payload

Always sent:

- `transaction_number`
- `client_id`
- `operation_type`
- `shipment_mode`
- `cargo_form`
- `bl_number` (non-empty string)

Sent only when present (not null/empty):

- `sub_client_id`
- `transaction_date`
- `port_of_loading_id`, `port_of_entry_id`, `terminal_id`
- `agent_id`, `shipping_line_id`, `freight_forwarder_id`, `supplier_id`
- `gross_weight`, `net_weight`, `volume_cbm`
- `packages_count`, `containers_count`, `free_days`
- `expected_arrival_date`, `shipping_date`

Never sent from this wizard: the fields in section C.

After success: refetch `GET /shipments/{id}`, then navigate to Shipment Detail. **No** Entry transfer, **no** Entry employee picker, **no** Transport Order / Trip.

---

## H. Edit and Locking

- Wizard is reused only while `current_stage === 'operation'`
- Edit loads Operation fields, containers, and existing nested documents
- If `current_stage !== 'operation'`: wizard is **not** shown; user is redirected to Shipment Detail with an error toast
- Backend core-field lock (`bl_number` / `client_id` / `sub_client_id` / containers after Operation) remains authoritative
- Accounts / Entry / CS / Transport cannot edit Operation master data through this wizard

---

## I. Files Changed

### New

- `src/features/shipments/utils/wizardDocuments.ts`
- `src/features/shipments/components/wizard/ShipmentWizardContainersStep.tsx`
- `src/features/shipments/components/wizard/ShipmentWizardReviewStep.tsx`
- `docs/FRONTEND_V5_CREATE_SHIPMENT_REBUILD_REPORT.md`

### Modified

- `src/features/shipments/components/ShipmentFormPage.tsx`
- `src/features/shipments/components/ShipmentWizardDocumentsStep.tsx`
- `src/features/shipments/schemas/shipment.schema.ts`
- `src/features/shipments/utils/shipmentPayload.ts`
- `src/features/shipments/utils/shipmentFormUtils.ts`
- `src/features/shipments/utils/shipmentWorkflow.ts`
- `src/features/shipments/utils/containerSync.ts`
- `src/features/shipments/api/clearanceWorkflowServices.ts` (upload timeout 120s + optional skip of global error handler)

### Not modified (intentionally)

- Backend
- Shipment List / filters
- Shipment Detail page / workflow tabs
- Routes for My Shipments / Entry / CS / Accounts / Transport screens

Note: broken label `حالة فسah (Fasah)` lives on **Shipment Detail → Clearance tab**, which was out of scope.

Unsaved-change warning was **not** previously implemented; none was added.

---

## J. Typecheck

```
npx tsc --noEmit
```

**Pass** (exit 0).

---

## K. Build

```
npm run build
```

**Pass** (exit 0). Vite production build completed (`tsc && vite build`).

---

## L. Manual Smoke Test

No frontend test suite exists (`package.json` has no `test` script; no `*.test.ts` / `*.spec.ts` files).

Code-level acceptance check:

| # | Check | Result |
|---|--------|--------|
| 1 | Six approved UI steps | Pass |
| 2 | Bayan absent | Pass |
| 3 | Clearance Status absent | Pass |
| 4 | Vessel Status absent | Pass |
| 5 | `shipment_status_id` absent | Pass |
| 6 | Customs Payment absent | Pass |
| 7 | DO expiry absent | Pass |
| 8 | Receiver/Location absent | Pass |
| 9 | Charges / readiness absent | Pass |
| 10 | B/L required (frontend) | Pass |
| 11 | Client required | Pass |
| 12 | CS employee read-only from Client API | Pass |
| 13 | Container step uses `cargo_form === 'container'` | Pass |
| 14 | Old container fields absent | Pass |
| 15 | At least one document required | Pass |
| 16 | Every document has a type | Pass |
| 17 | Review is Operation-only | Pass |
| 18 | Payload has no prohibited fields | Pass |
| 19 | Duplicate submit blocked (`isSubmitting`) | Pass |
| 20 | Failed upload retains Shipment ID / no duplicate create | Pass (in-session `createdId` + update path) |
| 21 | Success navigates to Shipment Detail | Pass |
| 22 | No automatic Entry transfer | Pass |
| 23 | Edit while `current_stage === operation` | Pass |
| 24 | Full wizard unavailable after leaving Operation | Pass (redirect to Detail) |

Live browser click-through against a logged-in API session was not executed in this pass (requires authenticated Operation user).

---

## M. Backend Gaps

Only actual gaps (Backend not modified):

1. **`bl_number` is nullable** on Store/Update (`nullable|string|max:100`). Product requires it on create; Frontend now enforces it. Backend should require it.
2. **Documents are not required on `POST /shipments`.** Creation is not transactional with uploads. Frontend uses nested `POST /shipments/{id}/documents` and retries failed files against the same Shipment ID. Product-required document **types** are not defined in Backend either.

No other unsupported Operation fields were found for the approved create set. Lookups, container nested CRUD, and document nested CRUD exist and were used as specified.

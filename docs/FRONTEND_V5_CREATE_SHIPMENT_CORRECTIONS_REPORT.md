# Frontend V5 — Create Shipment Corrections Report

**Date:** 2026-08-15  
**Scope:** Corrections to the existing Create/Edit Shipment Operation wizard only  
**Backend modified:** NO  
**Shipment List modified:** NO  
**Shipment Detail rebuilt:** NO  
**Daily Update / Charges / Delivery Order / Transport modified:** NO

---

## A. Containers

Containers remain part of the Operation Create/Edit workflow.

Applicability is the current V5 condition: **`cargo_form === 'container'`**.

- The Containers step is included in the stepper only for container cargo.
- Non-container cargo **removes the Containers step** from the stepper. There is no empty/skipped pill.
- Visible step numbers and Back/Next adjust to the remaining steps (5 steps instead of 6).
- Switching cargo form away from `container` while on Containers moves the user to Documents.
- Operation can add, edit, remove, and review containers before save via nested `POST/PUT/DELETE /shipments/{id}/containers`.
- The wizard is offered only while `current_stage === 'operation'`. After leaving Operation the user is redirected to Shipment Detail; container CRUD is not available in this wizard. Backend locking remains authoritative.
- Old container routing fields were not restored.

---

## B. Read-only Bayan

`bayan_number` is always visible in Step 3 — بيانات الشحن.

- Displayed as a disabled/read-only input.
- Empty value shows: **لم تتم إضافة رقم البيان بعد**
- Helper text: **تتم إضافة رقم البيان بواسطة قسم الإدخال**
- Existing Operation-stage Shipments that already have a Bayan Number show the returned value read-only.
- Operation cannot type or edit it.
- It is **not** in the Create or Operation Update payload.
- Review shows **رقم البيان: لم تتم إضافته بعد** when empty, or the returned value when present.
- Not added: `bayan_status`, `bayan_date`, `bayan_date_hijri`.
- Bayan editing was not restored to Create Shipment.

---

## C. Optional Documents

The Documents step is optional.

- Step label: **المستندات — اختياري**
- No minimum-one-document validation.
- Submit is not blocked when no document exists.
- Required badge/copy and “at least one document” errors were removed.
- A Shipment can be created with zero documents.
- If the user chooses a file, `document_type_id` is required for that file. File size validation (20 MB) still applies.
- Nested Document API is unchanged: `POST /shipments/{id}/documents`.
- Safe retry is preserved: failed optional uploads keep the created Shipment ID and do not create another Shipment. Submit becomes **إعادة رفع المستندات**.
- Failed optional upload shows a named error on Review.
- No hardcoded mandatory document types. Product may define required types later.
- Review shows selected/uploaded documents when present, otherwise **لا توجد مستندات مرفقة**, and does not block submission.

---

## D. Safe Document Replacement

Previous behavior deleted the old nested document before uploading the replacement.

New behavior:

1. Keep the existing nested document (`replacesUploadedId`).
2. Upload the new file first.
3. Delete the old document **only after** the new upload succeeds.
4. If the user cancels a pending replacement, the original uploaded document is restored in the form and is not deleted.

**Backend uniqueness:** `StoreShipmentDocumentRequest` does **not** unique-validate `document_type_id`. The `documents` table has a non-unique index on `(shipment_id, document_type_id)`, not a unique constraint. Uploading a replacement before deleting the old document is therefore allowed. The preferred upload-then-delete path is implemented.

A failed replacement leaves the previous document on the Shipment. If upload succeeds and the subsequent delete of the old document fails, both records remain (safer than data loss).

---

## E. Removed Free-Days Fields

Removed from the Operation wizard UI and from wizard payloads:

| Location | Removed |
|----------|---------|
| Shipment Step 3 / Review / `toShipmentPayload` | `free_days` |
| Operation Container modal / `containerSync` | `free_days`, `last_free_day`, `return_due_at` |

Backend columns were not deleted. No migrations were created. Shipment Detail / Containers tab were not changed.

---

## F. Parties Labels

Fields remain separate. Arabic labels and helper text:

| Field | Label | Helper |
|-------|--------|--------|
| `agent_id` | الوكيل الملاحي المحلي | يمثل شركة الشحن ويتابع معاملات الوصول وإذن التسليم. |
| `shipping_line_id` | شركة / خط الشحن | الناقل البحري أو الجوي المسؤول عن نقل الشحنة. |
| `freight_forwarder_id` | وكيل الشحن | وسيط يرتب الحجز والشحن والمستندات. |
| `supplier_id` | المورد | البائع أو مصدر البضاعة. |

**Supplier is not Representative.** `supplier_id` is the vendor/source of goods, not a company employee. No `representative_id` field was invented. Representative assignment remains a later Delivery Order concern.

---

## G. Payload Changes

Create / Operation Update still send:

- `transaction_number`, `client_id`, `operation_type`, `shipment_mode`, `cargo_form`, `bl_number`

Sent only when present:

- `sub_client_id`, `transaction_date`
- `port_of_loading_id`, `port_of_entry_id`, `terminal_id`
- `agent_id`, `shipping_line_id`, `freight_forwarder_id`, `supplier_id`
- `gross_weight`, `net_weight`, `volume_cbm`, `packages_count`, `containers_count`
- `expected_arrival_date`, `shipping_date`

**No longer sent by this wizard:**

- `free_days`
- container `free_days` / `last_free_day` / `return_due_at`
- `bayan_number` (display-only)

Still never sent: later-stage workflow fields (`shipment_status_id`, clearance/vessel status, `bayan_status` / dates, DO expiry, actual arrival, assignment, `client_follow_up_user_id`, etc.).

---

## H. Files Changed

### Modified

- `src/features/shipments/components/ShipmentFormPage.tsx`
- `src/features/shipments/components/ShipmentWizardDocumentsStep.tsx`
- `src/features/shipments/components/wizard/ShipmentWizardContainersStep.tsx`
- `src/features/shipments/components/wizard/ShipmentWizardReviewStep.tsx`
- `src/features/shipments/utils/wizardDocuments.ts`
- `src/features/shipments/utils/shipmentPayload.ts`
- `src/features/shipments/utils/shipmentFormUtils.ts`
- `src/features/shipments/utils/containerSync.ts`
- `src/features/shipments/schemas/shipment.schema.ts`
- `src/features/shipments/api/clearanceWorkflowServices.ts` (optional `skipGlobalErrorHandler` on document delete only)

### New

- `docs/FRONTEND_V5_CREATE_SHIPMENT_CORRECTIONS_REPORT.md`

### Not modified (intentionally)

- Backend
- Shipment List / filters
- Shipment Detail page / workflow tabs (Clearance, Documents, Charges, Delivery, Transport)
- Daily Update

---

## I. Typecheck and Build

```
npx tsc --noEmit
```

**Pass** (exit 0).

```
npm run build
```

**Pass** (exit 0). Vite production build completed (`tsc && vite build`).

---

## J. Manual Smoke Test

No frontend test suite exists (`package.json` has no `test` script).

| # | Check | Result |
|---|--------|--------|
| 1 | Container cargo shows the Containers step | Pass (stepper includes الحاويات only when `cargo_form === 'container'`) |
| 2 | Non-container cargo removes the Containers step | Pass (filtered from `visibleSteps`; numbering 1–5) |
| 3 | Operation can add/edit/remove containers | Pass (wizard modal + nested container sync) |
| 4 | Containers unavailable after leaving Operation | Pass (wizard redirects to Detail; `disabled={stageLocked}`) |
| 5 | Bayan Number always visible | Pass (Step 3 + Review) |
| 6 | Empty Bayan shows “لم تتم إضافة رقم البيان بعد” | Pass |
| 7 | Operation cannot edit Bayan | Pass (`disabled` + `readOnly`, not registered) |
| 8 | Bayan not sent in Create/Update payload | Pass (`toShipmentPayload` omits it) |
| 9 | Shipment can be created without documents | Pass (no minimum-document gate) |
| 10 | Selected document still requires Document Type | Pass (add-slot + submit checks) |
| 11 | Optional document upload retry does not duplicate the Shipment | Pass (`createdId` + update path retained) |
| 12 | Existing document is not deleted before replacement succeeds | Pass (`replacesUploadedId`; delete after upload) |
| 13 | Free Days absent from Shipment and Container wizard forms | Pass |
| 14 | Free Days absent from wizard payload | Pass |
| 15 | Agent, Shipping Line, Freight Forwarder, Supplier have distinct labels | Pass |
| 16 | No Representative field invented | Pass |
| 17 | TypeScript typecheck | Pass (`npx tsc --noEmit`, exit 0) |
| 18 | Production build | Pass (`npm run build`, exit 0) |

Live authenticated browser click-through was not executed in this pass.

---

## K. Backend Gaps

1. **`bl_number` remains nullable** on Store/Update (`nullable|string|max:100`). Frontend still requires it. Backend was not changed.
2. **Documents are not required** on `POST /shipments`. That now matches the corrected product rule (optional at Operation). Product-required document **types** are still undefined.
3. **No document replace endpoint.** Replacement is upload-new-then-delete-old using nested document CRUD. `StoreShipmentDocumentRequest` does not unique-constrain `document_type_id`, so this path is allowed.
4. **`bayan_number` is not an Operation field.** Entry still owns it. Frontend only displays it.
5. **No `representative_id` API.** None was invented. Supplier remains the goods vendor.

### Confirmations

- **Supplier is not Representative.**
- **No representative field was invented.**
- **Backend was not modified.**
- **Shipment Detail was not rebuilt.**

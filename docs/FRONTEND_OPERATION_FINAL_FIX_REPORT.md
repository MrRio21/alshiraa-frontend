# Frontend Operation Final Fix Report

**Date:** 2026-08-17  
**Scope:** Frontend Operation stage remaining fixes only  
**Backend modified:** NO  
**Entry / Customer Service / unrelated modules modified:** NO

---

## A. Root Causes

1. **Bayan leaked into Operation writes.** `ShipmentFormPage` still registered an editable `bayan_number` field, the Zod schema validated it, and `toShipmentPayload` serialized it whenever it was non-empty.
2. **Post-handoff correction was missing.** Edit was hard-gated on `current_stage === 'operation'`. The completed Backend permission `shipments.override-operation-lock` was unused, so Admin/Developer reception correction had no Frontend path.
3. **List Edit was not stage-aware.** Any user with `shipments.update` saw Edit, then the form redirected after handoff.
4. **Containers used a hard Operation lock.** `readOnly={isCoreFieldsLocked}` ignored override, so post-handoff container correction was impossible on the detail tab.
5. **History assignment bypassed automatic Entry assignment.** `ShipmentAssignmentSection` showed the generic picker whenever the user had `shipment-assignments.store`, including during Operation.

---

## B. Bayan Removal

Bayan was removed from every Operation create/update path:

| Path | Change |
|------|--------|
| `src/features/shipments/schemas/shipment.schema.ts` | Dropped `bayan_number` from `shipmentSchema` (no validation) |
| `src/features/shipments/utils/shipmentFormUtils.ts` | Dropped from `createShipmentDefaults` and `shipmentToFormValues` |
| `src/features/shipments/utils/shipmentPayload.ts` | `toShipmentPayload` / `toShipmentUpdatePayload` never assign Bayan; runtime assert rejects forbidden keys |
| `src/features/shipments/types/shipment.type.ts` | `CreateShipmentInput` / `UpdateShipmentInput` are an Operation whitelist only |
| `src/features/shipments/components/ShipmentFormPage.tsx` | Removed editable input and `STEP_FIELDS.shipping` binding |
| `src/features/shipments/components/wizard/ShipmentWizardReviewStep.tsx` | Review reads Bayan from the loaded shipment, not form state |
| `src/features/shipments/api/shipmentService.ts` | Still POST `/shipments` and PUT `/shipments/{id}` only; no clearance POST/PUT |

The serialized payload cannot include `bayan_number`, `bayan_status`, Bayan dates, or clearance fields as null, empty string, or unchanged values.

**Kept on response types** for display: `Shipment.bayan_*` and clearance workflow types. Entry Bayan create/update in `EntryStageWorkspace` and `ShipmentClearanceTab` was not changed.

---

## C. Read-only Bayan

`BayanDisplayCard` now supports `numberOnly`:

- Label: `رقم البيان`
- Value: exact Backend string (no padding, no numeric formatting, not an input)
- Empty: exactly `لم يُسجّل بعد`
- No edit icon, save, status, dates, or preliminary/final controls

Used in:

- Operation (and other non-Entry) Shipment Detail overview
- Create / Operation edit / post-handoff correction shipping step
- Review step

Entry overview still uses the previous card (`hideStatus`, dates, empty copy `لم تتم إضافة رقم البيان بعد`). Clearance-tab Bayan editing is unchanged.

---

## D. Normal Operator Editing

While `current_stage === 'operation'` and the user has `shipments.update`:

- Header: **تعديل بيانات الشحنة**
- List: **تعديل**
- Form: existing Operation wizard

Does **not** require Admin/Developer/operator role names, `current_assignee`, or override. Effective permissions come from `/auth/me` via `Can` / `hasPermission`.

`transaction_number` is system-generated (`TXN-{year}-{nnn}` on create) and is now **read-only** on create, normal edit, and correction. It is still sent on create and as the existing value on update.

---

## E. Post-handoff Admin/Developer Correction

When `current_stage !== 'operation'` **and** the user has both `shipments.update` and `shipments.override-operation-lock`:

- Header: **تصحيح بيانات الاستقبال**
- List: **تصحيح بيانات الاستقبال**
- Same `/shipments/:id/edit` route and existing PUT `/shipments/{id}`

Copy:

- Title: `تصحيح بيانات الاستقبال بعد التحويل`
- Warning: `هذه الشحنة غادرت مرحلة العمليات. يمكنك تصحيح بيانات الاستقبال فقط دون تغيير المرحلة الحالية أو الموظف المسؤول أو بيانات البيان.`
- Submit: `حفظ تصحيح بيانات الاستقبال`
- Cancel: `إلغاء`
- Success: `تم تصحيح بيانات الاستقبال بنجاح دون تغيير مرحلة الشحنة`

Users with only `shipments.update` after handoff see reception data read-only (no correction action; form redirects). Override alone cannot open the edit route (`ProtectedRoute` still requires `shipments.update`).

Protected: Bayan, stage, assignee, clearance/vessel status, payment, charges, DO, transport, nested relations. `client_id` is omitted on update unless it actually changed.

---

## F. Container Override

| Context | Add / Edit / Delete |
|---------|---------------------|
| During Operation | `containers.store` / `.update` / `.destroy` (unchanged) |
| After Operation | that permission **and** `shipments.override-operation-lock` |
| Entry workspace | still `readOnly` — mutations stay hidden |

Override alone does not show mutation actions (`Can` still requires the container permission). Successful mutations already refetch containers + Shipment Detail. 403/validation messages use `userFacingError` (Backend `message`, no raw keys/traces).

---

## G. Shipment List Actions

Per row:

- Operation + `shipments.update` → **تعديل**
- not Operation + update + override → **تصحيح بيانات الاستقبال**
- otherwise no edit/correction control

No action is shown that would only redirect or 403.

---

## H. Manual Assignment Bypass

`ShipmentAssignmentSection` hides the generic تعيين / إعادة تعيين picker when `current_stage === 'operation'`. Current assignee and assignment history remain. Entry/other stages are unchanged (gate is Operation-only). `ShipmentHistoryTab.hideTransfer` was not changed.

---

## I. Automatic Entry Transfer Regression

**Not modified.** `OperationToEntryTransfer` still serializes exactly:

```json
{ "to_stage": "entry" }
```

Typed as `OperationToEntryTransferInput`. No employee picker. No `assignee_id`. Permission remains `shipment-stages.transfer`. 422/403 handling and refetch remain in `useTransferShipmentStage`.

---

## J. Files Changed

### Modified

- `src/features/shipments/types/shipment.type.ts`
- `src/features/shipments/schemas/shipment.schema.ts`
- `src/features/shipments/utils/shipmentFormUtils.ts`
- `src/features/shipments/utils/shipmentPayload.ts`
- `src/features/shipments/utils/shipmentWorkflow.ts`
- `src/features/shipments/utils/shipmentDetailPresentation.ts`
- `src/features/shipments/api/shipmentService.ts`
- `src/features/shipments/api/shipmentContainerService.ts`
- `src/features/shipments/hooks/useContainers.ts`
- `src/features/shipments/hooks/useShipmentColumns.tsx`
- `src/features/shipments/components/ShipmentFormPage.tsx`
- `src/features/shipments/components/ShipmentDetailPage.tsx`
- `src/features/shipments/components/ShipmentContainersTab.tsx`
- `src/features/shipments/components/wizard/ShipmentWizardReviewStep.tsx`
- `src/features/shipments/components/detail/BayanDisplayCard.tsx`
- `src/features/shipments/components/detail/ShipmentDetailHeader.tsx`
- `src/features/shipments/components/detail/ShipmentOverviewTab.tsx`
- `src/features/shipments/components/workflow/ShipmentAssignmentSection.tsx`

### Not modified (intentionally)

- Backend
- `EntryStageWorkspace.tsx`
- `ShipmentClearanceTab.tsx`
- `OperationToEntryTransfer.tsx`
- `useClearanceWorkflow.ts` / `useTransferShipmentStage`
- Role/department assignment
- Unrelated modules

---

## K. TypeScript and Build

```
npx tsc --noEmit
```

**Pass** (exit 0).

```
npm run build
```

**Pass** (exit 0). `tsc && vite build` completed.

---

## L. Automated Tests

No frontend test framework exists (`package.json` has no `test` script; 0 `*.test.ts` / `*.spec.ts` files). None was installed.

Code-level acceptance (not executed as a test runner):

| # | Check | Result |
|---|--------|--------|
| 1 | Operator can edit while stage is Operation | Pass — header/list/form gated on `operation` + `shipments.update` |
| 2 | Normal edit requires `shipments.update` | Pass — `Can permission="shipments.update"` |
| 3 | Normal edit does not require override | Pass — override not in Operation edit gate |
| 4 | Operator cannot edit after handoff | Pass — correction requires override; Operator lacks it |
| 5 | update + override sees post-handoff correction | Pass — header/list/`Can allOf` |
| 6 | Update alone insufficient after handoff | Pass |
| 7 | Override alone insufficient | Pass — edit route still requires `shipments.update`; `allOf` requires both |
| 8 | Bayan not editable in create | Pass — read-only display |
| 9 | Bayan not editable in Operation update | Pass |
| 10 | Bayan absent from create payload | Pass — `toShipmentPayload` |
| 11 | Bayan absent from update/correction payload | Pass — `toShipmentUpdatePayload` |
| 12 | Existing Bayan appears read-only | Pass |
| 13 | Empty Bayan shows `لم يُسجّل بعد` | Pass — Operation/form/review `numberOnly` |
| 14 | Stage and assignee absent from update payload | Pass — whitelist + runtime assert |
| 15 | Container actions work during Operation | Pass — no override required |
| 16 | After Operation, container actions need perm + override | Pass |
| 17 | Operator container actions disappear after handoff | Pass — no override |
| 18 | List Edit is stage/permission-aware | Pass |
| 19 | Generic manual assignment hidden during Operation | Pass |
| 20 | Transfer still sends `{ to_stage: 'entry' }` | Pass — unchanged |
| 21 | Entry employee picker remains absent | Pass |
| 22 | Entry components unchanged | Pass — `EntryStageWorkspace` / clearance Bayan / Entry transfer not edited |

---

## M. Manual Smoke Test

Not executed in this pass (requires authenticated sessions for محمد عبدالباسط and Admin/Developer against live data). Do not modify production data merely for testing.

Pending:

1. Operator: Operation edit visible, Bayan read-only, payload has no Bayan, save Operation field, automatic transfer, after transfer edit/containers/assignment hidden.
2. Admin/Developer: post-handoff **تصحيح بيانات الاستقبال**, Operation-owned fields only, Bayan/stage/assignee read-only, save correction without stage/assignee change, container correction with combined permissions.

---

## N. Remaining Operation Gaps

1. **No frontend unit/e2e suite** — the 22 checks above are code-level only.
2. **Manual smoke not run** in this session.
3. **While `current_stage === 'entry'`**, the الحاويات والمستندات tab stays hidden (existing Entry tab set, not changed). Container override on that tab applies after Entry. During Entry, reception container correction is still available through **تصحيح بيانات الاستقبال** (existing wizard + nested container API). Entry workspace containers remain read-only.
4. **`developer` / `super-admin` Gate bypass** in `authStore` is pre-existing and was not removed. New Operation gates do not hardcode Admin, Developer, or operator role names.

---

## O. Confirmation

- Operator edits only during Operation
- Operator cannot edit after handoff
- Admin/Developer correction requires both `shipments.update` and `shipments.override-operation-lock`
- Bayan cannot be edited or submitted by Operation
- Bayan remains visible read-only
- Stage and assignee remain protected
- Container correction uses combined permissions
- Manual assignment is hidden during Operation
- Automatic Entry assignment remains unchanged (`{ "to_stage": "entry" }`)
- Entry behavior was not modified
- Backend was not modified
- No unrelated module was changed

# Frontend V5 — Customer Service Follow-up Workspace Report

## A. Existing Frontend Mapping

Reused without redesigning Operation, Entry, Accounts, or Transport modules:

| Area | Reused |
|---|---|
| My Shipments list | `MyShipmentsPage`, `useMyShipments`, `shipmentService.getMyShipments` |
| Shipment show | `useShipment`, `GET /shipments/{id}` |
| Daily Updates | `dailyUpdateService` (`GET/POST /shipments/{id}/daily-updates`, `PUT /daily-updates/{id}`), `useShipmentDailyUpdateHistory` |
| Clearance / vessel masters | `useClearanceStatuses`, `useVesselStatuses` |
| Charges | `shipmentChargeService`, `useShipmentCharges` |
| Payment requests | `shipmentPaymentRequestService` (company only) |
| Delivery details | `shipmentDeliveryService.get/create/updateDetails` |
| Documents | `shipmentDocumentService.list/upload` |
| Readiness | `transportReadinessService.evaluate` |
| Stage transfer | `useTransferShipmentStage` → `POST /shipments/{id}/transfer-stage` |
| Ownership | `isCurrentShipmentAssignee` |
| Permissions | `useAuthStore.hasPermission` / `Can` |
| Entry pilot | `MyEntryShipmentWorkspacePage` at `/shipments/my/:id` — unchanged |

## B. My Shipments Tabs

- Default tab `active`, stored in URL: `/shipments/my?tab=active|transport|completed`
- Each tab sends only its Backend `bucket`
- Open tab only is fetched (single `useMyShipments` query)
- Query key includes `userId` (session cache isolation) + `bucket`, `page`, `per_page`, `search`, `shipment_mode`
- Server pagination + `keepPreviousData` (`placeholderData`)
- Tab change resets `page` to 1
- Never sends `user_id` or `current_assignee_id`
- `data.bucket` shown as a small debug hint when Backend returns it
- Counts shown only if Backend returns `counts` / `bucket_counts`
- Empty copy:
  - النشطة: `لا توجد معاملات نشطة مسندة إليك`
  - في النقل: `لا توجد معاملات لك في مرحلة النقل`
  - المكتملة: `لا توجد معاملات مكتملة`

## C. Follow-up Route Isolation

Registered **before** `/shipments/my/:id`:

```
/shipments/my
/shipments/my/follow-up/:id
/shipments/my/:id          → Entry pilot (unchanged)
/shipments/:id             → general detail (unchanged except payment badge)
```

Navigation:

| Stage / tab | Path |
|---|---|
| `entry` | `/shipments/my/:id` |
| `follow_up` | `/shipments/my/follow-up/:id` |
| `transport` / completed buckets | Follow-up workspace, read-only |
| other (e.g. operation) | `/shipments/:id` |

## D. Follow-up Workspace

`MyFollowUpShipmentWorkspacePage` compact order:

1. Header (back + transaction + client + B/L + stage + assignee + assignment time + ETA + bayan read-only + payment badge)
2. Daily Update card (primary)
3. Required charges
4. Delivery details
5. Documents
6. Transport readiness + transfer

Header fields are not repeated below.

## E. Payment Responsibility

Display uses Backend `payment_responsibility` + `payment_responsibility_label`.

Normalized codes:

- `company` / legacy `0` → الشركة
- `client` / legacy `1` → العميل

Shown as a labeled badge (not color-only) on:

1. Follow-up workspace
2. General detail header (`/shipments/:id`) read-only
3. My Shipments list

Not editable. Company flow shows Payment Request. Client flow hides Payment Request APIs/buttons.

## F. Daily Updates

Write contract sent from Follow-up (POST `/shipments/{id}/daily-updates`):

```json
{
  "update_date": "YYYY-MM-DD",
  "clearance_status_id": number | null,
  "vessel_status_id": number | null,
  "expected_arrival_at": "YYYY-MM-DDTHH:mm:ss",
  "notes": "client-visible text",
  "internal_note": "...",
  "is_client_visible": true,
  "delivery_order_status": "linked" | "not_linked",
  "delivery_order_number": "...",
  "delivery_order_linked_at": "...",
  "delivery_order_expiry_date": "...",
  "delivery_order_issued_at": "...",
  "agent_id": number | null,
  "container_return_email": "...",
  "delivery_order_notes": "...",
  "cutting_status": "not_started" | "in_progress" | "completed"
}
```

- DO fields only for sea+container
- Cutting only for bulk
- Frontend **sends** modern DO codes only; **accepts** legacy 0/1 in responses
- Hub Daily Updates page still uses the older numeric/dashboard contract
- `notes` is the existing client-visible text field in the current Daily Update resource
- Shipment Updates (`/shipments/{id}/updates`) are read-only under `تحديثات قديمة` — no create/update

## G. ETA

- Written via Daily Update `expected_arrival_at` (datetime-local → Backend datetime)
- Operation `expected_arrival_date` is not submitted
- Last saved follow-up ETA shown in header and Daily Update card
- After save: refetch shipment, daily-update history, my shipments lists, readiness

## H. DO

- Source: Daily Updates only
- `shipment_delivery_orders` is **not** used in Follow-up Workspace
- Shown only when `isSeaContainer` (sea + container)
- Linked → green `إذن التسليم مربوط`
- Not linked → warning `إذن التسليم غير مربوط`

## I. Cutting

Shown only for `cargo_form === 'bulk'`:

- `not_started` لم يبدأ القص
- `in_progress` القص جارٍ
- `completed` تم القص (green)

Not used as a Frontend readiness decision.

## J. Charges and Payment Requests

Display matrix by shipment type; Backend readiness remains the source of truth.

| Type | Codes |
|---|---|
| Sea container | customs_duty, delivery_order_fee, labor_charges, port_fee |
| Air | customs_duty, sal_fee |
| Bulk | customs_duty, bulk_depot_fee, cutting_fee |

Create charge payload (JSON, current contract):

```json
{
  "charge_type_id": number,
  "invoice_number": "...",
  "issuer_name": "...",
  "amount": number,
  "currency_code": "SAR"
}
```

`payment_responsibility` is **not** sent from Follow-up (Backend derives it from the shipment). Invoice file field does not exist on current `POST /charges` — `invoice_number` is used.

**Company:** Payment Request button when charge exists, unpaid, invoice present, no open request, current assignee, `payment-requests.store`. Mark paid via `payment-requests.update`.

**Client:** Payment Request section/APIs not called. `تأكيد سداد العميل` via `shipment-charges.update` `{ payment_status: "paid" }`.

Paid charges hide mutation actions. Charge is treated as added only after successful response.

## K. Delivery Details

`GET/POST/PUT /shipments/{id}/delivery-details`

- Phone required
- City **or** location URL required (not both)
- Recipient name optional
- Current assignee + permission only
- Refetch readiness after save

## L. Readiness

`GET /shipments/{id}/transport-readiness`

Card title: `جاهزية التحويل إلى النقل`

Uses Backend `ready` / `is_ready_for_transport`, `missing_requirements`, `met_requirements`, `details`.

Translated codes include:

- REQUIRED_CHARGE_MISSING
- REQUIRED_CHARGE_NOT_PAID
- DELIVERY_ORDER_NOT_LINKED
- RECIPIENT_PHONE_MISSING
- DELIVERY_LOCATION_MISSING
- CLEARANCE_NOT_READY
- CUTTING_NOT_COMPLETED

Frontend does not decide readiness.

## M. Transport Transfer

Button `إنهاء المتابعة والتحويل إلى النقل` only when:

- `current_stage = follow_up`
- current assignee
- `shipment-stages.transfer`
- Backend `ready === true`

Payload:

```json
{ "to_stage": "transport" }
```

Never sends `assignee_id`, `bayan_number`, `use_override`.

On success: close dialog, toast, invalidate shipment/readiness/my active/my transport, navigate to `/shipments/my?tab=transport`.

## N. Ownership and Permissions

Write actions require current assignee + `follow_up` + actual permission:

| Action | Permission |
|---|---|
| Daily Update | `daily-updates.store` / `daily-updates.update` |
| DO only | `daily-updates.update-delivery-order` (+ assignee **or** session department Representative) |
| Charges add | `shipment-charges.store` |
| Mark client paid | `shipment-charges.update` |
| Payment request | `payment-requests.store` / `.update` |
| Delivery | `shipment-delivery-details.store` / `.update` |
| Documents | `documents.store` |
| Transfer | `shipment-stages.transfer` |

Non-assignee message: `هذه المعاملة مسندة إلى موظف متابعة آخر، ويمكنك الاطلاع عليها فقط`

403 uses Backend message inline (`skipGlobalErrorHandler` on follow-up mutations). No role bypass.

## O. Files Changed

**New**

- `src/features/shipments/components/MyFollowUpShipmentWorkspacePage.tsx`
- `src/features/shipments/components/follow-up/*`
- `src/features/shipments/components/shared/PaymentResponsibilityBadge.tsx`
- `src/features/shipments/hooks/useFollowUpMutations.ts`
- `src/features/shipments/utils/followUpWorkspace.ts`
- `src/features/shipments/utils/paymentResponsibility.ts`

**Updated**

- `AppRoutes.tsx` (isolated follow-up route)
- `MyShipmentsPage.tsx`, `useMyShipmentColumns.tsx`
- `shipmentService.ts`, `shipment.type.ts`, `shipmentWorkflow.ts`
- `clearanceWorkflow.type.ts`, `clearanceWorkflowServices.ts`, `clearanceWorkflowLabels.ts`
- `dailyUpdate.type.ts`, `dailyUpdateService.ts`, hub DO badge coerce
- `ShipmentDetailHeader.tsx` (read-only payment badge)
- `BreadcrumbNav.tsx` (follow-up label only)
- `department.type.ts` (`REPRESENTATIVE_DEPARTMENT_CODE`)

**Not changed:** Entry pilot, Operation workspace, Accounts module, Transport module, Sidebar.

## P. TypeScript and Build

```
npx tsc --noEmit   → pass
npm run build      → pass
```

## Q. Automated Tests

No test framework in the project (`package.json` has no vitest/jest). None were added. No automated tests claimed.

## R. Manual QA

Verified by contract/code inspection + TypeScript/build.

**Not live-browser tested in this session** (no authenticated Backend session / browser tools available here).

**Blocked until Backend permission seeder sync:**

- `daily-updates.update-delivery-order` may be absent from `/auth/me`
- Missing permission correctly hides the DO-only control
- This is **not** treated as a TypeScript bug and has **no Frontend bypass**

## S. Backend Gaps

No endpoints were invented. Gaps / contract notes:

1. **Postman collection is not in this Frontend repo.** Contracts were taken from existing services/types + the specified follow-up field list. If Postman names differ, Backend/Postman is the authority.
2. **My Shipments `counts`:** shown only if Backend actually returns them. Not computed from one pagination page.
3. **List ETA / readiness columns:** shown only if list resource includes `latest_expected_arrival_at` or `transport_readiness`. Otherwise `—`.
4. **Charge invoice file:** current `POST /charges` contract is JSON (`invoice_number`). No invoice `File` field exists in Frontend types; FormData was not invented.
5. **Client-visible Daily Update text** is sent as existing `notes` plus `is_client_visible`. If Postman uses a different public-text field name, that is a Backend naming gap.
6. **`delivery_order_issued_at` / agent / container_return_email** are sent as optional Daily Update fields matching the resource; if write validation rejects unknown keys, Backend should document the exact write whitelist.
7. **Representative department** is detected from session `department.code` (`representative`) or name containing representative/مندوب — not from a role name. If the seeded code differs, DO-only for مندوب needs that code in session data.
8. **`daily-updates.update-delivery-order`** may be missing from the current permission seeder.

## T. Confirmation

- Backend was not modified
- Entry pilot was not changed
- Operation was not changed
- Accounts and Transport were not redesigned
- Bayan is read-only (no input, no clearance mutation, no `bayan_number` submit)
- No assignee picker; `assignee_id` is never sent
- Client charges do not create Payment Requests
- Company charges use Payment Requests
- Daily Updates is the operational write source
- DO comes from Daily Updates only
- ETA is present via Daily Update `expected_arrival_at`
- Transport readiness is from Backend
- Transfer is manual and does not create Order/Trip
- Transport/Completed workspaces are read-only
- No permission bypass
- No invented endpoint

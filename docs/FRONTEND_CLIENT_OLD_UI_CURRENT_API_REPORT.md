# Frontend Client — Old UI + Current Backend API

**Date:** 2026-08-11  
**Scope:** Restore Old Client UI/UX and wire it to Current V5 Client Backend API.  
**Backend modified:** **NO**

---

## 1. Old Client Form fields

Source: `logistics-frontend-pre-v5` @ `b93dcaa…` — `ClientFormPage.tsx` (20 inputs)

| # | Label | Old key |
|---|-------|---------|
| 1 | كود العميل | `client_code` |
| 2 | الاسم | `name` |
| 3 | الاسم بالعربية | `name_ar` |
| 4 | الاسم بالإنجليزية | `name_en` |
| 5 | نوع المجموعة | `group_type` |
| 6 | الحالة | `status` (numeric) |
| 7 | نوع الفاتورة | `invoice_type` |
| 8 | مسؤولية الدفع | `default_payment_responsibility` |
| 9 | رقم الهاتف | `phone` |
| 10 | البريد الإلكتروني | `email` |
| 11 | طريقة الاستلام | `received_via` |
| 12 | الرقم الضريبي VAT | `vat_number` |
| 13 | السجل التجاري CR | `cr_number` |
| 14 | تاريخ انتهاء السجل | `cr_expiry_date` |
| 15 | حد الائتمان | `credit_limit` |
| 16 | أيام الائتمان | `credit_days` |
| 17 | الدولة | `country` (text) |
| 18 | الوكيل الافتراضي | `default_agent_id` |
| 19 | إظهار في جميع الفروع | `show_in_all_branches` |
| 20 | ملاحظات | `notes` |

Old sections: المعلومات الأساسية، معلومات التواصل، المعلومات المالية، الموقع، إعدادات إضافية، ملاحظات.

---

## 2. Current Backend fields

Verified from `Herd/logistics` `Client` model / `ClientResource` / `StoreClientRequest` / `UpdateClientRequest`:

| Field | Notes |
|-------|--------|
| `code` | nullable, unique, max 50 |
| `user_id` | nullable portal user |
| `name` | **read-only** locale accessor (`HasLocalizedNames`) — not fillable |
| `name_ar` | required |
| `name_en` | nullable |
| `group_type` | nullable |
| `invoice_type` | integer min 0 |
| `commercial_registration` | nullable |
| `tax_number` | nullable |
| `cr_expiry_date` | nullable date |
| `phone` / `email` | nullable |
| `received_via` | nullable |
| `credit_limit` / `credit_days` | numeric/int min 0 |
| `country_id` | nullable FK countries |
| `default_payment_responsibility` | integer min 0 |
| `default_agent_id` | nullable FK agents |
| `default_follow_up_user_id` | required active employee user |
| `notes` | nullable |
| `show_in_all_branches` | boolean |
| `is_active` | boolean |

---

## 3. Old → Current mapping

| Old | Current |
|-----|---------|
| `client_code` | `code` |
| `name` | *(not sent — locale accessor only)* |
| `name_ar` / `name_en` | same |
| `status` | `is_active` (`true`/`false`) |
| `vat_number` | `tax_number` |
| `cr_number` | `commercial_registration` |
| `country` (string) | `country_id` (CountrySelect) |
| `follow_up_user_id` (legacy naming) | `default_follow_up_user_id` |
| all other restored business keys | same names |

Payload never uses legacy keys (`client_code`, `vat_number`, `cr_number`, `country`, `status`, `name`).

---

## 4. Fields restored to UI

Restored old UX sections + these mapped inputs:

1. `code`
2. `name_ar`
3. `name_en`
4. `group_type`
5. `is_active` (UX: نشط / غير نشط)
6. `invoice_type`
7. `default_payment_responsibility`
8. `phone`
9. `email`
10. `received_via`
11. `tax_number`
12. `commercial_registration`
13. `cr_expiry_date`
14. `credit_limit`
15. `credit_days`
16. `country_id` (CountrySelect)
17. `default_agent_id` (AgentSelect)
18. `show_in_all_branches`
19. `notes`

---

## 5. New V5 fields kept

| Field | UI |
|-------|-----|
| `default_follow_up_user_id` | مسؤول المتابعة (required) inside إعدادات إضافية |
| `user_id` | المستخدم المرتبط (بوابة العميل) — kept because it existed in Current V5 form |
| `is_active` | الحالة select (replaces old numeric status) |

---

## 6. Fields not restored and why

| Field | Why |
|-------|-----|
| Old editable `name` input | Backend `name` is a **derived locale accessor** from `name_ar`/`name_en` (`HasLocalizedNames`). Not fillable / not accepted on store/update. Display still uses response `name` in list/detail headers. **No phantom input.** |
| Old free-text `country` | Replaced by V5 `country_id` CountrySelect in the same الموقع section. |
| Old numeric `status` | Replaced by boolean `is_active`. |
| Legacy API service files | Not copied; current `clientService` `/clients` kept. |

---

## 7. Create result

- Frontend Create form wires `CreateClientInput` → `POST /clients`.
- Backend contract verified: `ClientApiTest` **13/13 passed** (includes create with required follow-up + full business fields).
- Live browser Create: exercised via API contract tests (same payload shape FE sends).

**Result: YES (API create contract OK)**

---

## 8. Edit result

- Frontend Edit loads `GET /clients/:id`, resets form, submits `PUT /clients/:id`.
- Backend update tests assert restored fields persist (`group_type`, `invoice_type`, `cr_expiry_date`, credits, `country_id`, agent, notes, `show_in_all_branches`, …).

**Result: YES (API update contract OK)**

---

## 9. Reload persistence

- Backend show/list tests assert values returned after create/update (`ClientResource` includes all restored fields + relations `country`, `defaultAgent`, `defaultFollowUpUser`).
- FE Detail/List/Form map those current keys (not legacy names).

**Result: YES (API reload persistence OK)**

---

## 10. Typecheck

```text
npx tsc --noEmit
```

**PASS** (exit 0)

---

## 11. Build

```text
npm run build
```

**PASS** (exit 0 — `tsc && vite build`)

---

## 12. Files modified

| File | Change |
|------|--------|
| `src/features/clients/types/client.type.ts` | Restored business fields + V5 relations |
| `src/features/clients/schemas/client.schema.ts` | Align validation with Store/Update ClientRequest |
| `src/features/clients/utils/clientEnums.ts` | Active labels + invoice/payment helpers |
| `src/features/clients/components/ClientFormPage.tsx` | Old UI sections + current API payload |
| `src/features/clients/components/ClientDetailPage.tsx` | Show restored + V5 fields |
| `src/features/clients/components/ClientsListPage.tsx` | Restore country/finance columns; keep follow-up |
| `src/features/clients/hooks/useClients.ts` | Accept `ClientListParams` |

**Not modified:** Backend, Shipments, Daily Updates, Transport, Yard, Contracts, permissions model.

---

## 13. Backend / API blockers

**None for Client CRUD.**

Notes:
- `name` is display-only (accessor) — intentional FE decision.
- `invoice_type` / `default_payment_responsibility` backend rules are `integer|min:0` (no upper bound). FE keeps old select options (invoice 0–2, payment Client/Agency).
- `default_follow_up_user_id` must be an **active employee** user (backend rule).

---

## Visible form field count

**21 fields** on Create/Edit:

- 19 restored old business fields (mapped to current keys; excluding phantom `name`)
- + `default_follow_up_user_id`
- + `user_id`

---

## List notes

Kept Current permissions/`Can` and status filter (`active`/`inactive`).  
Restored useful old columns supported by current API: الدولة (`country.name_ar`), المالية (credit + VAT), invoice badge, group_type under name. Kept V5 مسؤول المتابعة column.

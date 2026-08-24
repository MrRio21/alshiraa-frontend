# Frontend Pre-V5 Baseline Recovery Report

**Date:** 2026-08-11  
**Goal:** Recover and run the last stable pre-V5 frontend as an independent review copy.  
**Scope:** Recovery only. No V5 integration. No current working-tree changes. No commits.

---

## A. Git Verification

| Item | Result |
|------|--------|
| Commit exists? | **YES** |
| Exact hash | `b93dcaa1f1f8fa984dc163ba2d1b8900b16a1bd2` |
| Commit message | `transport module` |
| Worktree path | `C:\Users\Rio\OneDrive\Desktop\logistics-frontend-pre-v5` |
| Worktree HEAD | `b93dcaa1f1f8fa984dc163ba2d1b8900b16a1bd2` |
| Worktree clean? | **YES** (detached HEAD, nothing to commit) |
| Current V5 frontend modified by this recovery? | **NO** |

### Path correction (not a baseline failure)

Initial probe used a wrong path:

- ❌ `src/features/shipments/pages/ShipmentFormPage.tsx` (does not exist in `b93dcaa`)
- ✅ `src/features/shipments/components/ShipmentFormPage.tsx` (real old path)

Verified successfully:

- `src/routes/AppRoutes.tsx`
- `src/features/dashboard/constants/modules.ts`
- `src/features/shipments/components/ShipmentFormPage.tsx`

**Git baseline status: VERIFIED**

---

## B. Old Frontend Startup

| Step | Result | Notes |
|------|--------|-------|
| Package manager | npm (`package-lock.json` present) | |
| Install | **PASS** — `npm ci` | 303 packages added; audit warnings ignored (no audit fix / no update) |
| Typecheck | **PASS** — `npx tsc --noEmit` exit 0 | |
| Build | **PASS** — `npm run build` exit 0 | Vite production build succeeded |
| Dev server | **PASS** | `npm run dev -- --port 5174 --host 127.0.0.1` |
| Port | **5174** | `http://127.0.0.1:5174/` |
| Environment | Worktree `.env` already present with `VITE_API_URL` | Fallback in code: `http://logistics.test/api/v1`; backend not changed |

SPA HTTP smoke (all returned **200** HTML shell):

- `/`, `/login`, `/shipments`, `/shipments/create`, `/clients/create`
- `/daily-updates`, `/container-extension`
- `/transport`, `/transport/locations`
- `/yards/dashboard`, `/yards/inbound`, `/yards/outbound`

---

## C. Dashboard Modules

Source: `src/features/dashboard/constants/modules.ts`  
**Count: 9 cards** (exact old set)

| # | Module title | Route | Present |
|---|--------------|-------|---------|
| 1 | التخليص الجمركي | `/shipments` | YES |
| 2 | التحديث اليومي | `/daily-updates` | YES |
| 3 | البيانات الأساسية | `/clients` | YES |
| 4 | النقل | `/transport` | YES |
| 5 | الساحات | `/yards` | YES |
| 6 | تمديد الحاويات | `/container-extension` | YES |
| 7 | الحسابات | `/finance` | YES |
| 8 | الإدارة | `/admin` | YES |
| 9 | مهامي | `/tasks` | YES |

| Check | UI | API |
|-------|----|-----|
| Dashboard modules config / routes | **PASS** | **NOT TESTED** (auth-gated runtime) |

---

## D. Client Old Form

Source: `src/features/clients/components/ClientFormPage.tsx`  
Same component for Create (`/clients/create`) and Edit (`/clients/:id/edit`).

**Old Client inputs visible to the user: 20 fields**

| Field label | Field key | Create | Edit | Notes |
|-------------|-----------|--------|------|-------|
| كود العميل | `client_code` | YES | YES | Required |
| الاسم | `name` | YES | YES | Required |
| الاسم بالعربية | `name_ar` | YES | YES | Required |
| الاسم بالإنجليزية | `name_en` | YES | YES | |
| نوع المجموعة | `group_type` | YES | YES | |
| الحالة | `status` | YES | YES | Required; نشط / غير نشط |
| نوع الفاتورة | `invoice_type` | YES | YES | فاتورة ضريبية / مبسطة / بروفورما |
| مسؤولية الدفع | `default_payment_responsibility` | YES | YES | العميل / الوكالة |
| رقم الهاتف | `phone` | YES | YES | |
| البريد الإلكتروني | `email` | YES | YES | |
| طريقة الاستلام | `received_via` | YES | YES | |
| الرقم الضريبي (VAT) | `vat_number` | YES | YES | maxLength 15 |
| السجل التجاري (CR) | `cr_number` | YES | YES | |
| تاريخ انتهاء السجل | `cr_expiry_date` | YES | YES | date |
| حد الائتمان (ر.س) | `credit_limit` | YES | YES | number |
| أيام الائتمان | `credit_days` | YES | YES | number |
| الدولة | `country` | YES | YES | default create: Saudi Arabia |
| الوكيل الافتراضي | `default_agent_id` | YES | YES | select; edit shows current agent note |
| إظهار في جميع الفروع | `show_in_all_branches` | YES | YES | checkbox |
| ملاحظات | `notes` | YES | YES | textarea under section «ملاحظات» |

Form sections (old UI): المعلومات الأساسية، معلومات التواصل، المعلومات المالية، الموقع، إعدادات إضافية، ملاحظات.

| Check | UI | API |
|-------|----|-----|
| Client Create/Edit form fields | **PASS** | **FAIL / expected** — unauthenticated `GET /clients` → 500 against current backend |

---

## E. Shipment List

Source: `ShipmentsPage.tsx`, `ShipmentStatsCards.tsx`, `useShipmentColumns.tsx`

### Stats cards
Row 1: إجمالي الشحنات، استيراد، تصدير، عبور، غير مدفوع  
Row 2: ميناء بحري، حدود برية، مطار، مسودة، مؤكد، في النقل  
Row 3: وصل، مغلق، ملغى

### Filters
- بحث
- نوع المعاملة
- نوع الشحنة
- حالة سير العمل (shipment_status)
- نوع البضاعة
- حالة الشحنة (shipment_status_id)
- العميل
- إعادة تعيين + عداد فلاتر نشطة

### Export
- Button label: **تصدير** (present in list toolbar)

### Table columns (old)
`#`, رقم العاملة، نوع المعاملة، ميناء الوصول، العميل، العميل الفرعي، نوع الشحنة، رقم البوليصة، رقم البيان، عدد الحاويات، الوزن الإجمالي، مسؤولية الدفع، الإجراءات (عرض / تعديل / حذف)

| Check | UI | API |
|-------|----|-----|
| Shipment list UI | **PASS** | **FAIL / expected** — `GET /shipments` → 500 |

---

## F. Shipment Create Wizard

Source: `src/features/shipments/components/ShipmentFormPage.tsx`  
**6-step wizard present (Create + Edit share same step labels).**

| Step | Label | Core content |
|------|-------|--------------|
| 1 | البيانات الأساسية والموانئ | رقم المعاملة، نوع المعاملة، نوع الشحنة، تاريخ المعاملة ميلادي/هجري، نوع البضاعة؛ ميناء التحميل، ميناء الوصول، المحطة |
| 2 | الأطراف المعنية | العميل، العميل الفرعي؛ الوكيل، شركة الشحن، مسؤول المتابعة |
| 3 | بيانات الشحن | BL، رقم البيان، تواريخ البيان؛ وصول متوقع، تاريخ الشحن، انتهاء D/O؛ وزن، حجم، عدد حاويات، طرود، أيام سماح |
| 4 | الحاويات | رقم الحاوية، نوع البضاعة، وزن، كمية، من/إلى مدينة، حرارة، حالة، مركبة، سائق |
| 5 | المرفقات | `ShipmentAttachmentsStep` |
| 6 | المراجعة والحفظ | Review summary + save |

| Check | UI | API |
|-------|----|-----|
| Old 6-step wizard | **PASS** | **NOT TESTED** (needs auth + create flow) |

---

## G. Shipment Detail

Source: `ShipmentDetailPage.tsx`

### Old tabs
1. تفاصيل الشحنة
2. الحاويات
3. سجل الحالات
4. المرفقات

| Check | UI | API |
|-------|----|-----|
| Old detail tabs | **PASS** | **NOT TESTED** |

---

## H. Daily Updates

Route: `/daily-updates` → `DailyUpdatesPage`

| Area | Present |
|------|---------|
| Filters | YES — عميل، عميل فرعي، حالة التخليص، حالة الباخرة، ميناء الدخول، حالة الرسوم، حالة إذن التسليم، وجود رسوم أرضيات، تاريخ من/إلى، منشئ التحديث |
| Table columns | رقم البيان، رقم المعاملة، رقم بوليصة الشحن، اسم العميل، الوسيط، التاريخ الهجري، تاريخ التحديث، حالة الباخرة، الميناء، الرسوم الجمركية، حالة المعاملة، إذن التسليم، رسوم أرضيات، قيمة الأرضيات، ملاحظات، إجراءات |
| Actions | Edit/update dialog, History, Share |
| Export | YES — «تصدير Excel» |
| Share | YES — WhatsApp + Email dialog |
| History | YES — `DailyUpdateHistorySheet` |

| Check | UI | API |
|-------|----|-----|
| Daily Updates route/UI | **PASS** | **FAIL / expected** — `GET /daily-updates` → 500 |

---

## I. Container Extension

| Item | Result |
|------|--------|
| Dashboard card | YES — «تمديد الحاويات» → `/container-extension` |
| Route | YES in `AppRoutes` |
| Page state | **Stub** via `ModuleStubPage` (`ContainerExtensionPage.tsx`) |
| Developed further in recovery? | **NO** |

| Check | UI | API |
|-------|----|-----|
| Presence (card + route + stub) | **PASS** | **N/A** (stub) |

---

## J. Transport

Hub cards (`TransportPage.tsx`):

1. طلبات النقل → `/transport/orders`
2. شركات النقل → `/transport/carriers`
3. السائقون → `/transport/drivers`
4. المركبات → `/transport/vehicles`
5. المواقع → `/transport/locations`

Locations CRUD pages present:

- `LocationsListPage`, `LocationFormPage`, `LocationDetailPage`
- Routes under `/transport/locations*`
- Service: `transportLocationService.ts`

| Check | UI | API |
|-------|----|-----|
| Transport hub + Locations | **PASS** | **FAIL / expected** — `GET /transport-locations` → 500 |

---

## K. Yard

Navigation (`moduleNavigation.ts`):

| Item | Route | Present |
|------|-------|---------|
| لوحة القيادة | `/yards/dashboard` | YES |
| حركة الدخول | `/yards/inbound` | YES |
| الخروج والفوترة | `/yards/outbound` | YES |
| الساحات والمواقع | `/yards` | YES |
| سجلات الدخول والخروج | `/yard-entries` | YES |

| Check | UI | API |
|-------|----|-----|
| Yard pages/nav | **PASS** | **FAIL / expected** — `GET /yards` → 500 |

---

## L. API Errors (current Backend mismatch — not fixed)

Observed against worktree `VITE_API_URL` (`http://logistics.test/api/v1`) without auth:

| Endpoint | Observation |
|----------|-------------|
| `GET /api/v1` | 404 |
| `GET /auth/login` | 405 (method not allowed for GET — expected) |
| `GET /me`, `GET /user` | 404 |
| `GET /shipments` | 500 |
| `GET /clients` | 500 |
| `GET /daily-updates` | 500 |
| `GET /transport-locations` | 500 |
| `GET /yards` | 500 |

**Interpretation:** UI baseline recovered correctly. API compatibility with current backend is broken/unverified and was intentionally **not** patched.

---

## M. Files / Routes Verified

### Key files in `b93dcaa` / worktree
- `src/routes/AppRoutes.tsx`
- `src/features/dashboard/constants/modules.ts`
- `src/config/moduleNavigation.ts`
- `src/features/shipments/components/ShipmentFormPage.tsx`
- `src/features/shipments/components/ShipmentsPage.tsx`
- `src/features/shipments/components/ShipmentDetailPage.tsx`
- `src/features/clients/components/ClientFormPage.tsx`
- `src/features/daily-updates/components/DailyUpdatesPage.tsx`
- `src/features/container-extension/components/ContainerExtensionPage.tsx`
- `src/features/transport/components/TransportPage.tsx`
- `src/features/transport/components/locations/*`
- `src/features/yards/components/dashboard/YardDashboardPage.tsx`
- `src/features/yard-entries/components/YardInboundPage.tsx`
- `src/features/yard-entries/components/YardOutboundPage.tsx`

### Routes confirmed mounted
`/shipments`, `/shipments/create`, `/shipments/:id`, `/clients/create`, `/clients/:id/edit`, `/daily-updates`, `/container-extension`, `/transport`, `/transport/orders|carriers|drivers|vehicles|locations`, `/yards`, `/yards/dashboard`, `/yards/inbound`, `/yards/outbound`, `/yard-entries`

---

## N. Recommendation (do not execute now)

Treat the following as the **Old UI Baseline** when later merging with the current backend:

1. Dashboard **9-module** card set from `modules.ts`.
2. Client form with the **20 fields** listed in section D (full create/edit surface).
3. Shipment **6-step wizard** (basic/ports → parties → shipping data → containers → attachments → review).
4. Shipment detail tabs: تفاصيل / حاويات / سجل الحالات / مرفقات.
5. Daily Updates full operational UI (filters, table, export, share, history).
6. Container Extension as a **stub module card + route** (not a full feature).
7. Transport hub including **Locations**.
8. Yard nav including **Dashboard + Inbound + Outbound + Yards + Entries**.

Recovery artifact to keep for reference:

- Worktree: `C:\Users\Rio\OneDrive\Desktop\logistics-frontend-pre-v5` @ `b93dcaa`

Do **not** copy files into current V5 yet; start a separate controlled merge phase later.

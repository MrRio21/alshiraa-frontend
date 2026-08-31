# Logistics Flow ERP — Frontend Project Context

> مرجع ثابت للمطورين. آخر مراجعة: 2026-07-28  
> لا يُعدّل هذا الملف إلا عند تغيّرات معمارية أو عقد API جوهرية.

---

## 1. نظرة عامة

**Logistics Flow ERP (GSL ERP)** — نظام ERP لوجستي عربي (RTL) لشركات التخليص والنقل في السعودية.

| البند | القيمة |
|-------|--------|
| Stack | React 19 + TypeScript 6 + Vite 8 |
| Routing | react-router-dom v7 |
| Server state | TanStack Query v5 |
| Client state | Zustand (auth, UI, print receipt) |
| HTTP | Axios + Laravel `ApiEnvelope` unwrap |
| Forms | react-hook-form + zod v4 |
| UI | Tailwind CSS 3 + Radix (shadcn-style جزئي) + lucide-react |
| Backend | Laravel REST — `/api/v1` |
| Auth | Sanctum Bearer token في `localStorage.auth_token` |

**الحالة:** تحت التطوير النشط. أقوى الموديولات: **Shipments**, **Yards**, **Clients/Agents**, **Ports/Terminals**, **Transport** (Frontend V1). كثير من المودiولات stub أو service-only.

---

## 2. بنية المجلدات

```
src/
├── components/       # ui/ (shadcn) + layout/ + shared/
├── config/           # moduleNavigation.ts
├── features/         # feature-based — كل domain مستقل
├── hooks/            # useAuth (global)
├── lib/              # axios, genericCrudService, query-keys, utils
├── providers/        # AppProviders (Query + Router + Auth bootstrap)
├── routes/           # AppRoutes.tsx, routeGuards.tsx
├── store/            # authStore, uiStore, printReceiptStore
└── types/            # api.type.ts, global.type.ts
```

**نمط Feature:**
```
features/<name>/
  api/ | *Service.ts
  hooks/
  types/
  schemas/
  components/
```

---

## 3. قواعد معمارية (مطبّقة فعلياً)

1. **API calls** → `api/` أو `*Service.ts` → hooks (`useQuery`/`useMutation`) → components.
2. **لا axios HTTP داخل components** — مسموح فقط `getErrorMessage` / `getValidationErrors`.
3. **CRUD قياسي** → `createCrudService('/resource')` من `src/lib/genericCrudService.ts`.
4. **Query keys** → `src/lib/query-keys.ts`.
5. **Forms** → RHF + `zodResolver` + schemas في `schemas/`.
6. **Pagination** → `normalizePaginatedResponse` + `Pagination` shared component.
7. **Enums** → TypeScript enums في `features/master-data/types` + labels محلية في type files أو `*Constants.ts` (لا طبقة enum labels مركزية موحّدة بعد).
8. **RTL** → `dir="rtl"` على html/body + Cairo font.

---

## 4. Routing

- **ملف واحد:** `src/routes/AppRoutes.tsx` — كل imports eager (لا lazy loading).
- **`/`** → `DashboardPage` (module picker، بدون AppShell).
- **باقي المسارات** → `ProtectedRoute` → `AppShell` → `<Outlet />`.
- **`ProtectedRoute`** يدعم `allowedRoles` و `requiredPermission` — **مستخدم** في Transport و Admin/Users/Roles.
- **Sidebar نشط:** `src/components/layout/Sidebar.tsx` (module-based nav من `moduleNavigation.ts`).
- **Sidebar قديم (orphan):** `features/dashboard/components/Sidebar.tsx` — فيه permission filtering لكن غير مستورد.

---

## 5. Auth & Permissions

```
Login → POST /auth/login → token
      → GET /auth/me → user { roles[], permissions[] }
      → Zustand persist (gsl-auth-storage) + auth_token
401 → logout + redirect /login (لا refresh token)
```

- **Super roles:** `admin`, `super-admin` — bypass كل الصلاحيات.
- **Spatie permissions:** flat strings مثل `shipments.index`, `yards.store`.
- **Enforcement:** Transport + Admin/Users/Roles routes تستخدم `ProtectedRoute` + `<Can>`؛ باقي الموديولات ما زالت ضعيفة.

---

## 6. API Base & Envelope

```env
VITE_API_URL=http://localhost:8000/api/v1
```

Fallback: `http://logistics.test/api/v1`

Interceptor يفك `{ success, data, message, errors }` تلقائياً.

**Postman reference:** `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json`  
**Transport Backend handoff:** `C:\Users\Rio\Herd\logistics\docs\TRANSPORT_MODULE.md`  
**Transport current source:** `docs/TRANSPORT_CURRENT_SOURCE.md`  
**Transport Frontend doc:** `docs/TRANSPORT_FRONTEND.md` — SUPERSEDED / HISTORICAL. Do not use for current Transport implementation.

---

## 7. Modules — Status Snapshot

| Module | Status |
|--------|--------|
| auth | Fully integrated |
| shipments | Fully integrated (أكثر موديول اكتمالاً) |
| clients, client-branches, agents | Fully integrated |
| ports, terminals, attachment-names | Fully integrated |
| yards, yard-entries, yard-service-rates | Fully integrated |
| drivers | Partial (list only, endpoint Needs verification in Postman) |
| master-data pages (suppliers, shipping-lines, freight-forwarders, shipment-statuses) | Service only — UI shell |
| users, roles, permissions | Routed with permission guards (Admin hub) |
| customs | Hub (navigation cards) |
| transport | Current V1 flow — see `docs/TRANSPORT_CURRENT_SOURCE.md`. `docs/TRANSPORT_FRONTEND.md` is historical. |
| finance, tasks, daily-updates, container-extension | Stub |
| notifications | Orphan (no route) |
| dashboard KPI widgets | Partial — hooks exist, UI not routed |

---

## 8. Best References (انسخ من هنا)

| Pattern | Reference |
|---------|-----------|
| CRUD list + pagination | `src/features/client-branches/` |
| Complex form + nested sync | `src/features/shipments/components/ShipmentFormPage.tsx` |
| Details + tabs | `src/features/shipments/components/ShipmentDetailPage.tsx` |
| Advanced table | `src/features/shipments/components/ShipmentTable.tsx` (TanStack Table) |
| Nested API (non-CRUD) | `src/features/yard-entries/api/yardExitService.ts` |
| Batch form + validation mapping | `src/features/yard-entries/components/YardInboundPage.tsx` |
| CRUD factory | `src/lib/genericCrudService.ts` |
| Query keys | `src/lib/query-keys.ts` |
| Yard enum labels | `src/features/yard-entries/types/yardEntry.type.ts` |
| Shipment enum labels/colors | `src/features/shipments/utils/shipmentTableConstants.ts` |
| Transport workflow + permissions | `src/features/transport/` |

---

## 9. Known Gaps & Risks

- **Permissions** غير مفعّلة بالكامل على shipments/yards/clients (Transport و Admin مفعّلان).
- **`/drivers`** (legacy module) منفصل عن **`/transport-drivers`** — لا تخلط بينهما.
- **`users.api.ts`** يستخدم PATCH بينما Postman يوثّق PUT.
- **لا tests** (unit/e2e/MSW) — Transport verified via static audit + build.
- **Bundle ~924KB** — لا code splitting.
- **`date-fns`** مثبتة غير مستخدمة.
- **`docs/CLOUD_YARDS_BRIEF.md`** قديم — Yards لم تعد stub.

---

## 10. Core User Flow (الحالي)

```
Login → Dashboard (module picker) → Module sidebar
  → Customs hub → Shipments (create/edit/detail/tabs)
  → Clients → Client Branches → Agents
  → Yards (dashboard/inbound/outbound/entries/slots/rates)
  → Transport (orders → trips → POD → expenses → billing readiness)
```

**يتوقف عند:** Finance, Tasks, Daily Updates, Container Extension, Reports.

---

## 11. Scripts

```bash
npm run dev      # Vite dev server
npm run build    # tsc && vite build
npm run lint     # ESLint flat config (no typecheck script — build runs tsc)
npm run preview  # Production preview
```

---

## 12. Contacts & Naming

- Product name in UI: **GSL ERP** / Global Sail Logistics
- Package name: `logistics-flow-erp`
- Client branches API path: `/sub-clients` (not `/client-branches`)

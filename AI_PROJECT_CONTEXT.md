# AI Project Context — Global Sail Logistics ERP (GSL ERP)

> **Purpose of this document:** A complete brain-dump for any AI model (or developer) to understand, continue, debug, or refactor this codebase without reading every file. Last analyzed: July 2026.

---

## ⚠️ Current State (2026-12-07) — GLS Transport separation

The system is now **transport and yards only**. Customs clearance was removed end to end (backend plan: `docs/GLS_TRANSPORT_SEPARATION_PLAN.md` in the backend repo). Sections 1–10 below were written in July 2026 and describe the old customs ERP; where they conflict with this section, this section wins.

**Removed:** the customs module and shipment form (Bayan, Hijri transaction dates, clearance/vessel statuses, customs payment, cutting status, delivery orders), the `operation / entry / follow_up` stages, daily updates, representative coverage areas, container extension, and the entry / customer-service / operation departments.

**Where things live now:**
- `src/features/shipments/*` moved to `src/features/transport/*` (same sub-structure). Old `clearanceWorkflow*` files are now `shipmentWorkflow*` (`api/shipmentWorkflowServices.ts`, `hooks/useShipmentWorkflow.ts`, `types/shipmentWorkflow.type.ts`, `utils/shipmentWorkflowLabels.ts`).
- The file is opened from **"طلب نقل جديد"**: `features/transport/components/shipments/TransportShipmentCreatePage.tsx` (edit: `TransportShipmentEditPage.tsx`, schema: `schemas/transportShipment.schema.ts`). It starts directly in the `transport` stage.
- Flow: work queue → transport order (`components/orders`) → trips (`components/trips`, internal / external) → POD (`components/pod`, final POD required to complete a delivery) → empty returns with proof (`components/empty-returns`) → hand-over to accounts (closure) → closed.
- Container data is read-only on the frontend (`api/shipmentContainerService.ts`: `getAll`, `list`, `getById`); containers are written through the intake form.
- Yards: `features/yards`, `yard-entries` (manual entries/exits plus services and charges), `yard-services`, `yard-service-rates`.
- Driver portal: `features/driver`. HR: `features/hr`. Finance: `features/finance`.

---

## Table of Contents

1. [Project Overview & Business Logic](#1-project-overview--business-logic)
2. [Tech Stack & Dependencies](#2-tech-stack--dependencies)
3. [UI/UX & Styling Architecture](#3-uiux--styling-architecture)
4. [Directory Structure & Architecture](#4-directory-structure--architecture)
5. [Core Data Models & State Management](#5-core-data-models--state-management)
6. [Key Components & Routes](#6-key-components--routes)
7. [Development Standards & Conventions](#7-development-standards--conventions)
8. [Backend API Contract](#8-backend-api-contract)
9. [Implementation Status & Known Gaps](#9-implementation-status--known-gaps)
10. [Quick Reference for Common Tasks](#10-quick-reference-for-common-tasks)

---

## 1. Project Overview & Business Logic

### What Is This Application?

**GSL ERP** (`logistics-flow-erp`) is a **logistics and shipping operations ERP frontend** for **Global Sail Logistics** (Arabic: نظام إدارة الشحنات). It manages the end-to-end lifecycle of maritime freight operations:

- **Shipments** — full CRUD with multi-step form, detail page with tabs (containers, status logs, attachments), advanced filters, and Saudi customs fields (Bayan, Hijri dates).
- **Clients, Agents & Suppliers** — commercial parties; Clients and Agents have full CRUD UI.
- **Customs Module** — hub landing page linking to shipments, ports, and terminals within the customs workflow.
- **Master Data** — ports, terminals, freight forwarders, shipping lines, shipment/clearance/vessel statuses.
- **Operational Modules** (stubs) — daily updates, transport, yards, container extension, tasks.
- **Finance** — planned invoicing module (stub UI).
- **Admin** — users/roles management entry point (UI stubs for RBAC pages).
- **Drivers** — fleet list page (routed at `/drivers`; used in shipment forms but not in module nav).

The UI is **Arabic-first, RTL**, targeting Saudi logistics operations (`ar-SA` date formatting, Hijri date picker, Arabic labels throughout).

### Architectural Decisions

| Decision | Detail |
|---|---|
| **Single-company / single-tenant** | No multi-tenant, org-switching, or branch-scoping logic in the frontend. One API base URL, one authenticated user context. `show_in_all_branches` exists on Client/Supplier entities as a backend field only. |
| **Module hub navigation** | Landing dashboard (`/`) is a **module picker** — user selects a business module, then enters `AppShell` with a **contextual sidebar** showing only that module's nav items. Module state tracked in `uiStore.currentModule`. |
| **SPA + REST API** | Pure React SPA; all data via REST to a **Laravel** backend (`/api/v1`). No Supabase, GraphQL, or WebSockets. |
| **Bearer token auth (Sanctum)** | `Authorization: Bearer <token>` — **no cookies** (`withCredentials: false`). |
| **RBAC via Spatie** | Permissions are string slugs (e.g. `users.view`, `clients.index`). Super-roles `admin` and `super-admin` bypass all permission checks. **Not yet enforced** in module nav or route guards (except auth). |
| **Feature-based modules** | Code organized under `src/features/<domain>/`. UI pages may live in dedicated feature folders while hooks/services remain in `master-data`. Module routing config centralized in `src/config/moduleNavigation.ts`. |
| **Server state vs client state** | TanStack Query for API data; Zustand for auth persistence + active module ID (`uiStore.currentModule`). |
| **Generic CRUD factory** | Master-data entities share `createCrudService()` with `normalizePaginatedResponse()` for Laravel pagination shapes. |
| **Universal API envelope** | Laravel returns `{ success, message, data, locale, errors? }`; Axios interceptor auto-unwraps to `data`. |

### Core Business Rules (Domain)

#### Shipments
- **Transaction types** (integer enum): Import (0), Export (1), Transit (2).
- **Cargo types**: General (0), Reefer (1), Dangerous (2), FCL (3), LCL (4).
- **Customs payment status**: Unpaid (0), Partial (1), Paid (2).
- **Invoice type**: integer enum via `InvoiceType` — Tax Invoice (0), Simplified (1), Proforma (2).
- **Payment responsibility**: Agency (0), Client (1).
- Extended Saudi customs fields: `bayan_number`, `bayan_date_gregorian`, `bayan_date_hijri`, `transaction_date_hijri`, `port_of_entry_id`, `clearance_status_id`, `vessel_status_id`, `assigned_to`, `do_expiry_date`, `free_days`, etc.
- Shipments link to: `client_id` (required), optional agent, freight forwarder, shipping line, supplier, ports, terminal, status FKs.
- **Nested sub-resources**: containers (inline in create/edit form + detail tab), status logs (detail tab), attachments (detail tab).
- **Create/Edit flow**: 6-step wizard at `/shipments/create` and `/shipments/:id/edit` via `ShipmentFormPage`. Auto-generates `transaction_number` via `useLatestShipmentNumber`. Container sync via `containerSync.ts` utilities.
- **Detail flow**: `/shipments/:id` with tabs — details, containers, status logs, attachments.
- **List flow**: advanced filters (transaction type, cargo type, status, client), inline stats cards, view/edit/delete actions.

#### Clients / Suppliers
- Bilingual names, `client_code`, Saudi address fields, VAT/CR, credit terms.
- **Client `invoice_type`** from API may be **string slugs** (`TAX_INVOICE`, etc.) — normalized via `clients/utils/clientEnums.ts`.
- Full CRUD UI: list → detail → create/edit form pages.

#### Agents
- Bilingual names, email, phone, `commission_rate`, `status` (EntityStatus integer).
- UI in `features/agents/`; hooks/services in `master-data` (re-exported).

#### Ports / Terminals
- Full list + form pages; CRUD hooks in `master-data/hooks/`.

#### Status Types (Master Data)
- **ShipmentStatus** — workflow status with `color`, `order`.
- **ClearanceStatus** — customs clearance status (new).
- **VesselStatus** — vessel/arrival status (new).
- All three used in shipment form, status logs tab, and filters.

#### Containers
- Belong to a shipment; statuses: PendingAssignment (0) → Assigned (1) → InTransit (2) → Delivered (3) → Returned (4).
- Managed inline in shipment wizard (step 5) and via CRUD dialog in detail tab.

#### Auth
- Login returns token + minimal user; **must call `/auth/me`** immediately for roles + permissions.
- 401 (non-login) → wipe token + Zustand persist + redirect `/login`.
- 403 → redirect `/unauthorized`.
- Persist key: `gsl-auth-storage` (token separately in `auth_token`).

---

## 2. Tech Stack & Dependencies

### Core Framework & Build

| Package | Version | Role |
|---|---|---|
| `react` / `react-dom` | ^19.2.6 | UI framework |
| `typescript` | ~6.0.2 | Type safety (`strict: true`) |
| `vite` | ^8.0.12 | Dev server & bundler |
| `@vitejs/plugin-react` | ^6.0.1 | React Fast Refresh (Oxc-based) |
| `tailwindcss` | ^3.4.17 | Utility-first CSS + custom `@layer components` |
| `postcss` + `autoprefixer` | — | CSS pipeline |

**Scripts** (`package.json`):
- `npm run dev` — Vite dev server
- `npm run build` — `tsc && vite build`
- `npm run lint` — ESLint
- `npm run preview` — production preview

**Path alias:** `@/` → `src/`

### State Management

| Library | Usage |
|---|---|
| `@tanstack/react-query` ^5.101 | All server/async state |
| `@tanstack/react-query-devtools` | Dev-only query inspector |
| `zustand` ^5.0.14 | `authStore` (persisted) + `uiStore` (`currentModule` for sidebar context) |

**Query defaults** (`src/lib/queryClient.ts`):
- `staleTime`: 5 minutes
- `refetchOnWindowFocus`: false
- `retry`: 1 (queries), 0 (mutations)

### Routing

| Library | Usage |
|---|---|
| `react-router-dom` ^7.17 | `BrowserRouter`, nested routes, split layout (hub vs AppShell) |

### Data Fetching & API

| Library | Usage |
|---|---|
| `axios` ^1.17 | HTTP client with interceptors |
| `createCrudService` | Generic REST CRUD + pagination normalization |
| Custom `*Api` objects | Shipments (nested), users, roles, permissions, attachments |

### Forms & Validation

| Library | Usage |
|---|---|
| `react-hook-form` ^7.78 | Form state + `useFieldArray` for containers |
| `@hookform/resolvers` ^5.4 | Zod resolver bridge |
| `zod` ^4.4.3 | Schema validation (Arabic error messages) |

### UI Components & Tables

| Library | Usage |
|---|---|
| `@radix-ui/react-dialog` | Dialog + Sheet primitives |
| `@radix-ui/react-label`, `@radix-ui/react-slot` | Accessible primitives |
| `class-variance-authority` | Button variants (in `button-variants.ts`) |
| `clsx` + `tailwind-merge` | `cn()` utility |
| `tailwindcss-animate` | `fade-in`, `slide-up` animations |
| `lucide-react` | Icons throughout |
| `@tanstack/react-table` ^8.21 | Shipments data table |
| `sonner` ^2.0.7 | Toast notifications |
| `date-fns` ^4.4 | Available; dates mostly `toLocaleDateString('ar-SA')` |

---

## 3. UI/UX & Styling Architecture

### Styling Approach

**Tailwind CSS** with a **custom navy-branded design system**:

- CSS variables in `src/index.css` — navy scale, slate neutrals, semantic colors, surfaces, shadows.
- `tailwind.config.js` — `navy` color scale, `brand: #1B4F9C`, gradients, custom shadows/animations.
- **Component layer classes**: `.card`, `.card-hover`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.input`, `.badge-*`, `.table-*`, `.kpi-card`, `.section-label`.
- **Fonts**: `Cairo` (primary), `IBM Plex Mono` (`.mono`).
- **Dark mode** configured but **not implemented**.

### RTL & Localization

- `index.html`: `<html lang="ar" dir="rtl">`
- All copy in **Arabic**.
- Dates: Gregorian via `toLocaleDateString('ar-SA')`; Hijri via custom `HijriDatePicker` component.
- Pagination chevrons swapped for RTL.

### Navigation UX (Module Hub)

```
/login → authenticate
   ↓
/ (DashboardPage) — module picker grid, NO sidebar
   ↓ user clicks module card
/module-route (AppShell) — contextual sidebar for that module only
   ↓
/module pages with shared header (breadcrumb, search placeholder)
```

- **Module picker**: 9 cards defined in `DASHBOARD_MODULES` — customs, daily-updates, clients, transport, yards, container-extension, finance, admin, tasks.
- **Contextual sidebar**: reads `uiStore.currentModule`, shows nav from `MODULE_NAV_CONFIG`. Auto-syncs module from URL via longest-prefix match in `getModuleIdFromPath()`.
- **Home link** in sidebar always returns to `/` (module picker).

### Design System Components

#### shadcn primitives (`src/components/ui/`)

| Component | File | Notes |
|---|---|---|
| `Button` | `button.tsx` + `button-variants.ts` | CVA variants split into separate file |
| `Input` | `input.tsx` | Standard text input |
| `Label` | `label.tsx` | Radix Label |
| `Dialog` | `dialog.tsx` | Used for container CRUD in detail tab |
| `Sheet` | `sheet.tsx` | Available but shipment create now uses full page |

#### Shared components (`src/components/shared/`)

| Component | Purpose |
|---|---|
| `Pagination` | Primary pagination with page numbers + Arabic labels |
| `EmptyState` | Illustrated empty list state |
| `StatusBadge` | Semantic status pill |
| `TransactionBadge` | Shipment transaction type badge |
| `TableSkeleton` | Loading skeleton for tables |
| `ListPageShell` | Stub page wrapper (supports `icon`, `description`) |
| `ModuleStubPage` | Standard "قيد التطوير" placeholder for new modules |
| `FormSection` | Grouped form section with title |
| `EnglishNameCell` | Bilingual name display in tables |
| `HijriDatePicker` | Custom Hijri calendar picker for shipment dates |
| `TablePagination` | Legacy — unused |

#### Layout (`src/components/layout/`)

| Component | Purpose |
|---|---|
| `AppShell` | Module layout — fixed sidebar + sticky header + `<Outlet />` |
| `Sidebar` | Contextual module nav driven by `uiStore.currentModule` |
| `BreadcrumbNav` | Header breadcrumb with smart label resolution |

### Layout Pattern

```
┌─ DashboardPage (/) ─────────────────────────────────────┐
│  Header (logo, user, logout)                            │
│  Welcome banner + module card grid (3 cols)             │
│  Footer                                                 │
└─────────────────────────────────────────────────────────┘

┌─ AppShell (/shipments, /clients, etc.) ─────────────────┐
│  ┌──────────────┐  ┌──────────────────────────────────┐ │
│  │ Sidebar      │  │ Sticky header (breadcrumb)       │ │
│  │ (module nav) │  ├──────────────────────────────────┤ │
│  │ fixed right  │  │ <main> — page content            │ │
│  │ w-64 navy    │  │                                   │ │
│  └──────────────┘  └──────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Recurring UI Patterns

1. **Module hub pages**: icon header + quick-link cards (CustomsPage) or `ModuleStubPage`.
2. **List pages**: title + count → action bar (search + filters) → stats cards (shipments) → table → `Pagination`.
3. **Multi-step forms**: step indicator bar + per-step validation + next/prev navigation (ShipmentFormPage).
4. **Detail pages with tabs**: horizontal tab bar → tab content component (ShipmentDetailPage).
5. **Inline CRUD tabs**: table + Dialog form for add/edit (containers tab).
6. **Status badges**: dynamic color from API `color` field or semantic `.badge-*` classes.
7. **Delete confirmation**: native `confirm()` before delete mutations.
8. **Error states**: icon + message + retry button (shipments list).

---

## 4. Directory Structure & Architecture

### Root Layout

```
logistics-erp vite/
├── index.html
├── package.json            # name: logistics-flow-erp
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.app.json
├── eslint.config.js
├── .env.example            # VITE_API_URL
└── src/
    ├── main.tsx
    ├── index.css
    ├── vite-env.d.ts
    ├── config/
    │   └── moduleNavigation.ts   # Module sidebar config + path matching
    ├── components/         # Shared UI + layout
    ├── features/           # Domain modules
    ├── hooks/
    ├── lib/
    ├── providers/
    ├── routes/
    ├── store/
    └── types/
```

### `src/` Detailed Map

```
src/
├── config/
│   └── moduleNavigation.ts     # MODULE_NAV_CONFIG, getModuleIdFromPath, getModuleNav
│
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx
│   │   ├── Sidebar.tsx         # Contextual module sidebar
│   │   └── BreadcrumbNav.tsx
│   ├── shared/                 # Pagination, EmptyState, ModuleStubPage, HijriDatePicker, etc.
│   ├── ui/                     # button, button-variants, input, label, dialog, sheet
│   └── UnauthorizedPage.tsx
│
├── features/
│   ├── auth/                   # Login, hooks, schemas, types
│   │
│   ├── dashboard/
│   │   ├── pages/DashboardPage.tsx    # Module picker hub (active entry point)
│   │   ├── constants/modules.ts       # DASHBOARD_MODULES card definitions
│   │   ├── components/
│   │   │   ├── ModuleCard.tsx         # Clickable module card
│   │   │   ├── KpiCard, RecentShipments, QuickActions, etc.  # LEGACY — unused
│   │   │   └── DashboardLayout, Sidebar  # LEGACY — unused
│   │   └── hooks/useDashboardStats.ts # Exists but not wired to current dashboard
│   │
│   ├── customs/
│   │   └── components/CustomsPage.tsx       # Hub with quick links
│   │
│   ├── daily-updates/          # ModuleStubPage
│   ├── transport/              # ModuleStubPage
│   ├── yards/                  # ModuleStubPage
│   ├── container-extension/    # ModuleStubPage
│   ├── tasks/                  # ModuleStubPage
│   ├── admin/                  # ModuleStubPage + links to users/roles
│   ├── notifications/          # ListPageShell — NOT ROUTED
│   │
│   ├── shipments/
│   │   ├── api/                # CRUD + containers, statusLogs, attachments
│   │   ├── components/
│   │   │   ├── ShipmentsPage.tsx          # List + filters + stats
│   │   │   ├── ShipmentFormPage.tsx       # 6-step create/edit wizard
│   │   │   ├── ShipmentDetailPage.tsx     # Tabbed detail view
│   │   │   ├── ShipmentContainersTab.tsx  # Container CRUD dialog
│   │   │   ├── ShipmentStatusLogsTab.tsx  # Status log timeline + add form
│   │   │   ├── ShipmentAttachmentsTab.tsx # File upload/list/delete
│   │   │   ├── ShipmentTable.tsx
│   │   │   ├── ShipmentStatsCards.tsx
│   │   │   ├── ShipmentStatusBadge.tsx
│   │   │   └── ColoredBadge.tsx
│   │   ├── hooks/              # useShipments, useCreate/Update/DeleteShipment,
│   │   │                       # useContainers, useStatusLogs, useAttachments,
│   │   │                       # useLatestShipmentNumber, useShipmentColumns
│   │   ├── schemas/            # shipment, container, statusLog schemas
│   │   ├── types/              # Shipment, Container, StatusLog, Attachment, ShipmentFilterParams
│   │   └── utils/              # shipmentFormUtils, containerSync, shipmentTableConstants
│   │
│   ├── clients/                # Full CRUD — list, form, detail + clientEnums utils
│   ├── agents/                 # Full CRUD — re-exports master-data hooks
│   ├── ports/                  # List + form pages; hooks in master-data
│   ├── terminals/              # List + form pages; hooks in master-data
│   ├── drivers/                # List page — routed, not in module nav
│   ├── finance/                # ListPageShell stub
│   │
│   ├── master-data/
│   │   ├── api/index.ts        # All CRUD services incl. clearance + vessel statuses
│   │   ├── components/         # Stubs: Suppliers, FreightForwarders, ShippingLines, ShipmentStatuses
│   │   ├── hooks/              # usePorts, useTerminals, useAgents, useClearanceStatuses,
│   │   │                       # useVesselStatuses, useClients (re-export), etc.
│   │   └── types/index.ts      # All master entity interfaces + enums
│   │
│   ├── users/                  # API + hooks ready; UsersPage stub
│   ├── roles/                  # API + hooks ready; RolesPage stub
│   └── permissions/            # API + hooks only
│
├── lib/                        # axios, apiConfig, genericCrudService, normalizePagination, query-keys
├── providers/AppProviders.tsx
├── routes/AppRoutes.tsx        # Split: DashboardPage at /, AppShell for modules
├── store/                      # authStore (gsl-auth-storage), uiStore (currentModule)
└── types/                      # api.type.ts, global.type.ts
```

### Module Navigation Config

Defined in `src/config/moduleNavigation.ts`:

| Module ID | Title | Home Route | Sidebar Items |
|---|---|---|---|
| `customs` | التخليص الجمركي | `/customs` | overview, shipments, ports, terminals |
| `daily-updates` | التحديث اليومي | `/daily-updates` | daily-updates |
| `clients` | العملاء | `/clients` | clients, suppliers, agents |
| `transport` | النقل | `/transport` | transport |
| `yards` | الساحات | `/yards` | yards |
| `container-extension` | تمديد الحاويات | `/container-extension` | container-extension |
| `finance` | الحسابات | `/finance` | finance |
| `admin` | الإدارة | `/admin` | overview, users, roles, settings |
| `tasks` | مهامي | `/tasks` | tasks |

Module detection uses **longest-prefix URL matching** — e.g. `/clients/5/edit` → `clients` module.

### Data Flow Architecture

```
Component
  └─► custom hook (useShipments, useClients, etc.)
        └─► React Query (cache key from query-keys.ts)
              └─► API layer (service / axiosInstance)
                    └─► Axios interceptor (auth header, envelope unwrap)
                          └─► Laravel API /api/v1
                              └─► normalizePaginatedResponse (CRUD lists)
```

**Shipment create with containers:**
```
ShipmentFormPage submit
  → useCreateShipment (POST /shipments)
  → createContainersForShipment (POST containers)
  → invalidate shipmentKeys + toast
```

---

## 5. Core Data Models & State Management

### Global Types (`src/types/api.type.ts`)

```typescript
BaseEntity       → { id, created_at, updated_at }
CreateInput<T>   → Omit<T, keyof BaseEntity>
UpdateInput<T>   → Partial<CreateInput<T>>
PaginationParams → { page?, per_page?, search?, sort_by?, sort_dir?, status? }
PaginatedResponse<T> → { data: T[], meta: PaginatedMeta, links: PaginatedLinks }
```

### Pagination Normalization

`normalizePaginatedResponse()` handles:
- `ApiResponse::paginated` → `{ items, pagination }`
- Standard Laravel → `{ data, meta, links }`
- Flat paginator fields / plain array fallback

Helpers: `getPaginatedItems()`, `getPageCount()`, `getCurrentPage()`, `getTotalCount()`.

### Entity Relationship Diagram (Conceptual)

```
                    ┌─────────────┐
                    │    User     │─── SpatieRole[] + permissions[]
                    └─────────────┘

┌─────────┐  ┌──────────┐  ┌─────────────┐     ┌──────────────────┐
│  Agent  │  │  Client  │◄─│  Shipment   │────►│ ShipmentStatus   │
└─────────┘  └──────────┘  └──────┬──────┘     └──────────────────┘
                                  │            ┌──────────────────┐
                                  │───────────►│ ClearanceStatus  │
                                  │            └──────────────────┘
                                  │            ┌──────────────────┐
                                  │───────────►│ VesselStatus     │
                                  │            └──────────────────┘
          ┌─────────────┼─────────────┬──────────────┐
          ▼             ▼             ▼              ▼
    ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐
    │Container │  │StatusLog │  │Attachment│  │ Port/Terminal│
    └──────────┘  └──────────┘  └──────────┘  │ ShippingLine │
                                               │ Driver       │
                                               └──────────────┘
```

### Primary Entities

#### Shipment (extended)
Key new fields: `port_of_entry_id`, `clearance_status_id`, `vessel_status_id`, `assigned_to`, `bayan_number`, `bayan_date_gregorian`, `bayan_date_hijri`, `transaction_date_hijri`, `expected_arrival_date`, `shipping_date`, `do_expiry_date`, `gross_weight`, `volume_cbm`, `containers_count`, `package_count`, `free_days`.
Eager-loaded: `clearance_status`, `vessel_status`, `assigned_user`, `port_of_entry`, `supplier`.

#### ClearanceStatus / VesselStatus
`{ name_ar, name_en, color, order }` — same shape as ShipmentStatus.

#### Client
Canonical in `features/clients/types/client.type.ts`. `invoice_type` may be string slug from API — use `clientEnums.ts` helpers to normalize.

#### Driver
`{ name, phone, license_number, license_expiry, status: 'active'|'inactive'|'on_trip' }` — string enum.

### Authentication Flow

```
1. LoginForm → POST /auth/login → token
2. GET /auth/me → full user with roles + permissions
3. authStore.setAuth → persist to gsl-auth-storage
4. navigate('/') → module picker dashboard
5. On reload: useCurrentUser re-fetches /auth/me if token exists
6. 401 → wipe token + storage → /login
7. Logout → POST /auth/logout → clear store + query cache → /login
```

### Zustand Stores

#### `authStore`
- Persisted key: `gsl-auth-storage` (partializes `user` + `isAuthenticated`)
- Token: `localStorage.auth_token`
- Methods: `setAuth`, `logout`, `hasRole`, `hasPermission`, `hasAnyPermission`
- Super-roles: `admin`, `super-admin`

#### `uiStore`
- `currentModule: string` — active module ID for contextual sidebar (default `'dashboard'`)
- `setCurrentModule(module)` — called by ModuleCard click and Sidebar URL sync
- `sidebarOpen` / `toggleSidebar` — legacy, unused by current layout

### React Query Key Registry (`lib/query-keys.ts`)

Standard CRUD keys via `createQueryKeys(entity)` for: agents, clients, suppliers, freight-forwarders, ports, terminals, shipping-lines, shipment-statuses, **clearance-statuses**, **vessel-statuses**, drivers, users, roles, permissions.

**Shipment nested keys:**
```
['shipments', shipmentId, 'containers']
['shipments', shipmentId, 'status-logs']
['shipments', shipmentId, 'attachments']
['shipments', 'list', 'latest-number']   # useLatestShipmentNumber
```

**Auth:** `authKeys.me` → `['auth', 'me']`

---

## 6. Key Components & Routes

### Routing Structure (`src/routes/AppRoutes.tsx`)

**Two layout groups:**

```
/login                          → LoginPage (public)
/unauthorized                   → UnauthorizedPage (public)

/ (ProtectedRoute)
└── DashboardPage               → Module picker (NO AppShell)

(ProtectedRoute → AppShell)
├── /shipments                  → ShipmentsPage
├── /shipments/create           → ShipmentFormPage (create)
├── /shipments/:id              → ShipmentDetailPage
├── /shipments/:id/edit         → ShipmentFormPage (edit)
├── /clients, /clients/create, /clients/:id, /clients/:id/edit
├── /agents, /agents/create, /agents/:id, /agents/:id/edit
├── /drivers                    → DriversPage
├── /finance                    → FinancePage (stub)
├── /suppliers                  → SuppliersPage (stub)
├── /ports, /ports/create, /ports/:id/edit
├── /terminals, /terminals/create, /terminals/:id/edit
├── /freight-forwarders         → stub
├── /shipping-lines             → stub
├── /shipment-statuses          → stub
├── /users, /roles              → stubs
├── /customs                    → CustomsPage (hub)
├── /daily-updates              → stub
├── /transport                  → stub
├── /yards                      → stub
├── /container-extension        → stub
├── /admin                      → AdminPage (stub + links)
├── /tasks                      → stub
├── /settings                   → inline placeholder
└── /reports                    → inline placeholder
```

### Page Responsibilities

| Page | Responsibility | Maturity |
|---|---|---|
| `DashboardPage` | Module picker grid | ✅ Complete |
| `CustomsPage` | Customs hub with quick links | ✅ Hub only |
| `ShipmentsPage` | List + filters + stats + CRUD nav | ✅ Complete |
| `ShipmentFormPage` | 6-step create/edit wizard + container sync | ✅ Complete |
| `ShipmentDetailPage` | Tabbed detail (details/containers/logs/attachments) | ✅ Complete |
| `ClientsListPage` / Form / Detail | Full client CRUD | ✅ Complete |
| `AgentsListPage` / Form / Detail | Full agent CRUD | ✅ Complete |
| `PortsListPage` / `PortFormPage` | Port CRUD | ✅ Complete |
| `TerminalsListPage` / `TerminalFormPage` | Terminal CRUD | ✅ Complete |
| `DriversPage` | Driver list | ⚠️ Built, not in module nav |
| `TransportPage`, `YardsPage`, etc. | Module stubs | ❌ Stub |
| `FinancePage`, `UsersPage`, `RolesPage` | Placeholders | ❌ Stub |
| `AdminPage` | Stub + nav links to users/roles | ⚠️ Partial |
| `LoginPage` | Auth | ✅ Complete |

### Shipment Form Wizard Steps

| Step | Label | Key Fields |
|---|---|---|
| 1 | البيانات الأساسية والموانئ | transaction_number, type, dates (incl. Hijri), cargo, ports |
| 2 | الأطراف المعنية | client, agent, supplier, freight forwarder, shipping line |
| 3 | بيانات الشحن | BL, vessel, voyage, weights, containers count, Bayan |
| 4 | الحالة والدفع | shipment/clearance/vessel status, customs payment, invoice, assigned user/driver |
| 5 | الحاويات | inline container array (useFieldArray) |
| 6 | الملاحظات والحفظ | notes + submit |

---

## 7. Development Standards & Conventions

### File Naming

| Pattern | Example |
|---|---|
| Pages | `*Page.tsx`, `*ListPage.tsx`, `*FormPage.tsx`, `*DetailPage.tsx` |
| Hooks | `use*.ts` / `use*.tsx` |
| API | `*Service.ts`, `*.api.ts`, verb-named files |
| Types | `*.type.ts` or `*.types.ts` |
| Schemas | `*.schema.ts` |
| Utils | `*Utils.ts`, `*Sync.ts`, `*Constants.ts` |
| Config | `moduleNavigation.ts`, `modules.ts` |

### Import Conventions

- Use `@/` path alias.
- Client types: `@/features/clients/types/client.type` (canonical).
- Master-data hooks re-exported in feature folders (agents, clients).
- Port/Terminal pages import hooks from `@/features/master-data/hooks/`.
- Module config: `@/config/moduleNavigation`.

### Hook Pattern (Standard CRUD)

Same template as before — full CRUD hooks for clients, agents, ports, terminals, clearance/vessel statuses.

### Form Patterns

- **Route-based forms**: ClientFormPage, AgentFormPage, PortFormPage — dedicated routes.
- **Multi-step wizard**: ShipmentFormPage — step validation via `STEP_FIELDS` map, `trigger()` per step.
- **Inline field arrays**: containers in shipment wizard via `useFieldArray`.
- **Hijri dates**: `HijriDatePicker` component bound to string fields (`YYYY-MM-DD` Hijri format).
- **Enum normalization**: `clientEnums.ts` for string slug ↔ integer enum conversion.

### Error Handling Pattern

1. Axios interceptor — 401/403 global redirect.
2. Mutations — `getValidationErrors` → toast first field error.
3. Page queries — error UI with retry button (shipments) or generic message.
4. Default fallback: `'حدث خطأ غير متوقع'`.

### Pagination Pattern

- `useState(1)` for page; pass `{ page, per_page, ...filters }` to query.
- Extract via `getPaginatedItems`, `getTotalCount`.
- UI: `<Pagination meta={data?.meta} onPageChange={setPage} />`.

### Adding a New Module

1. Add entry to `DASHBOARD_MODULES` in `features/dashboard/constants/modules.ts`.
2. Add nav config to `MODULE_NAV_CONFIG` in `config/moduleNavigation.ts`.
3. Create feature folder with page component (use `ModuleStubPage` for stubs).
4. Register route in `AppRoutes.tsx` inside AppShell group.
5. Add breadcrumb label in `BreadcrumbNav` `ROUTE_LABELS` if needed.

---

## 8. Backend API Contract

### Configuration

```typescript
// src/lib/apiConfig.ts
baseURL: import.meta.env.VITE_API_URL || 'http://logistics.test/api/v1'
timeout: 15_000
storageKeys: { token: 'auth_token', authStore: 'gsl-auth-storage' }
```

### Response Envelope

```json
{ "success": true, "message": "...", "data": { ... }, "locale": "ar", "errors": { ... } }
```

Paginated lists may use `{ items, pagination }` or `{ data, meta, links }` — both normalized client-side.

### Endpoint Map (`API_ROUTES`)

| Resource | Endpoints |
|---|---|
| Auth | `/auth/login`, `/auth/logout`, `/auth/me`, etc. |
| Users / Roles / Permissions | Standard CRUD + sync endpoints |
| Clients / Suppliers / Agents | `/clients`, `/suppliers`, `/agents` |
| Ports / Terminals | `/ports`, `/terminals` |
| Freight Forwarders / Shipping Lines | `/freight-forwarders`, `/shipping-lines` |
| Shipment Statuses | `/shipment-statuses` |
| **Clearance Statuses** | `/clearance-statuses` |
| **Vessel Statuses** | `/vessel-statuses` |
| Shipments | `/shipments`, `/shipments/:id`, nested containers/status-logs |
| Attachments | `/attachments` |
| Dashboard | `/dashboard/stats` (hook exists, not used in current dashboard) |
| Drivers | `/drivers` (hardcoded in getDrivers.ts) |

### HTTP Methods

| Operation | Method | Notes |
|---|---|---|
| List | GET | Query: page, per_page, search, sort_by, sort_dir, status + entity filters |
| Detail | GET | `/resource/:id` |
| Create | POST | Body = create input |
| Update (CRUD) | PUT | Full/partial update |
| Update (users) | PATCH | Status, profile |
| Delete | DELETE | Named `remove` in services |
| Attachment upload | POST | `multipart/form-data` |

---

## 9. Implementation Status & Known Gaps

### Feature Maturity Matrix

| Feature | API | Hooks | UI | Routed | In Module Nav |
|---|---|---|---|---|---|
| Module hub dashboard | — | — | ✅ | ✅ | — |
| Auth (login/logout) | ✅ | ✅ | ✅ | ✅ | — |
| Shipments full CRUD | ✅ | ✅ | ✅ | ✅ | ✅ (customs) |
| Shipment containers/logs/attachments | ✅ | ✅ | ✅ | — | — |
| Clients CRUD | ✅ | ✅ | ✅ | ✅ | ✅ |
| Agents CRUD | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ports / Terminals CRUD | ✅ | ✅ | ✅ | ✅ | ✅ (customs) |
| Customs hub | — | — | ✅ | ✅ | ✅ |
| Drivers list | ✅ | ✅ | ✅ | ✅ | ❌ |
| Daily updates / Transport / Yards / Container ext / Tasks | — | — | ❌ stub | ✅ | ✅ |
| Finance | ✅ | ✅ | ❌ stub | ✅ | ✅ |
| Suppliers / Fwd / ShippingLines / Statuses | ✅ | ✅ | ❌ stub | ✅ | partial |
| Users / Roles | ✅ | ✅ | ❌ stub | ✅ | ✅ (admin) |
| Admin hub | — | — | ⚠️ stub | ✅ | ✅ |
| Notifications | — | — | ❌ | ❌ | ❌ |
| Settings / Reports | — | — | ⚠️ placeholder | ✅ | ✅ (admin) |

### Known Issues / Tech Debt

1. **No permission enforcement** in module nav or routes — all authenticated users see all modules.
2. **`/drivers` routed** but not in any module sidebar — only reachable via direct URL or shipment form dropdown.
3. **`NotificationsPage` exists** but has no route.
4. **Legacy dashboard components** — KpiCard, RecentShipments, QuickActions, DashboardLayout, old Sidebar — orphaned, not imported.
5. **`useDashboardStats` hook** exists but current DashboardPage is module picker, not stats dashboard.
6. **Master data stubs** — Suppliers, FreightForwarders, ShippingLines, ShipmentStatuses still use ListPageShell.
7. **Users/Roles pages** — stubs despite full API+hooks.
8. **Operational modules** — transport, yards, daily-updates, container-extension, tasks are all ModuleStubPage placeholders.
9. **Header quick-search / notifications** — UI placeholders in AppShell, non-functional.
10. **Client vs Supplier invoice_type** — string slug vs integer enum inconsistency.
11. **Driver status** — string enum vs integer EntityStatus elsewhere.
12. **Duplicate legacy API** — `features/clients/api/getClients.ts` unused.
13. **Dark mode** configured but not implemented.
14. **No shadcn Select** — all dropdowns are native `<select>`.

### Backend Assumptions

- Laravel 10+ with Sanctum token auth.
- Spatie Laravel Permission for RBAC.
- Arabic locale support (`locale` in envelope).
- Local dev: `http://logistics.test/api/v1`.
- Bilingual entity names throughout.
- Paginated responses may use custom `ApiResponse::paginated` shape.
- Hijri date fields stored as strings from frontend.

---

## 10. Quick Reference for Common Tasks

### Add a New Business Module

1. Add card to `DASHBOARD_MODULES` in `features/dashboard/constants/modules.ts`.
2. Add sidebar config to `MODULE_NAV_CONFIG` in `config/moduleNavigation.ts`.
3. Create `features/<module>/components/<Module>Page.tsx` (use `ModuleStubPage` for stubs).
4. Register route in `AppRoutes.tsx` inside the AppShell group.
5. Optionally add breadcrumb label in `BreadcrumbNav`.

### Add a New Master Data Entity

1. Add interface to `features/master-data/types/index.ts`.
2. Add service in `features/master-data/api/index.ts` via `createCrudService`.
3. Add query keys in `lib/query-keys.ts`.
4. Create hooks in `features/master-data/hooks/use<Entity>.ts` (full CRUD).
5. Build list + form pages (dedicated feature folder or master-data/components).
6. Wire into relevant module nav in `moduleNavigation.ts`.

### Add a Shipment Field

1. Add to `Shipment` interface in `features/transport/types/shipment.type.ts` (and `transportShipment.type.ts` if the intake payload needs it).
2. Add to the Zod schema in `features/transport/schemas/transportShipment.schema.ts`.
3. Add the input in `features/transport/components/shipments/TransportShipmentHeaderFields.tsx` (used by the create and edit pages).
4. Show it where needed in the transport order / container workspace screens.

### Run the Project

```bash
npm install
npm run dev
```

Copy `.env.example` → `.env` and set `VITE_API_URL`.

---

## Appendix: Key File Index

| Concern | Primary File(s) |
|---|---|
| App entry | `src/main.tsx` |
| Providers | `src/providers/AppProviders.tsx` |
| Routes | `src/routes/AppRoutes.tsx`, `src/routes/routeGuards.tsx` |
| Module config | `src/config/moduleNavigation.ts`, `src/features/dashboard/constants/modules.ts` |
| Module hub | `src/features/dashboard/pages/DashboardPage.tsx`, `ModuleCard.tsx` |
| Layout shell | `src/components/layout/AppShell.tsx` |
| Navigation | `src/components/layout/Sidebar.tsx`, `BreadcrumbNav.tsx` |
| Auth state | `src/store/authStore.ts`, `src/hooks/useAuth.ts` |
| Module state | `src/store/uiStore.ts` |
| HTTP client | `src/lib/axios.ts`, `src/lib/apiConfig.ts` |
| CRUD factory | `src/lib/genericCrudService.ts` |
| Pagination | `src/lib/normalizePagination.ts`, `src/components/shared/Pagination.tsx` |
| Query keys | `src/lib/query-keys.ts` |
| New transport request | `src/features/transport/components/shipments/TransportShipmentCreatePage.tsx` |
| Transport order | `src/features/transport/components/orders/TransportOrderDetailsPage.tsx` |
| Container workspace | `src/features/transport/components/container-workspace/TransportContainerWorkspacePage.tsx` |
| Client enums | `src/features/clients/utils/clientEnums.ts` |
| Hijri picker | `src/components/shared/HijriDatePicker.tsx` |
| Master types | `src/features/master-data/types/index.ts` |
| Styling | `src/index.css`, `tailwind.config.js` |
| UI primitives | `src/components/ui/*` |

---

*End of AI Project Context document.*

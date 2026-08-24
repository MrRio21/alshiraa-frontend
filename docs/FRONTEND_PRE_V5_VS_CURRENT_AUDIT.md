# Frontend Pre-V5 vs Current — Historical UI Regression Audit

> Logistics Flow ERP — Frontend only  
> Audit type: **Git-based comparison (no code changes)**  
> Date: 2026-08-08  
> Compared: `BASE_COMMIT` (last committed pre-V5 frontend) ↔ current working tree (HEAD + uncommitted V5 work)

---

## A. Git comparison point

| Field | Value |
|-------|--------|
| **BASE_COMMIT** | `b93dcaa1f1f8fa984dc163ba2d1b8900b16a1bd2` |
| Short | `b93dcaa` |
| Date | 2026-07-27 02:05:16 +0300 |
| Message | `transport module` |
| Branch at audit | `main` (HEAD = `b93dcaa`, same as `origin/main`) |

### Why this commit

Repo history is only **4 commits**:

1. `f2f7063` — first commit (2026-07-09)
2. `f2a6476` — init yards (2026-07-10)
3. `f2ade7c` — init daily update (2026-07-14)
4. `b93dcaa` — transport module (2026-07-27) ← **HEAD**

There is **no committed “Frontend V5” commit**. All V5 work lives in the **uncommitted working tree** (~285 changed paths vs HEAD).

Therefore the last stable committed Frontend before V5 work is confidently:

**`BASE_COMMIT = b93dcaa`**

Evidence:
- V5 docs (`FRONTEND_V5_*`) are untracked and dated Aug 2026.
- `git diff HEAD -- src/routes/AppRoutes.tsx` alone is +638/−139 lines of V5 routing.
- No checkout/reset was performed; comparison used `git show HEAD:…` and working-tree files.

---

## B. Executive Summary

| Metric | Count |
|--------|------:|
| Old module cards | **9** |
| Current module cards | **7** |
| Removed module cards | **2** (`daily-updates`, `container-extension`) |
| Added module cards | **0** |
| Old route `path=` entries | **84** |
| Current route `path=` entries | **107** |
| Removed routes | **11** |
| Added routes | **34** *(net +23)* |
| Deleted `*Page.*` files from disk | **4** |
| Page files still on disk but route-removed (unreachable) | **6+** (Daily Updates, Attachment Names ×2, Container Extension, old Drivers, …) |
| New `*Page.*` files vs BASE | **26** |
| Tracked deleted files under `src/features` | **24** (shipments 5, transport 13, agents 4, master-data 1, yards 1) |

**Verdict:** V5 upgraded API compatibility and expanded workflow tabs, but also **hid/removed operational UX** (Daily Updates hub, multi-step Shipment create, rich list filters, Yard inbound/outbound nav, Transport locations) without always providing equivalent UX.

---

## C. Dashboard / Modules comparison

**Sources:**
- Old: `git show HEAD:src/features/dashboard/constants/modules.ts`
- Current: `src/features/dashboard/constants/modules.ts`
- Cards rendered via `ModuleCard` / `DashboardHome` (files unchanged structurally; data from `DASHBOARD_MODULES`)

| Old Module | Icon (old) | Old Route | Permission (old) | Current Status | New Location | What Changed |
|------------|------------|-----------|------------------|----------------|--------------|--------------|
| التخليص الجمركي | Shield | `/shipments` | none | **Unchanged** | `/shipments` | Still present |
| التحديث اليومي | ClipboardList | `/daily-updates` | none | **Removed** from dashboard | Shipment Detail → tab `updates` (different API/UX) | Card + module nav removed; files remain orphaned |
| البيانات الأساسية | Users | `/clients` | none | **Unchanged** | `/clients` | Still present; nav items inside module expanded |
| النقل | Truck | `/transport` | carriers/drivers/vehicles/locations | **Modified** | `/transport` | Permission gate expanded to include requests/orders/trips; locations removed from required set |
| الساحات | Warehouse | `/yards` | none | **Modified** | `/yards` | Added `requiredAnyPermission` (yards / yard-entries / yard-service-rates) |
| تمديد الحاويات | Container | `/container-extension` | none | **Removed** | — | Out of V1/V5 scope per later docs; files remain |
| الحسابات | Wallet | `/finance` | none | **Unchanged** | `/finance` | Placeholder still |
| الإدارة | Settings | `/admin` | users/roles/permissions | **Unchanged** | `/admin` | Still present |
| مهامي | CheckSquare | `/tasks` | none | **Unchanged** | `/tasks` | Placeholder still |

### Module card summary

- **Still present:** customs, clients, transport, yards, finance, admin, tasks  
- **Removed:** daily-updates, container-extension  
- **Added:** none  
- **Permission-gated newly:** yards (was open to all authenticated users)

---

## D. Routes comparison

**Method:** extract unique `path="…"` from `AppRoutes.tsx` at BASE vs working tree.

### Removed routes (11)

| Old Route | Current Route/Location | Status | Notes |
|-----------|------------------------|--------|-------|
| `drivers` | `/transport/drivers` | **Replaced** | Old `DriversPage` (`/drivers` → `/drivers` API) superseded |
| `attachment-names` | `/document-types` | **Replaced** *(partial)* | Not 1:1 functionally |
| `attachment-names/create` | `/document-types/create` | **Replaced** | |
| `attachment-names/:id/edit` | `/document-types/:id/edit` | **Replaced** | |
| `shipment-statuses` | `/shipment-update-statuses` | **Replaced** | Page file deleted; new master data feature |
| `daily-updates` | Shipment Detail → Updates tab | **Hidden / Moved** | Route removed; folder intact |
| `container-extension` | — | **Removed** | Stub page file remains |
| `transport/locations` | — | **Removed** | Pages + service deleted |
| `transport/locations/create` | — | **Removed** | |
| `transport/locations/:id` | — | **Removed** | |
| `transport/locations/:id/edit` | — | **Removed** | |

### Added routes (34) — grouped

| Area | Paths | Status |
|------|-------|--------|
| Contracts | `contracts`, create/edit/:id | **Added** |
| Geo MD | `countries*`, `cities*` | **Added** |
| Profile | `profile` | **Added** |
| Suppliers CRUD | `suppliers/create`, `suppliers/:id/edit` | **Added** (list existed) |
| FF / Shipping lines CRUD | `freight-forwarders/*`, `shipping-lines/*` create/edit | **Added** (list existed as master-data pages) |
| Document / Charge / Update statuses | `document-types*`, `charge-types*`, `shipment-update-statuses*` | **Added** |
| Transport Requests | `transport/requests*` | **Added** |
| Transport Trips | `transport/trips*`, `transport/orders/:orderId/trips/create` | **Added** |

### Notable unchanged / redirect

| Old Route | Current | Status | Notes |
|-----------|---------|--------|-------|
| `customs` | Navigate → `/shipments` | **Unchanged** | Redirect kept |
| `settings/yard-service-rates` | Navigate → `/yard-service-rates` | **Unchanged** | |
| `yards/dashboard`, `yards/inbound`, `yards/outbound` | same paths | **Still exists but nav-hidden** | Routes remain; sidebar no longer links them |
| `shipments`, create, edit, detail | same | **Unchanged path / Changed UI** | UX rewrite |

### Full status table (high-signal)

| Old Route | Current Route/Location | Status | Notes |
|-----------|------------------------|--------|-------|
| `/shipments*` | `/shipments*` | Unchanged path | UI rewritten |
| `/daily-updates` | Detail tab `updates` | Hidden + Replaced (API) | Not equivalent UX |
| `/container-extension` | — | Removed | Out of scope |
| `/drivers` | `/transport/drivers` | Replaced | Different API |
| `/attachment-names*` | `/document-types*` | Replaced | Different fields/purpose |
| `/shipment-statuses` | `/shipment-update-statuses` | Replaced | File deleted |
| `/transport/locations*` | — | Removed | Deleted from V5 transport |
| `/transport/orders` | `/transport/orders` | Renamed meaning | Was “طلبات النقل”; now “أوامر النقل”; requests are separate |
| `/yards/inbound` | still routed | Still exists but unreachable via nav | Nav trimmed |
| `/yards/outbound` | still routed | Still exists but unreachable via nav | Nav trimmed |
| `/yards/dashboard` | still routed | Still exists but unreachable via nav | homeRoute changed `/yards/dashboard` → `/yards` |

---

## E. Navigation comparison

### Sidebar (`Sidebar.tsx`)

Diff vs BASE is small (+5/−2): user block became `NavLink` to `/profile`.  
Module items still come from `moduleNavigation.ts` via `getModuleNav` / permission filter.

### `moduleNavigation.ts`

| Change | Detail |
|--------|--------|
| Removed modules | `daily-updates`, `container-extension` |
| Customs items | Added `/contracts` |
| Master data | Added countries, cities, shipping-lines, freight-forwarders, document-types, charge-types, shipment-update-statuses; **removed** attachment-names; permissions added on almost every item |
| Transport | Added requests + trips; **removed** locations; renamed orders label role (طلبات→أوامر) |
| Yards | Collapsed from 5 items (dashboard/inbound/outbound/yards/entries) to **2** (`/yards`, `/yard-entries`); homeRoute `/yards/dashboard` → `/yards` |

### Dashboard modules

See §C — two cards removed; yards/transport permission gates tightened.

### Classification of nav losses

| Item | What happened |
|------|----------------|
| Daily Updates | Disappeared from Dashboard + Sidebar; route removed |
| Container Extension | Disappeared from Dashboard + Sidebar; route removed |
| Attachment Names | Disappeared from Master Data submenu |
| Transport Locations | Disappeared from Transport submenu + hub cards |
| Yard Inbound / Outbound / Dashboard | Disappeared from Sidebar (routes still registered) |
| Old `/drivers` | Never was in module nav as primary; route removed |

---

## F. Deleted Pages

### `*Page.*` files present at BASE, missing now

| Page | Old path | File deleted? | Replacement? | Merged into Detail? | Feature folder? | Was in Router? | Classification |
|------|----------|---------------|--------------|---------------------|-----------------|----------------|----------------|
| `ShipmentStatusesPage` | `/shipment-statuses` | **Yes** | `ShipmentUpdateStatusesListPage` | No | master-data → new feature | Yes | **1. Intentional V5 replacement** |
| `LocationsListPage` | `/transport/locations` | **Yes** | None in V5 | No | deleted slice | Yes | **3. Out-of-scope V1 removal** *(or USER DECISION if locations still needed)* |
| `LocationFormPage` | `/transport/locations/create\|edit` | **Yes** | None | No | deleted | Yes | same |
| `LocationDetailPage` | `/transport/locations/:id` | **Yes** | None | No | deleted | Yes | same |

### Pages still on disk, router-removed (not “deleted files”)

| Page | Old route | Files exist? | Classification |
|------|-----------|--------------|----------------|
| `DailyUpdatesPage` (+ suite) | `/daily-updates` | Yes, full feature | **2. Potential UI regression** / **USER DECISION** |
| `AttachmentNamesListPage` / Form | `/attachment-names*` | Yes | **USER DECISION** (not identical to Document Types) |
| `ContainerExtensionPage` | `/container-extension` | Yes (stub) | **3. Out-of-scope V1 removal** |
| `DriversPage` (features/drivers) | `/drivers` | Yes | **4. Dead legacy cleanup** candidate (superseded by transport drivers) |

### Non-page deleted UI pieces (shipment)

| File | Role at BASE | Classification |
|------|--------------|----------------|
| `ShipmentAttachmentsStep.tsx` | Create wizard step 5 | **2. Potential UI regression** (RESTORE UI possible via Documents tab after create) |
| `ShipmentAttachmentsTab.tsx` | Detail tab | **Replaced** by `ShipmentDocumentsTab` |
| `ShipmentStatusLogsTab.tsx` | Detail tab | **Replaced / removed** (no direct status-log tab; Updates + stage history differ) |

---

## G. Pages moved or replaced

| Old | New | Nature |
|-----|-----|--------|
| Multi-step `ShipmentFormPage` wizard | Single-page `ShipmentFormPage` | **UX replacement** |
| Detail tabs: details/containers/status-logs/attachments | 10 workflow tabs | **Expanded + replaced** |
| `/daily-updates` hub | `/shipments/:id` → Updates | **Moved/hidden** (not equivalent) |
| `/attachment-names` | `/document-types` | **Partial replace** |
| `/shipment-statuses` | `/shipment-update-statuses` | **Replace** |
| Master-data list pages for FF/Shipping/Suppliers | Dedicated feature CRUD pages | **Moved/expanded** |
| `/drivers` | `/transport/drivers` | **Replace** (new API) |
| Transport hub “طلبات النقل” → `/orders` | Requests → `/requests`, Orders → `/orders` | **Split/renamed** |
| Transport Locations CRUD | Removed | **Removed** |
| Yard nav dashboard/inbound/outbound | Routes kept, nav removed | **Hidden** |

---

## H. Feature folders that still exist but are unreachable

| Folder | Files | Route? | Nav/Dashboard? | Notes |
|--------|-------|--------|----------------|-------|
| `src/features/daily-updates/**` | Full (~17 files) | **No** | **No** | Calls `/daily-updates` APIs; orphaned |
| `src/features/attachment-names/**` | Full | **No** | **No** | Orphaned master data |
| `src/features/container-extension/**` | Stub page | **No** | **No** | Orphaned |
| `src/features/drivers/**` | Old list page + `/drivers` API | **No** | **No** | Superseded by transport drivers |
| Yard inbound/outbound/dashboard pages | Exist | **Yes (direct URL)** | **No sidebar** | Reachable only by typing URL |
| `ShipmentStatsCards.tsx` | Exists (modified) | N/A | **Not used** by current `ShipmentsPage` | Dead UI component relative to list page |

Also: legacy hooks/endpoints in `master-data` for shipment/clearance/vessel statuses remain for orphan daily-updates consumers.

---

## I. Shipment Before vs After

### List (`ShipmentsPage`)

| Aspect | BASE | Current |
|--------|------|---------|
| Stats cards | `ShipmentStatsCards` shown | **Removed from page** |
| Filters | Multi-field: search, transaction_type, shipment_type, workflow status, cargo_type, status_id, client_id | **Search only** |
| Export button | Present | **Gone** |
| Table | Dedicated `ShipmentTable` + columns hook | Inline simpler table |
| Delete | Present | Present (`useDeleteShipment`) |

### Create / Edit (`ShipmentFormPage`)

| Aspect | BASE | Current |
|--------|------|---------|
| Structure | **6-step wizard** | **Single scroll form** (~461 lines vs ~1555 deleted net) |
| Steps | 1 أساسيات/موانئ → 2 أطراف → 3 شحن → 4 حاويات → 5 مرفقات → 6 مراجعة | None |
| Containers in create | Yes (step 4 + sync) | **No** — post-create Detail tab |
| Attachments in create | Yes (step 5) | **No** — Detail Documents tab |
| Status logs sync on save | Yes (`statusLogSync`) | **Removed** |
| Field model | V4-ish enums/ids (transaction_type numeric, status ids, …) | V5 fields (operation_type, shipment_mode, cargo_form, bayan_status, …) |

**Create regression (UX):** multi-step + containers + attachments during create disappeared.  
**API note:** create now posts core shipment only via `POST /shipments`.

### Detail tabs

| BASE tabs | Current tabs |
|-----------|--------------|
| تفاصيل الشحنة | نظرة عامة (+ stage/assignment sections) |
| الحاويات | الحاويات |
| سجل الحالات | — *(removed)* |
| المرفقات | المستندات *(replacement)* |
| — | سعر العقد |
| — | التخليص |
| — | المتطلبات |
| — | التحديثات |
| — | التسليم |
| — | الرسوم والدفع |
| — | جاهزية النقل |

### Containers / Documents / Updates

- **Containers:** still Detail tab; create-time management removed. Service moved to nested `shipmentContainerService`.
- **Documents:** old attachment-names + attachments tab → V5 document types + requirements + documents tab.
- **Updates:** new per-shipment Updates tab (`/shipments/{id}/updates`) — **not** the old Daily Updates dashboard.

---

## J. Transport Before vs After

| Surface | BASE | Current | Status |
|---------|------|---------|--------|
| Dashboard hub | orders, carriers, drivers, vehicles, **locations** | requests, orders, trips, carriers, drivers, vehicles | Locations removed; requests/trips added |
| Requests | *(orders served as “طلبات”)* | `/transport/requests*` full CRUD | **Added** |
| Orders | `/transport/orders*` | same paths; meaning = أوامر | **Renamed role** |
| Trips | not in BASE routes | `/transport/trips*` | **Added** |
| Drivers | `/transport/drivers*` (+ legacy `/drivers`) | `/transport/drivers*` only | Legacy route removed |
| Vehicles | present | present | Kept |
| Carriers | present | present | Kept |
| Locations | full CRUD | **Deleted** | Removed |
| POD | *(batch work after BASE; trip-level in V5)* | Trip detail tabs | In V5 scope as trip feature |
| Expenses / Billing | order billing card existed then deleted in WT | Billing readiness / expenses under order/trip flows | **Replaced pattern** |

---

## K. Yard Before vs After

| Surface | BASE | Current | Status |
|---------|------|---------|--------|
| Nav home | `/yards/dashboard` | `/yards` | Changed |
| Nav items | dashboard, inbound, outbound, yards, entries | yards, entries only | **Trimmed** |
| Routes inbound/outbound/dashboard | Registered | Still registered | **Hidden from nav** |
| List/Detail/Form | Present | Present (V5 field sync) | Modified |
| Service rates | `/yard-service-rates` | kept | Kept |

**UI regression risk:** operators lose one-click Inbound/Outbound/Dashboard unless they know URLs.

---

## L. Daily Updates analysis

| Question | Finding |
|----------|---------|
| Old page | `DailyUpdatesPage` + filters/table/form/history/share/export |
| Old route | `/daily-updates` |
| Dashboard card | Yes — id `daily-updates`, title التحديث اليومي |
| Sidebar/nav | Dedicated module with one item |
| Components | Full feature folder (api, hooks, dialogs, table, export, share) |
| Files still exist? | **Yes — unchanged vs BASE** |
| What was disabled | Route removed from `AppRoutes`; module removed from `modules.ts` + `moduleNavigation.ts` |
| V5 substitute | Shipment Detail → **Updates** tab using `/shipments/{id}/updates` + `shipment-update-statuses` |

### Functional difference (important)

Old Daily Updates = **cross-shipment operational dashboard** (`GET /daily-updates`) with vessel/clearance/customs/D.O./ground-rent columns, share, export.

New Updates = **per-shipment timeline/notes** tied to status catalog.

**Conclusion:** Not navigation-only hide. Route was removed and a *different* feature was presented as replacement. UX equivalence is **false**. Classify as **USER DECISION / RESTORE UI** candidate if ops still need the dashboard.

---

## M. Container Extension analysis

| Item | Finding |
|------|---------|
| Old page | `ContainerExtensionPage` (stub module) |
| Routes | `/container-extension` |
| Nav/Dashboard | Module card + nav module |
| Feature folder | `src/features/container-extension/**` — **still present** |
| Files deleted? | No |
| Why removed | Documented in V5 closure as out of V5/V1 scope; route/nav stripped |

**Classification:** **Out of V1 Scope** / **REMOVE LEGACY** (unless product reopens scope).  
No deletion performed in this audit.

---

## N. Attachment Names vs Document Types

| Dimension | Attachment Names (old) | Document Types (new) |
|-----------|------------------------|----------------------|
| Route | `/attachment-names` | `/document-types` |
| API | `/attachment-names` | `/document-types` |
| Key fields | `name_ar`, `name_en`, **`is_required`** | `code`, `name_ar`, `name_en`, **`module_name`**, **`is_active`** |
| UI purpose | Catalog of required attachment labels for shipment uploads | Catalog of document types for V5 documents/requirements workflow |
| Usage | Old create attachments step / attachments tab | Requirements + Documents tabs |

**Verdict:** Related domain, **not the same function**.  
`is_required` lived on Attachment Name; V5 moves “requiredness” into **shipment document requirements**, not the type record itself.

Do **not** treat Document Types as a drop-in UX restore of Attachment Names.

---

## O. Drivers old vs Transport Drivers

| | Old `/drivers` | Current `/transport/drivers` |
|--|----------------|------------------------------|
| Page | `features/drivers/DriversPage` | `transport/.../DriversListPage` (+ form/detail) |
| Folder still exists? | **Yes** (orphaned) | Active |
| API | `GET /drivers` | CRUD `/transport-drivers` |
| Features | Simple list, client search, export button (UI), weak create | Full CRUD, permissions, carrier linkage, status |
| Same page moved? | **No** — different feature built under transport | |

Old page is legacy parallel, not a rename.

---

## P. UI/Layout regressions (factual diffs)

Observed via Git diff on main pages (no aesthetic judgment):

1. **Dashboard:** 2 module cards gone.  
2. **Shipment List:** stats cards removed; multi-filters → search; export control gone; table composition simplified.  
3. **Shipment Create:** 6-step wizard → single form; containers/attachments steps gone.  
4. **Shipment Detail:** 4 tabs → 10 tabs; status-logs & old attachments gone; workflow sections added.  
5. **Transport hub:** locations card gone; requests/trips cards added; orders label meaning shifted.  
6. **Yard nav:** inbound/outbound/dashboard links removed from sidebar (pages remain).  
7. **Master data nav:** denser list with permissions; attachment-names removed.  
8. **Spacing/structure:** Shipment form lost step chrome / review step; detail gained many tab panels (heavier page).

---

## Q. Runtime errors currently visible

> This audit did **not** run the app or hit live APIs (per instructions: no build, audit-only).  
> Below is what is **provable from Frontend code** + prior smoke docs; user-reported SQL/FK symptoms match the error-surfacing path.

### Q1 — Shipment Create error toast path

| Item | Value |
|------|--------|
| Endpoint | `POST /shipments` via `shipmentService.create` |
| Hook | `useCreateShipment` → `toast.error(getErrorMessage(...))` |
| Message source | `getErrorMessage` returns `error.response?.data?.message` **verbatim** |
| Implication | If Backend puts raw SQL / exception text in `message`, Toast shows it raw |
| HTTP status | Whatever Backend returns (commonly 500 for SQL); Frontend does not sanitize |

**Global interceptor:** does **not** toast all 500s; create mutation toasts explicitly.

### Q2 — Shipment Delete FK conflict path

| Item | Value |
|------|--------|
| Endpoint | `DELETE /shipments/{id}` via `shipmentService.remove` |
| Hook | `useDeleteShipment` → `toast.error(getErrorMessage(...))` on any error |
| 409 handling | Axios interceptor **also** toasts `message` on 409 |
| Business conflict UX | **No** dedicated “has transport_requests” handling — raw/backend message only |

If Backend returns FK violation involving `transport_requests → shipments`, Frontend will surface that message (possibly duplicated if status=409).

### Q3 — Previously documented related SQL (smoke, transport)

From `docs/V5_INTEGRATION_SMOKE_TEST_REPORT.md`: Backend SQL 500 on transport-requests due to V4 `client_code` vs V5 `code` (marked fixed in Backend afterward). Separate from shipment create, but proves SQL messages can reach clients.

### Runtime Errors Discovered (audit register)

| ID | Area | Evidence level | Notes |
|----|------|----------------|-------|
| R1 | Shipment Create toast shows Backend `message` raw | **Code-proven** | No friendly mapping for 500/SQL |
| R2 | Shipment Delete shows Backend conflict/FK message raw | **Code-proven** | No domain-specific conflict UI |
| R3 | Exact live SQL text / status for current DB | **Not re-verified this session** | Needs one manual create/delete with Network tab |

---

## R. Classification

### KEEP V5
- Contracts module + rates on detail  
- Shipment workflow tabs: clearance, requirements, documents, delivery, charges, transport readiness, contract price  
- Transport requests / trips split  
- Countries/Cities + permissioned master data  
- Document Types / Charge Types / Shipment Update Statuses as V5 catalogs  
- Profile route  
- Nested shipment containers API alignment  

### RESTORE UI
- Dashboard/module presence for Daily Updates **if** product still needs hub (wire to V5 APIs or keep old API if Backend still serves `/daily-updates`)  
- Shipment **list** stats + richer filters (adapt field names to V5)  
- Shipment **create** multi-step UX shell (can still save core via V5 then manage containers/documents on detail)  
- Yard inbound/outbound/dashboard **nav links** (routes already exist)  
- Friendlier error toasts (map 409/500) without changing Backend  

### USER DECISION
- Restore Daily Updates as first-class module vs accept per-shipment Updates only  
- Keep Attachment Names alongside Document Types, or migrate data/UX  
- Reintroduce Transport Locations if ops still need them under V5  
- Container Extension future scope  

### REMOVE LEGACY
- Orphan `features/drivers` once confirmed unused  
- Orphan container-extension stub (if scope stays closed)  
- Dead `ShipmentStatsCards` if list redesign keeps them out  
- Duplicate master-data list pages after dedicated CRUD fully replaces them  

---

## S. Recommended restoration plan (do not execute yet)

### Phase 1 — Restore Dashboard/Modules
- Re-add Daily Updates card/nav **or** replace with explicit “Shipment Updates hub” that lists across shipments  
- Re-link Yard dashboard/inbound/outbound in `moduleNavigation`  
- Decide Container Extension card (hide vs stub message)

### Phase 2 — Restore Shipment UX
- Bring back multi-step create **chrome** on top of V5 payload  
- Restore list stats + filters mapped to V5 query params  
- Keep new Detail workflow tabs (do not delete V5 value)

### Phase 3 — Restore operational pages user wants
- Daily Updates full page (if decided)  
- Attachment Names vs Document Types clarification UI  
- Transport Locations (only if Backend V5 supports)

### Phase 4 — Error handling cleanup
- Sanitize/map SQL/500 messages in create/delete  
- Explicit FK/409 copy for shipment delete when transport requests exist  

### Phase 5 — Final verification
- Manual UI walkthrough of Dashboard → Shipment → Transport → Yard  
- Confirm no orphan nav; confirm restored pages call V5-safe endpoints  

---

## Appendix — Feature folder change counts (BASE → working tree)

| Feature | Modified (M) | Deleted (D) | New untracked files | Notes |
|---------|-------------:|------------:|--------------------:|-------|
| shipments | 18 | 5 | 22 | Major rewrite |
| transport | 39 | 13 | 59 | Requests/trips + locations purge |
| contracts | 0 | 0 | 17 | New feature |
| yards | 21 | 1 | 1 | V5 sync |
| yard-entries | 24 | 0 | (extra) | V5 sync |
| clients | 6 | 0 | 1 | Foundation V5 |
| master-data | 11 | 1 | 1 | Statuses page deleted |
| dashboard | 2 | 0 | 0 | Modules trimmed |
| daily-updates | 0 | 0 | 0 | Unchanged, unreachable |
| attachment-names | 0 | 0 | 0 | Unchanged, unreachable |
| container-extension | 0 | 0 | 0 | Unchanged, unreachable |
| drivers | 0 | 0 | 0 | Unchanged, unreachable |
| document-types | 0 | 0 | 7 | New |
| charge-types | 0 | 0 | 7 | New |
| countries / cities | 0 | 0 | 7 each | New |
| shipping-lines / suppliers / freight-forwarders | 0 | 0 | 7 each | New dedicated CRUD |
| shipment-update-statuses | 0 | 0 | 7 | New |

---

## Appendix — Git safety statement

Audit used only: `git status`, `git log`, `git show`, `git diff`, `git ls-tree`, `git ls-files`, `git grep` (via tooling).  
**Not used:** checkout, reset, restore, clean, revert, stash, commit.

**Not run:** `npm run build`, `tsc`.

**Only new artifact:** this report file.

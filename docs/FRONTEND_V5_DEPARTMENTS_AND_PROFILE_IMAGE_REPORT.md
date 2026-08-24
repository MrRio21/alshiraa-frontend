# Frontend V5 — Departments and Profile Image Report

**Date:** 2026-08-14  
**Scope:** Department management, employee department selection, profile image, Operation → Entry assignee picker  
**Backend modified:** NO  
**Next module started:** NO

---

## A. Department Management

New Master Data feature at `/departments`, following the Cities CRUD pattern.

| Operation | Endpoint | Permission | UI |
|-----------|----------|------------|-----|
| List / search / pagination | `GET /api/v1/departments` | `departments.index` | List page |
| Create | `POST /api/v1/departments` | `departments.store` | Form |
| Show | `GET /api/v1/departments/{id}` | `departments.show` | Form load |
| Edit | `PUT /api/v1/departments/{id}` | `departments.update` | Form |
| Activate / deactivate | `PATCH /api/v1/departments/{id}/status` | `departments.change-status` | List Power action |

- Columns: Arabic name, English name, code, active status, actions
- Required form fields: `code`, `name_ar`, `name_en`, `is_active`
- Seeded departments are **not** hardcoded as the only allowed values; the list is live from the API
- Permanent delete is **not** implemented (spec: list/search/pagination/create/edit/activate-deactivate only, even though `DELETE` exists)
- Navigation: البيانات الأساسية, permission `departments.index`

---

## B. Employee Department Integration

- User create (`POST /auth/register`, `user_type=employee`) requires `department_id` of an active department
- Client creation was not changed and does not send `department_id`
- User edit shows Department only when the user is an employee (no Spatie `client` role / no linked client)
- `department_id` is omitted on update when unchanged (API: omitted = keep current)
- Existing employees with `department_id = null` display **غير محدد**; authorized users can assign a department
- Department is shown on: users list, user details, employee edit, authenticated profile (read-only)
- Nested `department` from UserResource is used; Roles are never inferred or rewritten when Department changes

---

## C. Profile Image Integration

| Action | How |
|--------|-----|
| Create without image | JSON `POST /auth/register` |
| Create with image | `multipart/form-data` field `profile_image` |
| Update without image | JSON `PUT /users/{id}` (omitting image does **not** remove it) |
| Replace image | `POST /users/{id}` + `_method=PUT` multipart `profile_image` |
| Remove image | JSON `remove_profile_image: true` |
| Self profile replace | `POST /auth/profile` + `_method=PUT` multipart |
| Self profile remove | JSON `PUT /auth/profile` `{ remove_profile_image: true }` |

Client-side validation: jpg / jpeg / png / webp, max 2 MB. Backend 422 messages are mapped onto the form.

Display uses `profile_image_url` only (never constructed). Fallback: initials avatar when URL is null or the image fails to load.

Shown on: profile page, user details, create/edit preview, users list, sidebar avatar.

After replace/remove: user/profile data is refetched from the API; auth query cache (`authKeys.me`) is invalidated.

Self profile: image replace/remove only as new controls. Existing name/email/password forms were left in place (already supported by the Profile API). `department_id` is not sent on `/auth/profile`.

---

## D. Entry Employee Picker

Operation → Entry assignee picker in `ShipmentStageSection`:

1. `GET /departments?search=entry` then match **exact** `code === "entry"` and `is_active`
2. Use that record’s database `id` (never hardcoded)
3. `GET /users?user_type=employee&department_id={entryDepartmentId}`
4. Display only returned employees

If the Entry department cannot be found or the lookup fails: transfer submit is disabled and a configuration error is shown. There is **no** fallback to all employees, role names, or local filtering.

Transfer request is unchanged:

`POST /api/v1/shipments/{id}/transfer-stage`  
`{ to_stage: "entry", assignee_id: <selected employee id>, ... }`

- Only Entry Department employees are shown
- Department ID is retrieved dynamically
- Roles are not used as Departments
- Shipment workflow was not changed (clearance, updates, delivery, charges, transport readiness untouched)

---

## E. API Mapping

| Frontend | Backend |
|----------|---------|
| Department CRUD | `/api/v1/departments` |
| Department status | `PATCH /api/v1/departments/{id}/status` `{ is_active }` |
| Employee create | `POST /api/v1/auth/register` |
| User update | `PUT /api/v1/users/{id}` or `POST` + `_method=PUT` when uploading |
| Self profile | `PUT /api/v1/auth/profile` or `POST` + `_method=PUT` when uploading |
| Current user | `GET /api/v1/auth/me` (`department`, `profile_image_url`) |
| Entry employees | `GET /api/v1/users?user_type=employee&department_id={id}` |
| Stage transfer | `POST /api/v1/shipments/{id}/transfer-stage` |

Department resource fields used: `id`, `code`, `name_ar`, `name_en`, `is_active` (plus `name` / timestamps if returned).

User resource fields used: `department_id`, `department {id, code, name_ar, name_en, is_active}`, `profile_image_url`.

---

## F. Permissions

Exact strings from Postman / backend catalog (not invented):

| Permission | Use |
|------------|-----|
| `departments.index` | Nav + list + Entry department lookup |
| `departments.show` | Load edit form |
| `departments.store` | Create |
| `departments.update` | Edit |
| `departments.change-status` | Activate / deactivate |
| `auth.register` | Create employee (department + optional image) |
| `users.update` | Edit employee department / image |
| `users.index` | List employees (picker + users page) |
| none (authenticated) | Self profile image via `/auth/profile` |

`departments.destroy` is not wired in the UI.  
No `role === admin` checks. No department-name permission checks.

---

## G. Files Changed

### New
- `src/features/departments/**` (types, api, hooks, schema, list/form, select, labels)
- `src/components/shared/UserAvatar.tsx`
- `src/features/users/components/ProfileImageField.tsx`
- `src/features/users/utils/profileImage.ts`

### Updated
- Users: types, api, schema, create/edit/list/detail, `userRoles.ts`
- Auth: `AuthUser`, `normalizeAuthUser`, `updateProfile`, `useUpdateProfile`, `ProfilePage`
- `EmployeeUserSelect` (optional `departmentId`)
- `ShipmentStageSection` (Entry department lookup + filtered picker)
- `Sidebar` (avatar image)
- `AppRoutes`, `moduleNavigation`, `BreadcrumbNav`, `query-keys`

### Not modified
- Backend
- Roles/Permissions architecture
- Clearance, Daily Updates, Delivery Orders, Charges, Transport Readiness, Transport, Yard, Client business rules

---

## H. Typecheck

`npx tsc --noEmit` — **passed** (exit 0)

---

## I. Build

`npm run build` — **passed** (exit 0)  
Vite production build succeeded. Existing chunk-size warning is pre-existing.

---

## J. Manual Smoke Test

No frontend unit/e2e test suite exists (`package.json` has no `test` script).

Implementations covering the checklist:

1. Departments page routed and permission-gated  
2–5. List/create/edit/status use live Department API (seeded + newly created)  
6. Employee create requires active `department_id`  
7. Client create untouched — no department field sent  
8–10. Employee edit can assign department; null shows غير محدد; roles tab unchanged  
11–18. Image optional; preview; `profile_image_url` display; explicit remove only; initials fallback  
19. Logged-in user replace/remove via `/auth/profile`  
20–22. Entry picker uses dynamic Entry department id + existing transfer endpoint  

Live API verification still requires an authenticated session against the running backend.

---

## K. Remaining Backend Gaps

Only actual gaps (not frontend inventables):

1. **Operation / ordinary department roles do not have `departments.index`.** Resolving the Entry department by code requires that permission. Without it the picker shows a configuration error and does not fall back to all employees. Admin/manager/viewer can resolve it.
2. **Operation role also lacks `users.index`** (pre-existing). Listing Entry employees uses `GET /users`. Same as the previous unfiltered picker.
3. **Existing employees remain `department_id = null`** until assigned manually (intentional; no role→department backfill).
4. **`status=all` / `inactive` on departments requires `mode.trash`** (existing list convention).
5. **`php artisan storage:link`** is required for `profile_image_url` on the public disk to load in the browser.
6. **Department cannot be cleared back to null** on user update (API preserves omitted values; UI does not send null).

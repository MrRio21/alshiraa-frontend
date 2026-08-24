# Frontend V5 Foundation Audit Report

> Logistics Flow ERP — Frontend Foundation alignment with Backend V5  
> Date: 2026-08-06  
> Scope: Auth, Profile, Permissions, Users, Roles, Permissions catalog, Countries, Cities, Clients, Sub Clients only.

---

## 1. Frontend stack الحالي

| Item | Value |
|------|--------|
| Framework | React 19 + TypeScript 6 + Vite 8 |
| Routing | react-router-dom v7 |
| Server state | TanStack Query v5 |
| Client state | Zustand (auth persist + UI) |
| HTTP | Axios + Laravel ApiEnvelope unwrap |
| Forms | react-hook-form + zod v4 |
| UI | Tailwind 3 + Radix/shadcn-style + lucide-react |
| Auth | Sanctum Bearer token (`localStorage.auth_token`) |
| API base | `VITE_API_URL` → `/api/v1` |

---

## 2. الملفات التي تم قراءتها فعلًا

### Docs / API reference
- `docs/PROJECT_CONTEXT_FRONTEND.md`
- `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` (أقسام: Auth, Users, Permissions & Roles, Master Data → Countries/Cities/Clients/Sub Clients فقط)
- Backend V5 resources/requests (مرجع شكل الحقول، ليس لاختراع endpoints):
  - `ClientResource`, `StoreClientRequest`, `UpdateClientRequest`
  - `SubClientResource`, `StoreSubClientRequest`, `UpdateSubClientRequest`
  - `CountryResource`, `CityResource`, `StoreCountryRequest`, `StoreCityRequest`
  - `UserResource`, `AuthController`, `ApiResponseService`

### Frontend core
- `package.json`, `.env.example`
- `src/main.tsx`, `src/providers/AppProviders.tsx`
- `src/lib/axios.ts`, `src/lib/apiConfig.ts`, `src/lib/genericCrudService.ts`, `src/lib/normalizePagination.ts`, `src/lib/extractApiEntity.ts`, `src/lib/query-keys.ts`
- `src/types/api.type.ts`, `src/types/global.type.ts`
- `src/store/authStore.ts`, `src/hooks/useAuth.ts`
- `src/routes/AppRoutes.tsx`, `src/routes/routeGuards.tsx`
- `src/components/layout/Sidebar.tsx`, `src/components/layout/AppShell.tsx`, `src/components/shared/Can.tsx`
- `src/config/moduleNavigation.ts`

### Feature pages/services in scope
- Auth: login, me, profile APIs, hooks, LoginPage
- Users / Roles / Permissions feature APIs + types + list/detail pages (sampled)
- Clients + Client Branches (Sub Clients) full CRUD UI
- Ports list (pattern reference for Countries/Cities)

---

## 3. الملفات المعدلة / الجديدة / المحذوفة

### جديدة
- `src/lib/permissions.ts` — `can` / `canAny` / `canAll`
- `src/features/auth/components/ProfilePage.tsx`
- `src/features/auth/hooks/useUpdateProfile.ts`, `useChangePassword.ts`
- `src/features/auth/schemas/updateProfile.schema.ts`
- `src/features/countries/**` (types, schema, service, hooks, list/form, CountrySelect)
- `src/features/cities/**` (types, schema, service, hooks, list/form, CitySelect)
- `docs/FRONTEND_V5_FOUNDATION_AUDIT_REPORT.md` (هذا الملف)

### معدّلة (أساس + نطاق Foundation)
- API types / axios / auth store / route guards / Can / useAuth / navigation / AppRoutes
- Clients (types, schema, list/form/detail, enums)
- Sub Clients / client-branches (types, schema, form, list params)
- Users `UserLinkedClient.code`
- Minimal build fixes: `ShipmentFormPage`, transport `ClientSelect` (`client_code` → `code`)

### محذوفة
- لا حذف ملفات؛ أزيلت حقول/افتراضات legacy داخل الملفات المعدّلة فقط.

> ملاحظة: ملفات Transport غير المرتبطة بهذه المرحلة كانت موجودة مسبقًا في working tree ولم تُنفَّذ كجزء من Foundation.

---

## 4. API response envelope

الشكل الحقيقي من Backend V5 `ApiResponseService`:

```json
{
  "success": true|false,
  "message": "...",
  "data": <T|null>,
  "locale": "ar|en",
  "errors": { "field": ["..."] }   // اختياري — خاصة 422 / أحيانًا 409
}
```

Pagination (داخل `data` قبل unwrap):

```json
{
  "items": [ ... ],
  "pagination": {
    "total", "per_page", "current_page", "last_page", "from", "to"
  }
}
```

Axios interceptor يفك `success` envelope تلقائيًا.  
`normalizePaginatedResponse` يحوّل `{ items, pagination }` إلى `{ data, meta, links }` للاستهلاك في الواجهة.

Types المحدّثة: `ApiEnvelope` / `ApiResponse`, `ApiValidationErrors`, `ApiErrorBody`, `PaginatedResponse`, `SingleResourceResponse`.

---

## 5. Authentication status

| Capability | Status |
|------------|--------|
| Login `POST /auth/login` | ✅ |
| Logout `POST /auth/logout` | ✅ (موجود مسبقًا) |
| Me `GET /auth/me` | ✅ + bootstrap |
| Profile `PUT /auth/profile` | ✅ + صفحة Profile جديدة |
| Change password `PUT /auth/change-password` | ✅ من صفحة Profile |
| Forgot/Reset password | ✅ APIs موجودة مسبقًا |
| Session gate (`isSessionReady`) | ✅ لا Guest قبل انتهاء فحص الجلسة |
| 401 → logout + `/login` | ✅ |
| لا Refresh Token | ✅ غير موجود في Postman — لم يُضف |

---

## 6. Authorization / Permissions status

| Item | Status |
|------|--------|
| Permissions من Backend (`/auth/me`) | ✅ |
| Super roles bypass (`developer`, `super-admin`, `admin`) | ✅ |
| `can` / `canAny` / `canAll` | ✅ (`src/lib/permissions.ts` + `useAuth`) |
| `<Can>` + `allOf` | ✅ |
| Route guards على Users/Roles/Permissions | ✅ (موجودة مسبقًا) |
| Route guards على Clients / Sub Clients / Countries / Cities | ✅ أُضيفت |
| إخفاء أزرار حسب permission في النطاق | ✅ |

---

## 7. Users status

متوافق مع Postman V5:

- List/Show/Update/Status/Delete ✅
- Create عبر `POST /auth/register` (لا يوجد `POST /users`) ✅
- Filters: `search`, `role`, `user_type`, `status` ✅
- Roles sync / Direct permissions sync ✅
- `UserLinkedClient.code` بدل `client_code` ✅

---

## 8. Roles / Permissions status

- Roles CRUD + assign permissions array ✅
- Permissions grouped list + `/permissions/all` ✅
- لا hardcode لأسماء permissions في النظام المركزي ✅
- PermissionGroup يدعم `label_ar` / `label_en` اختياريًا ✅

---

## 9. Countries / Cities status

| Area | Status |
|------|--------|
| Countries CRUD UI + routes + nav | ✅ جديد |
| Cities CRUD UI + `country_id` filter | ✅ جديد |
| `CountrySelect` / `CitySelect` | ✅ بسيطان |
| Active / search / pagination | ✅ حسب Postman |

---

## 10. Clients / Sub Clients status

### Clients — مطابقة V5
حقول فعّالة فقط:
`code`, `name_ar`, `name_en`, `commercial_registration`, `tax_number`, `phone`, `email`, `default_follow_up_user_id` (**مطلوب**), `user_id`, `is_active`.

- اختيار مسؤول المتابعة من `GET /users?user_type=employee&status=active` ✅
- اختيار مستخدم البوابة من `GET /users?user_type=client` ✅
- عرض أخطاء 422 على الحقول ✅
- **لا country/city على Client في Backend V5** — لم تُختلق حقول

### Sub Clients
- Path `/sub-clients` ✅
- Create/Update: `client_id`, `name_ar`, `name_en` فقط (بدون إرسال `name`) ✅
- Filter `client_id` + pagination ✅
- Route + button permission guards ✅

---

## 11. Endpoint mapping

| Frontend Area | API Endpoint | Method | Implemented? | Notes |
|---------------|--------------|--------|--------------|-------|
| Auth Login | `/auth/login` | POST | ✅ | |
| Auth Register | `/auth/register` | POST | ✅ | عبر Users create |
| Auth Forgot | `/auth/forgot-password` | POST | ✅ | API موجود |
| Auth Reset | `/auth/reset-password` | POST | ✅ | API موجود |
| Auth Me | `/auth/me` | GET | ✅ | |
| Auth Profile | `/auth/profile` | PUT | ✅ | Profile page |
| Auth Change Password | `/auth/change-password` | PUT | ✅ | Profile page |
| Auth Logout | `/auth/logout` | POST | ✅ | |
| Auth Logout All | `/auth/logout-all` | POST | ✅ | API موجود؛ UI غير مطلوب لهذه المرحلة |
| Users List | `/users` | GET | ✅ | |
| Users Show | `/users/{id}` | GET | ✅ | |
| Users Update | `/users/{id}` | PUT | ✅ | |
| Users Status | `/users/{id}/status` | PUT | ✅ | |
| Users Delete | `/users/{id}` | DELETE | ✅ | |
| User Roles Get | `/users/{id}/roles` | GET | ✅ | |
| User Roles Sync | `/users/{id}/roles` | PUT | ✅ | |
| User Perms Sync | `/users/{id}/permissions` | PUT | ✅ | |
| Roles CRUD | `/roles` | * | ✅ | |
| Permissions List | `/permissions` | GET | ✅ | grouped |
| Permissions All | `/permissions/all` | GET | ✅ | |
| Permissions Show/Store/Delete | `/permissions...` | * | ✅ | API + صفحة قائمة |
| Countries CRUD | `/countries` | * | ✅ | جديد في FE |
| Cities CRUD | `/cities` | * | ✅ | + `country_id` |
| Clients CRUD | `/clients` | * | ✅ | V5 fields |
| Sub Clients CRUD | `/sub-clients` | * | ✅ | |

---

## 12. Legacy dependencies التي أُزيلت (داخل النطاق)

- Client: `client_code`, `invoice_type`, `vat_number`, `cr_number`, `credit_*`, `default_agent*`, `country` نص، `status` رقمي قديم
- Client status filter: `1|0` → `active|inactive`
- Sub Client create payload كان يرسل `name` غير موجود في Store request
- User linked client: `client_code` → `code`
- Guest flash قبل انتهاء `/auth/me`
- عدم وجود Profile UI رغم وجود endpoints

---

## 13. Legacy dependencies خارج النطاق (لم تُعدَّل)

- Shipments / Yards / Agents / Ports / Terminals / Finance stubs
- Transport module (ما عدا إصلاح عرض `client.code` لمنع كسر البناء)
- Nested shipment client shape قد ما زال يستخدم `client_code` في `shipment.type.ts`
- Supplier type ما زال يحمل حقولًا قديمة شبيهة بالعميل القديم
- Bundle بدون code-splitting
- Sidebar orphan في `features/dashboard/components/Sidebar.tsx`

---

## 14. Missing Backend APIs — توصيات فقط

1. **Client country/city** — غير موجودة في Client V5؛ إن احتيجت جغرافيًا للعميل يلزم Backend إضافة `country_id`/`city_id`.
2. **Dedicated follow-up officers endpoint** — غير موجود؛ Frontend يستخدم `GET /users?user_type=employee` وهذا صحيح حسب القواعد.
3. **`POST /users`** — غير موجود؛ الإنشاء عبر `auth.register` فقط (موثّق).
4. **Postman Users list** يذكر `client_code` بينما `UserResource` يُرجع `code` — يُفضّل توحيد التوثيق.

لا يوجد Endpoint مفترض في Frontend لهذه المرحلة.

---

## 15. Typecheck result

```
npx tsc --noEmit
→ exit 0 (نجاح)
```

---

## 16. Targeted tests result

لا توجد unit/e2e tests في المشروع لـ Auth/Users/Clients (`*.test.*` / `*.spec.*` = 0).  
 accordingly: **N/A — لا tests مستهدفة للتشغيل**.

---

## 17. Build result

```
npm run build
→ tsc && vite build
→ ✓ built successfully
```

تحذير فقط: حجم الـ chunk > 500KB (موجود مسبقًا).

---

## 18. git diff --stat لهذه المرحلة

ملفات Foundation الأساسية (تقريبي من working tree عند الإغلاق):

```
 src/types/global.type.ts
 src/types/api.type.ts
 src/lib/axios.ts / apiConfig.ts / query-keys.ts / permissions.ts (new)
 src/store/authStore.ts
 src/hooks/useAuth.ts
 src/routes/routeGuards.tsx / AppRoutes.tsx
 src/components/shared/Can.tsx
 src/components/layout/Sidebar.tsx
 src/config/moduleNavigation.ts
 src/features/auth/** (Profile + session)
 src/features/clients/**
 src/features/client-branches/**
 src/features/countries/** (new)
 src/features/cities/** (new)
 src/features/users/types/user.types.ts
 src/features/permissions/types/permission.types.ts
 + minimal: ShipmentFormPage / transport ClientSelect
```

إحصاء تقريبي للتغييرات المرتبطة بالأساس ضمن الملفات المعدّلة: ~+742 / ~-652 على الملفات المتتبعة + مجلدات countries/cities/profile الجديدة.

---

## 19. هل Foundation جاهزة للمرحلة التالية؟

**نعم — Foundation V5 جاهزة للمرحلة التالية** ضمن شروط الإغلاق:

- Login / Profile / API envelope / 401·403·409·422 ✅
- Permissions مركزية + Protected routes للنطاق ✅
- Users / Roles / Permissions متوافقة ✅
- Countries / Cities متوافقة ✅
- Clients / Sub Clients متوافقة مع V5 ✅
- لا Endpoint مفترض ✅
- Build ناجح ✅
- لم يُنفَّذ Shipments/Transport كمرحلة تشغيلية ✅

### المرحلة التالية المقترحة
**Master Data + Operational prelude:** Ports / Terminals / Agents / Attachment Names alignment مع V5، ثم Shipments (أو Yards) كأول موديول تشغيلي كامل — مع تفعيل permission guards عليها بنفس نمط Foundation.

---

*End of report.*

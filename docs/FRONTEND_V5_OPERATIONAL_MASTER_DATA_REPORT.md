# Frontend V5 Operational Master Data Report

> Logistics Flow ERP — Operational Master Data alignment with Backend V5  
> Date: 2026-08-06  
> Scope: Ports, Terminals, Shipping Lines, Freight Forwarders, Agents, Suppliers, Document Types, Charge Types, Shipment Update Statuses only.

---

## 1. الملفات المقروءة فعلًا

### Docs / API reference
- `docs/FRONTEND_V5_FOUNDATION_AUDIT_REPORT.md`
- `C:\Users\Rio\Herd\logistics\LogisticsFlowERP.postman_collection.json` — أقسام:
  - Master Data: Ports, Terminals, Shipping Lines, Freight Forwarders, Agents, Suppliers
  - Logistics: Document Types, Shipment Update Statuses, Shipment Charge Types
- Backend V5 (مرجع شكل الحقول فقط، ليس لاختراع endpoints):
  - Resources: Port, Terminal, ShippingLine, FreightForwarder, Agent, Supplier, DocumentType, ShipmentChargeType, ShipmentUpdateStatus
  - Store/Update Requests لنفس الموارد
  - Models + migrations (ports/terminals/agents/suppliers/shipping_lines)
  - `PortType` enum (`sea|air|land`)
  - `TerminalController` (`port_id` filter)

### Frontend pattern reference
- `src/features/countries/**` (pattern ناجح)
- `src/features/cities/**` (relations + CountrySelect)

### Frontend in-scope (قبل/أثناء التعديل)
- Ports / Terminals / Agents pages + schemas
- `src/features/master-data/{api,types,hooks,components}`
- `src/routes/AppRoutes.tsx`, `src/config/moduleNavigation.ts`, `src/lib/query-keys.ts`, `src/lib/genericCrudService.ts`

---

## 2. الملفات الجديدة / المعدّلة / المحذوفة

### جديدة
- `src/features/ports/{api,hooks,types,components/PortSelect}`
- `src/features/terminals/{api,hooks,types,components/TerminalSelect}`
- `src/features/shipping-lines/**` (types, api, hooks, schema, list/form, select)
- `src/features/freight-forwarders/**`
- `src/features/suppliers/**`
- `src/features/document-types/**`
- `src/features/charge-types/**` (endpoint `/shipment-charge-types`)
- `src/features/shipment-update-statuses/**`
- `src/features/agents/components/AgentSelect.tsx`
- `src/features/master-data/utils/entityActive.ts`
- `docs/FRONTEND_V5_OPERATIONAL_MASTER_DATA_REPORT.md`

### معدّلة
- Ports / Terminals list+form+schema+facility helper
- Agents list/form/detail/types/schema/service/hooks
- `master-data` api/types/hooks → re-exports
- `AppRoutes.tsx` (CRUD routes + permission guards)
- `moduleNavigation.ts`
- `query-keys.ts` (`documentTypeKeys`, `chargeTypeKeys`, `shipmentUpdateStatusKeys`)

### محذوفة (داخل النطاق)
- `src/features/agents/hooks/useAgent.ts`
- `src/features/agents/hooks/useCreateAgent.ts`
- `src/features/agents/hooks/useUpdateAgent.ts`
- `src/features/agents/hooks/useDeleteAgent.ts`  
  (دُمجت داخل `useAgents.ts`)

---

## 3. Ports status

| Area | Status |
|------|--------|
| List / Create / Update / Delete | ✅ |
| Search / Pagination | ✅ |
| `port_type` filter (`sea\|air\|land`) | ✅ UI filter |
| Country/City via IDs + selects | ✅ |
| Active display | ✅ (`is_active` / legacy `status`) |
| Permissions + Route Guards | ✅ `ports.*` |
| PortSelect | ✅ |

**ملاحظة Backend:** `PortResource` + Model يستخدمان `country_id`, `city_id`, `port_type`, `is_active` بينما Postman/`StorePortRequest` ما زالا يعرضان `country` (string) + `status` (int). الـ FE يرسل حقول الـ Resource/Model V5. انظر قسم Missing Backend.

---

## 4. Terminals status

| Area | Status |
|------|--------|
| CRUD | ✅ |
| Port filter (`port_id`) | ✅ API + UI |
| Search / Pagination | ✅ |
| Permissions | ✅ `terminals.*` |
| TerminalSelect (`port_id`) | ✅ |
| Payload | ✅ يرسل `status: 0\|1` حسب Store Request |

---

## 5. Shipping Lines status

| Area | Status |
|------|--------|
| CRUD | ✅ |
| Fields | ✅ `name_ar`, `name_en` فقط (حسب Postman/Request) |
| Search / Pagination | ✅ |
| Permissions | ✅ `shipping-lines.*` |
| ShippingLineSelect | ✅ |
| Active form toggle | ❌ غير موجود في Store/Resource — لم يُختلق |

---

## 6. Freight Forwarders status

| Area | Status |
|------|--------|
| CRUD | ✅ |
| Fields | ✅ `name_ar`, `name_en`, `email`, `status` |
| Search / Pagination / Active | ✅ |
| Permissions | ✅ `freight-forwarders.*` |
| FreightForwarderSelect | ✅ |

---

## 7. Agents status

| Area | Status |
|------|--------|
| CRUD + Detail | ✅ |
| Fields | ✅ `name_ar`, `name_en`, `phone` (مطلوب), `email`, `commission_rate`, `status` |
| Search / Pagination / Active | ✅ |
| Permissions | ✅ `agents.*` |
| AgentSelect | ✅ |

---

## 8. Suppliers status

| Area | Status |
|------|--------|
| Types rewritten to V5 | ✅ أُزيلت حقول Client القديمة |
| CRUD | ✅ (كان Placeholder) |
| Fields | ✅ حسب Resource/Store: names, phone, email, residence_number, country/city strings, address, status |
| Search / Pagination / Active | ✅ |
| Permissions | ✅ `suppliers.*` |
| SupplierSelect | ✅ |

---

## 9. Document Types status

| Area | Status |
|------|--------|
| Endpoint | ✅ `/document-types` |
| CRUD | ✅ |
| Fields | ✅ `code`, `name_ar`, `name_en`, `module_name`, `is_active` |
| لا `category` / `is_required` | ✅ غير موجودة في Postman/Resource — لم تُضف |
| Permissions | ✅ `document-types.*` |
| DocumentTypeSelect | ✅ |

---

## 10. Charge Types status

| Area | Status |
|------|--------|
| Endpoint | ✅ `/shipment-charge-types` (Postman: Shipment Charge Types) |
| CRUD | ✅ |
| Fields | ✅ `code`, `name_ar`, `name_en`, `is_active` |
| لا VAT/currency logic | ✅ |
| Permissions | ✅ `shipment-charge-types.*` |
| ChargeTypeSelect | ✅ |
| UI path | `/charge-types` |

---

## 11. Shipment Update Statuses status

| Area | Status |
|------|--------|
| Endpoint | ✅ `/shipment-update-statuses` |
| CRUD | ✅ |
| Fields | ✅ `name_ar`, `name_en`, `color`, `is_active` |
| لا Daily Updates legacy routes | ✅ |
| Permissions | ✅ `shipment-update-statuses.*` |
| استبدال `/shipment-statuses` في الـ nav/routes لهذا النطاق | ✅ (الصفحة القديمة بقيت ملفًا خارج الاستخدام التشغيلي) |

---

## 12. Endpoint mapping

| Resource | Endpoint | Method | Frontend status | Permission | Notes |
|----------|----------|--------|-----------------|------------|-------|
| Ports | `/ports` | GET | ✅ | `ports.index` | |
| Ports | `/ports` | POST | ✅ | `ports.store` | payload V5 Resource fields |
| Ports | `/ports/{id}` | GET | ✅ | `ports.show` | |
| Ports | `/ports/{id}` | PUT | ✅ | `ports.update` | |
| Ports | `/ports/{id}` | DELETE | ✅ | `ports.destroy` | |
| Terminals | `/terminals` | GET | ✅ | `terminals.index` | `port_id` filter |
| Terminals | `/terminals` | POST | ✅ | `terminals.store` | |
| Terminals | `/terminals/{id}` | GET | ✅ | `terminals.show` | |
| Terminals | `/terminals/{id}` | PUT | ✅ | `terminals.update` | |
| Terminals | `/terminals/{id}` | DELETE | ✅ | `terminals.destroy` | |
| Shipping Lines | `/shipping-lines` | GET/POST | ✅ | `shipping-lines.index/store` | |
| Shipping Lines | `/shipping-lines/{id}` | GET/PUT/DELETE | ✅ | show/update/destroy | |
| Freight Forwarders | `/freight-forwarders` | * | ✅ | `freight-forwarders.*` | |
| Agents | `/agents` | * | ✅ | `agents.*` | |
| Suppliers | `/suppliers` | * | ✅ | `suppliers.*` | |
| Document Types | `/document-types` | * | ✅ | `document-types.*` | |
| Charge Types | `/shipment-charge-types` | * | ✅ | `shipment-charge-types.*` | UI `/charge-types` |
| Shipment Update Statuses | `/shipment-update-statuses` | * | ✅ | `shipment-update-statuses.*` | |

List filters المشتركة حسب Postman: `search`, `sort_by`, `sort_dir`, `per_page`, `status=active|inactive|all`.

---

## 13. Permissions mapping

| Resource | index | show | store | update | destroy |
|----------|-------|------|-------|--------|---------|
| Ports | ports.index | ports.show | ports.store | ports.update | ports.destroy |
| Terminals | terminals.index | terminals.show | terminals.store | terminals.update | terminals.destroy |
| Shipping Lines | shipping-lines.index | shipping-lines.show | shipping-lines.store | shipping-lines.update | shipping-lines.destroy |
| Freight Forwarders | freight-forwarders.index | freight-forwarders.show | freight-forwarders.store | freight-forwarders.update | freight-forwarders.destroy |
| Agents | agents.index | agents.show | agents.store | agents.update | agents.destroy |
| Suppliers | suppliers.index | suppliers.show | suppliers.store | suppliers.update | suppliers.destroy |
| Document Types | document-types.index | document-types.show | document-types.store | document-types.update | document-types.destroy |
| Charge Types | shipment-charge-types.index | …show | …store | …update | …destroy |
| Shipment Update Statuses | shipment-update-statuses.index | …show | …store | …update | …destroy |

التطبيق: Route Guards + `<Can>` على أزرار create/edit/delete + `permission` في Sidebar nav.

---

## 14. Reusable selects created

| Select | Path |
|--------|------|
| PortSelect | `src/features/ports/components/PortSelect.tsx` |
| TerminalSelect | `src/features/terminals/components/TerminalSelect.tsx` |
| ShippingLineSelect | `src/features/shipping-lines/components/ShippingLineSelect.tsx` |
| FreightForwarderSelect | `src/features/freight-forwarders/components/FreightForwarderSelect.tsx` |
| AgentSelect | `src/features/agents/components/AgentSelect.tsx` |
| SupplierSelect | `src/features/suppliers/components/SupplierSelect.tsx` |
| DocumentTypeSelect | `src/features/document-types/components/DocumentTypeSelect.tsx` |
| ChargeTypeSelect | `src/features/charge-types/components/ChargeTypeSelect.tsx` |

**العدد: 8 selects**

---

## 15. Legacy fields/endpoints removed (داخل النطاق)

- Supplier: إزالة حقول Client القديمة (`client_code`, `vat_number`, `cr_*`, `credit_*`, `invoice_type`, …)
- Ports: الانتقال من `country` نص + `status` رقمي في UI إلى `country_id` / `city_id` / `port_type` / `is_active`
- Terminals/Agents/FF: عرض الحالة عبر `isEntityActive` بدل الاعتماد الحصري على `status === 1`
- Agents hooks المكررة دُمجت
- Placeholders لـ Suppliers / Shipping Lines / Freight Forwarders استُبدلت بـ CRUD حقيقي
- Route `/shipment-statuses` أُزيل من AppRoutes لصالح `/shipment-update-statuses`

---

## 16. Legacy items خارج النطاق (لم تُعدَّل)

- Shipments / Clearance / Transport / Yard / POD / Expenses / Billing
- `attachment-names` (ليس Document Types في Postman)
- `master-data` hooks لـ `shipment-statuses` / `clearance-statuses` / `vessel-statuses` (ما زالت تُستورد من ShipmentFormPage / DailyUpdates)
- `ShipmentStatusesPage.tsx` الملف القديم
- Transport `EntityStatus` imports من master-data

---

## 17. Missing Backend APIs / inconsistencies

1. **Ports Form Requests stale:** Model/Resource/Migration = `country_id`, `city_id`, `port_type`, `is_active` — بينما `StorePortRequest`/`UpdatePortRequest`/Postman example = `country` string + `status` int. Repository `defaultListColumns` ما زال يذكر `country`/`status`.
2. **Agents / Terminals / FF / Suppliers Resources** ما زالت تستدعي `$this->status->value` و`isActive()` بينما Models V5 تستخدم عمود `is_active` بدون `HasIsActiveFlag` على معظمها — خطر 500 على list/show إن لم تُحدَّث Resources.
3. **Supplier Model** = `country_id` بينما Resource/Store = `country`/`city` strings + `residence_number`/`address` غير موجودة في migration الحالية.
4. **ShippingLine Resource** لا يُرجع `is_active`/`code`/`phone` رغم وجودها في Model — لا Active toggle في FE accordingly.
5. لا endpoints ناقصة للموارد التسعة في Postman — كلها CRUD كاملة. المشكلة في توافق Request/Resource/Model لا في غياب المسارات.

---

## 18. Typecheck result

```
npx tsc --noEmit
→ exit 0 (نجاح)
```

---

## 19. Targeted tests result

لا توجد `*.test.*` / `*.spec.*` لهذه الموارد.  
**N/A — لا tests مستهدفة للتشغيل.**

---

## 20. Build result

```
npm run build
→ tsc && vite build
→ ✓ built successfully
```

تحذيرات موجودة مسبقًا: chunk > 500KB، و ineffective dynamic import لـ sonner.

---

## 21. git diff --stat (نطاق هذه المرحلة)

ملفات Operational Master Data الأساسية (جديدة + معدّلة ضمن الميزات التسعة + routes/nav/keys/master-data re-exports): تقريباً عشرات الملفات الجديدة تحت:

```
src/features/{ports,terminals,shipping-lines,freight-forwarders,agents,suppliers,document-types,charge-types,shipment-update-statuses}/**
src/features/master-data/**
src/routes/AppRoutes.tsx
src/config/moduleNavigation.ts
src/lib/query-keys.ts
docs/FRONTEND_V5_OPERATIONAL_MASTER_DATA_REPORT.md
```

(إحصاء working tree الكلي يشمل أيضًا Foundation/Transport غير المرتبطة بهذه المرحلة.)

---

## 22. هل Master Data جاهزة لبدء Shipment Core؟

**نعم — جاهزة للبدء** من جهة Frontend Operational Master Data:

- الموارد التسعة متوافقة مع Postman endpoints + permissions
- Selects الأساسية للشحنات جاهزة (Port/Terminal/ShippingLine/Agent/DocumentType/ChargeType…)
- Route Guards + Can + Sidebar ✅
- Typecheck + Build ✅
- لم يُنفَّذ Shipments/Clearance/Transport في هذه المرحلة ✅

**تحفظ:** إنشاء Port (وربما بعض Master Data الأخرى) قد يفشل على Backend إلى أن تُحدَّث Form Requests/Resources لتطابق Schema V5 — موثّق أعلاه كفجوة Backend وليست اختراع FE.

---

*End of report.*

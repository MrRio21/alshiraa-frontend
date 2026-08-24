/**
 * V5 Integration Smoke Test — API flow mirroring Frontend UI actions
 * Run: node scripts/v5-integration-smoke-test.mjs
 */
const BASE = process.env.API_BASE || 'http://logistics.test/api/v1';
const results = [];
const state = { ids: {}, errors: [], bugs: { frontend: 0, backend: 0, fixed: 0 } };

function log(step, status, detail = '') {
  const entry = { step, status, detail, ts: new Date().toISOString() };
  results.push(entry);
  const icon = status === 'PASS' ? '✓' : status === 'FAIL' ? '✗' : status === 'WARN' ? '!' : '→';
  console.log(`${icon} [${step}] ${status}${detail ? ': ' + detail : ''}`);
}

async function api(method, path, body, token, opts = {}) {
  const headers = { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    ...opts,
  });
  let json = null;
  const text = await res.text();
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, ok: res.ok, json, headers: res.headers };
}

function items(json) {
  return json?.data?.items ?? json?.data ?? [];
}

function firstItem(json) {
  const list = items(json);
  return Array.isArray(list) ? list[0] : json?.data;
}

async function main() {
  const runId = Date.now().toString(36).toUpperCase();

  // 1. Login
  let r = await api('POST', '/auth/login', {
    email: 'developer@example.com',
    password: 'password',
    device_name: 'v5-smoke-test',
  });
  if (!r.ok || !r.json?.data?.token) {
    log('Login', 'FAIL', `HTTP ${r.status} ${r.json?.message || ''}`);
    return finish(false);
  }
  const token = r.json.data.token;
  state.ids.userId = r.json.data.user?.id;
  log('Login', 'PASS', `user=${r.json.data.user?.email}`);

  r = await api('GET', '/auth/me', null, token);
  if (!r.ok) { log('Auth/me', 'FAIL', `HTTP ${r.status}`); return finish(false); }
  log('Auth/me', 'PASS', `name=${r.json.data?.name}`);

  // 2. Master Data smoke
  for (const ep of ['/countries?per_page=5', '/cities?per_page=5', '/ports?per_page=5', '/terminals?per_page=5', '/agents?per_page=5', '/shipping-lines?per_page=5']) {
    r = await api('GET', ep, null, token);
    if (r.status >= 500) { log(`MasterData ${ep}`, 'FAIL', `HTTP ${r.status}`); }
    else log(`MasterData ${ep}`, r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);
  }

  // Port create/update smoke
  const portsR = await api('GET', '/ports?per_page=1', null, token);
  const port = firstItem(portsR.json);
  state.ids.portId = port?.id;
  state.ids.countryId = port?.country_id;
  state.ids.cityId = port?.city_id;

  if (port) {
    r = await api('PUT', `/ports/${port.id}`, {
      name_en: port.name_en,
      name_ar: port.name_ar || 'ميناء',
      port_type: port.port_type || 'sea',
      country_id: port.country_id,
      city_id: port.city_id,
      is_active: true,
    }, token);
    log('Port update', r.ok ? 'PASS' : 'FAIL', `id=${port.id} HTTP ${r.status}`);
  }

  // Fetch reference data
  const [terminalsR, agentsR, linesR, clientsR, usersR, chargeTypesR, docTypesR, driversR, vehiclesR] = await Promise.all([
    api('GET', '/terminals?per_page=5', null, token),
    api('GET', '/agents?per_page=5', null, token),
    api('GET', '/shipping-lines?per_page=5', null, token),
    api('GET', '/clients?per_page=10', null, token),
    api('GET', '/users?per_page=20&role=employee', null, token).catch(() => api('GET', '/users?per_page=20', null, token)),
    api('GET', '/shipment-charge-types?per_page=20', null, token),
    api('GET', '/document-types?per_page=20', null, token),
    api('GET', '/transport-drivers?per_page=20&is_active=true', null, token),
    api('GET', '/transport-vehicles?per_page=20&is_active=true', null, token),
  ]);

  const terminal = firstItem(terminalsR.json);
  const agent = firstItem(agentsR.json);
  const line = firstItem(linesR.json);
  let client = firstItem(clientsR.json);
  const employee = firstItem(usersR.json);
  const citiesR = await api('GET', '/cities?per_page=10', null, token);
  const cities = items(citiesR.json);
  const city1 = cities[0];
  const city2 = cities[1] || cities[0];

  // 3. Client
  if (!client) {
    r = await api('POST', '/clients', {
      client_code: `CL-${runId}`,
      name_ar: 'عميل اختبار',
      name_en: `Smoke Client ${runId}`,
      client_type: 'company',
      is_active: true,
    }, token);
    client = r.json?.data;
    log('Client create', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
  } else {
    log('Client use existing', 'PASS', `id=${client.id}`);
  }
  state.ids.clientId = client?.id;

  // Sub client
  r = await api('POST', '/sub-clients', {
    client_id: client.id,
    sub_client_code: `SUB-${runId}`,
    name_ar: 'فرع',
    name_en: `Sub ${runId}`,
    is_active: true,
  }, token);
  const subClient = r.ok ? r.json?.data : null;
  if (r.ok) log('Sub Client create', 'PASS', `id=${subClient?.id}`);
  else log('Sub Client create', 'WARN', `HTTP ${r.status} ${r.json?.message || ''}`);

  // 4. Contract + rates
  r = await api('POST', '/contracts', {
    client_id: client.id,
    contract_number: `CNT-${runId}`,
    title: `Smoke Contract ${runId}`,
    start_date: '2026-01-01',
    end_date: '2027-12-31',
    status: 'active',
  }, token);
  const contract = r.json?.data;
  log('Contract create', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
  if (!contract) return finish(false);
  state.ids.contractId = contract.id;

  r = await api('POST', `/contracts/${contract.id}/clearance-rates`, {
    cargo_category: 'mixed_container',
    base_price: 500,
    additional_container_price: 200,
    currency_code: 'SAR',
  }, token);
  log('Clearance Rate', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

  r = await api('POST', `/contracts/${contract.id}/transport-rates`, {
    from_city_id: city1?.id,
    to_city_id: city2?.id,
    cargo_category: 'mixed_container',
    price: 1000,
    currency_code: 'SAR',
  }, token);
  const transportRate = r.json?.data;
  log('Transport Rate', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status} min=${transportRate?.price}`);

  // Verify contract details
  r = await api('GET', `/contracts/${contract.id}`, null, token);
  const contractDetail = r.json?.data;
  const hasRates = (contractDetail?.clearance_rates?.length || contractDetail?.clearanceRates?.length || 0) > 0;
  log('Contract rates visible', hasRates ? 'PASS' : 'FAIL', `clearance rates count`);

  // 5. Shipment
  r = await api('POST', '/shipments', {
    transaction_number: `TXN-${runId}`,
    client_id: client.id,
    sub_client_id: subClient?.id ?? null,
    operation_type: 'import',
    shipment_mode: 'sea',
    cargo_form: 'container',
    transaction_date: '2026-08-07',
    port_of_entry_id: port?.id,
    port_of_loading_id: port?.id,
    terminal_id: terminal?.id,
    agent_id: agent?.id,
    shipping_line_id: line?.id,
    bl_number: `BL-${runId}`,
    gross_weight: 12000,
    net_weight: 10000,
    packages_count: 100,
    notes: 'V5 smoke test shipment',
  }, token);
  const shipment = r.json?.data;
  log('Shipment create', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status} ${r.json?.message || ''}`);
  if (!shipment) return finish(false);
  state.ids.shipmentId = shipment.id;

  r = await api('GET', `/shipments/${shipment.id}`, null, token);
  log('Shipment detail', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

  // 6. Container
  r = await api('POST', `/shipments/${shipment.id}/containers`, {
    container_number: `CONT${runId}`,
    container_size: '40',
    container_type: 'HC',
    current_status: 'registered',
  }, token);
  const container = r.json?.data;
  log('Container create', r.ok ? 'PASS' : 'FAIL', `id=${container?.id}`);

  // 7. Apply contract price
  r = await api('POST', `/shipments/${shipment.id}/apply-contract-price`, {
    client_contract_id: contract.id,
    cargo_category: 'mixed_container',
    container_count: 1,
  }, token);
  const appliedPrice = r.json?.data;
  log('Apply Contract Price', r.ok ? 'PASS' : 'FAIL',
    appliedPrice ? `total=${appliedPrice.applied_total ?? appliedPrice.total_price}` : `HTTP ${r.status}`);

  r = await api('GET', `/shipments/${shipment.id}/contract-price`, null, token);
  log('Contract price snapshot', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

  // 8. Stage + Assignment
  for (const stage of ['entry', 'follow_up']) {
    r = await api('POST', `/shipments/${shipment.id}/transfer-stage`, { to_stage: stage }, token);
    log(`Transfer stage → ${stage}`, r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status} ${r.json?.message || ''}`);
  }

  if (employee?.id) {
    r = await api('POST', `/shipments/${shipment.id}/assign`, {
      user_id: employee.id,
      assignment_type: 'manual',
    }, token);
    log('Assignment', r.ok ? 'PASS' : 'FAIL', `user=${employee.id}`);
  }

  r = await api('GET', `/shipments/${shipment.id}/stage-history`, null, token);
  log('Stage history', r.ok ? 'PASS' : 'FAIL', `entries=${items(r.json)?.length ?? 0}`);

  r = await api('GET', `/shipments/${shipment.id}/assignment-history`, null, token);
  log('Assignment history', r.ok ? 'PASS' : 'FAIL');

  // 9. Clearance
  r = await api('PUT', `/shipments/${shipment.id}/clearance`, {
    bayan_number: `BAY-${runId}`,
    bayan_status: 'final',
    bayan_date: '2026-08-07',
    customs_payment_status: 'paid',
    fasah_status: 'completed',
    release_status: 'released',
  }, token);
  if (!r.ok) {
    r = await api('POST', `/shipments/${shipment.id}/clearance`, {
      bayan_number: `BAY-${runId}`,
      bayan_status: 'final',
      bayan_date: '2026-08-07',
      customs_payment_status: 'paid',
    }, token);
  }
  log('Clearance upsert', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

  // 10. Document requirement + upload skip (no file in CI)
  const docType = firstItem(docTypesR.json);
  if (docType) {
    r = await api('POST', `/shipments/${shipment.id}/document-requirements`, {
      document_type_id: docType.id,
      is_required: true,
    }, token);
    log('Document requirement', r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);
    // Mark as not_required to satisfy readiness without file upload
    const req = r.json?.data;
    if (req?.id) {
      r = await api('PUT', `/shipments/${shipment.id}/document-requirements/${req.id}`, {
        status: 'not_required',
      }, token);
      log('Document requirement waive', r.ok ? 'PASS' : 'WARN');
    }
  }

  // 11. Shipment update
  const statusesR = await api('GET', '/shipment-update-statuses?per_page=5', null, token);
  const updateStatus = firstItem(statusesR.json);
  r = await api('POST', `/shipments/${shipment.id}/updates`, {
    status_id: updateStatus?.id ?? 1,
    update_text: 'Smoke test update',
    internal_note: 'Integration test',
  }, token);
  log('Shipment update', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

  // 12. Delivery details
  r = await api('PUT', `/shipments/${shipment.id}/delivery-details`, {
    pickup_city_id: city1?.id,
    delivery_city_id: city2?.id,
    recipient_name: 'Smoke Receiver',
    recipient_phone: '0500000001',
    location_url: 'https://maps.example.com/loc',
  }, token);
  if (!r.ok) {
    r = await api('POST', `/shipments/${shipment.id}/delivery-details`, {
      pickup_city_id: city1?.id,
      delivery_city_id: city2?.id,
      recipient_name: 'Smoke Receiver',
      recipient_phone: '0500000001',
    }, token);
  }
  log('Delivery details', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

  // 13. Delivery order (if agents exist)
  if (agent?.id) {
    r = await api('POST', `/shipments/${shipment.id}/delivery-orders`, {
      agent_id: agent.id,
      status: 'linked',
      order_number: `DO-${runId}`,
    }, token);
    log('Delivery order', r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);
  }

  // 14. Charges — ensure paid if any port fee charges exist
  const chargeType = firstItem(chargeTypesR.json);
  if (chargeType) {
    r = await api('POST', `/shipments/${shipment.id}/charges`, {
      charge_type_id: chargeType.id,
      amount: 100,
      payment_responsibility: 'client',
      payment_status: 'paid',
      currency_code: 'SAR',
    }, token);
    log('Charge create (paid)', r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);
  }

  // 15. Transport readiness — expect false first if incomplete
  r = await api('GET', `/shipments/${shipment.id}/transport-readiness`, null, token);
  let readiness = r.json?.data;
  log('Transport readiness initial', r.ok ? 'PASS' : 'FAIL',
    `ready=${readiness?.ready} missing=${JSON.stringify(readiness?.missing_requirements || [])}`);

  if (!readiness?.ready) {
    // Fix any remaining gaps
    if (readiness?.missing_requirements?.includes('bayan_final') || readiness?.missing_requirements?.includes('customs_fees_paid')) {
      await api('PUT', `/shipments/${shipment.id}/clearance`, {
        bayan_status: 'final',
        customs_payment_status: 'paid',
      }, token);
    }
    r = await api('GET', `/shipments/${shipment.id}/transport-readiness`, null, token);
    readiness = r.json?.data;
  }
  log('Transport readiness final', readiness?.ready ? 'PASS' : 'FAIL',
    `ready=${readiness?.ready} missing=${JSON.stringify(readiness?.missing_requirements || [])}`);
  state.transportReady = readiness?.ready;

  // 16. Transfer to transport
  if (readiness?.ready) {
    r = await api('POST', `/shipments/${shipment.id}/transfer-stage`, { to_stage: 'transport' }, token);
    log('Transfer to transport', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
  }

  // 17. Transport Request
  r = await api('POST', '/transport-requests', {
    shipment_id: shipment.id,
    pickup_city_id: city1?.id,
    delivery_city_id: city2?.id,
    recipient_name: 'Smoke Receiver',
    recipient_phone: '0500000001',
    priority: 'normal',
    notes: 'Smoke transport request',
  }, token);
  let transportRequest = r.json?.data;
  if (!r.ok && r.status === 409) {
    const existingR = await api('GET', `/transport-requests?shipment_id=${shipment.id}&per_page=1`, null, token);
    transportRequest = firstItem(existingR.json);
    log('Transport Request create', 'WARN', `409 reused existing id=${transportRequest?.id}`);
  } else {
    log('Transport Request create', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
  }

  if (transportRequest?.id) {
    r = await api('POST', `/transport-requests/${transportRequest.id}/accept`, {}, token);
    log('Transport Request accept', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

    // Price floor Test A — below minimum
    r = await api('POST', `/transport-requests/${transportRequest.id}/convert-to-order`, {
      execution_type: 'company',
      client_contract_id: contract.id,
      customer_price: 1,
      currency_code: 'SAR',
    }, token);
    const priceFloorReject = !r.ok && (r.status === 422 || r.status === 400);
    log('Price Floor Test A (below min)', priceFloorReject ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

    // Price floor Test B — at/above minimum
    const minPrice = transportRate?.price ?? 1000;
    r = await api('POST', `/transport-requests/${transportRequest.id}/convert-to-order`, {
      execution_type: 'company',
      client_contract_id: contract.id,
      customer_price: minPrice,
      currency_code: 'SAR',
    }, token);
    const order = r.json?.data;
    log('Price Floor Test B (>= min)', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status} order=${order?.id}`);
    state.ids.orderId = order?.id;

    // 18. Order containers
    if (order?.id && container?.id) {
      r = await api('POST', `/transport-orders/${order.id}/containers`, {
        shipment_container_id: container.id,
      }, token);
      log('Order container link', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

      // Duplicate should fail
      const dup = await api('POST', `/transport-orders/${order.id}/containers`, {
        shipment_container_id: container.id,
      }, token);
      log('Order container duplicate blocked', !dup.ok ? 'PASS' : 'FAIL', `HTTP ${dup.status}`);
    }

    // Mark order ready
    if (order?.id) {
      r = await api('POST', `/transport-orders/${order.id}/mark-ready`, {}, token);
      log('Order mark ready', r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);
    }

    // 19. Trip — ensure fleet exists
    let driver = firstItem(driversR.json);
    let vehicle = firstItem(vehiclesR.json);
    if (!driver) {
      r = await api('POST', '/transport-drivers', {
        driver_code: `DRV-${runId}`,
        name_ar: 'سائق اختبار',
        name_en: `Driver ${runId}`,
        phone: '0501111111',
        identity_number: '1234567890',
        license_number: `LIC-${runId}`,
        license_expiry_date: '2027-12-31',
        driver_type: 'company',
        is_active: true,
      }, token);
      driver = r.json?.data;
      log('Driver create', r.ok ? 'PASS' : 'FAIL', `id=${driver?.id}`);
    }
    if (!vehicle) {
      r = await api('POST', '/transport-vehicles', {
        vehicle_code: `VEH-${runId}`,
        plate_number: `PLT${runId.slice(-4)}`,
        plate_type: 'Private',
        vehicle_type: 'Flatbed',
        ownership_type: 'company',
        is_active: true,
      }, token);
      vehicle = r.json?.data;
      log('Vehicle create', r.ok ? 'PASS' : 'FAIL', `id=${vehicle?.id}`);
    }
    if (order?.id) {
      r = await api('POST', '/transport-trips', {
        transport_order_id: order.id,
        planned_start_at: '2026-08-07 10:00:00',
        notes: 'Smoke trip',
      }, token);
      const trip = r.json?.data;
      log('Trip create', r.ok ? 'PASS' : 'FAIL', `id=${trip?.id} status=${trip?.status}`);
      state.ids.tripId = trip?.id;

      // Assignment
      if (trip?.id && driver?.id && vehicle?.id) {
        r = await api('POST', `/transport-trips/${trip.id}/assign`, {
          driver_id: driver.id,
          vehicle_id: vehicle.id,
        }, token);
        log('Trip assign', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

        // Conflict test — second trip same driver
        const trip2R = await api('POST', '/transport-trips', {
          transport_order_id: order.id,
          planned_start_at: '2026-08-07 11:00:00',
        }, token);
        const trip2 = trip2R.json?.data;
        if (trip2?.id) {
          const conflict = await api('POST', `/transport-trips/${trip2.id}/assign`, {
            driver_id: driver.id,
            vehicle_id: vehicle.id,
          }, token);
          log('Assignment conflict blocked', !conflict.ok ? 'PASS' : 'WARN', `HTTP ${conflict.status}`);
          await api('POST', `/transport-trips/${trip2.id}/cancel`, { notes: 'cleanup' }, token);
        }

        // 20. Trip workflow
        const statuses = [
          'heading_to_pickup', 'at_pickup', 'loaded', 'port_exited',
          'in_transit', 'arrived', 'delivered',
        ];
        let tripStatus = 'assigned';
        for (const st of statuses) {
          r = await api('POST', `/transport-trips/${trip.id}/transition`, { status: st, notes: `→ ${st}` }, token);
          if (r.ok) tripStatus = st;
          else { log(`Trip transition ${st}`, 'FAIL', `HTTP ${r.status} ${r.json?.message || ''}`); break; }
        }
        log('Trip workflow', tripStatus === 'delivered' ? 'PASS' : 'FAIL', `final=${tripStatus}`);

        // 21. POD
        if (tripStatus === 'delivered') {
          r = await api('POST', `/transport-trips/${trip.id}/pod`, {
            receiver_name: 'POD Receiver',
            receiver_phone: '0500000002',
            delivery_status: 'delivered',
            notes: 'Smoke POD',
          }, token);
          log('POD create', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

          r = await api('POST', `/transport-trips/${trip.id}/pod/generate`, {}, token);
          log('POD PDF generate', r.ok || r.status === 200 ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

          r = await api('GET', `/transport-trips/${trip.id}/pod`, null, token);
          const pod = r.json?.data;
          log('POD reload', r.ok ? 'PASS' : 'FAIL', `pdf=${pod?.pdf_generated ?? pod?.pdf_ready}`);
        }

        // 22. Expenses (trip-scoped in V5)
        r = await api('POST', `/transport-trips/${trip.id}/expenses`, {
          expense_type: 'fuel',
          amount: 250,
          expense_date: '2026-08-07',
          notes: 'Smoke expense pending',
        }, token);
        const expensePending = r.json?.data;
        log('Expense create (pending)', r.ok ? 'PASS' : 'FAIL', `id=${expensePending?.id} HTTP ${r.status}`);

        if (expensePending?.id) {
          r = await api('PUT', `/transport-trips/${trip.id}/expenses/${expensePending.id}`, {
            amount: 260,
            notes: 'Updated pending',
          }, token);
          log('Expense update pending', r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);

          r = await api('POST', `/transport-trips/${trip.id}/expenses/${expensePending.id}/approve`, {}, token);
          log('Expense approve', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
        }

        // Billing readiness failure with pending expense
        const expensePending2R = await api('POST', `/transport-trips/${trip.id}/expenses`, {
          expense_type: 'toll',
          amount: 50,
          expense_date: '2026-08-07',
        }, token);
        const expensePending2 = expensePending2R.json?.data;

        r = await api('GET', `/transport-orders/${order.id}/billing-readiness`, null, token);
        let billing = r.json?.data;
        log('Billing readiness (pending expense)', billing?.ready === false ? 'PASS' : 'WARN',
          `ready=${billing?.ready} missing=${JSON.stringify(billing?.missing_requirements || [])}`);

        if (expensePending2?.id) {
          await api('POST', `/transport-trips/${trip.id}/expenses/${expensePending2.id}/approve`, {}, token);
        }

        // Complete trip
        r = await api('POST', `/transport-trips/${trip.id}/transition`, { status: 'completed' }, token);
        log('Trip complete', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

        // 23. Cost summary
        r = await api('GET', `/transport-orders/${order.id}/cost-summary`, null, token);
        const costs = r.json?.data;
        log('Cost summary', r.ok ? 'PASS' : 'FAIL',
          costs ? `customer=${costs.customer_price} expenses=${costs.approved_expenses_total}` : '');

        // 24. Billing readiness final
        r = await api('GET', `/transport-orders/${order.id}/billing-readiness`, null, token);
        billing = r.json?.data;
        log('Billing readiness final', billing?.ready ? 'PASS' : 'FAIL',
          `ready=${billing?.ready} missing=${JSON.stringify(billing?.missing_requirements || [])}`);
        state.billingReady = billing?.ready;
      }
    }
  }

  // 25. Yard optional
  r = await api('POST', '/yards', {
    code: `YRD-${runId}`,
    name_ar: 'ساحة',
    name_en: `Yard ${runId}`,
    city_id: city1?.id,
    is_active: true,
  }, token);
  const yard = r.json?.data;
  log('Yard create', r.ok ? 'PASS' : 'WARN', `id=${yard?.id}`);

  if (yard?.id) {
    r = await api('POST', `/yards/${yard.id}/yard-slots`, {
      slot_code: `S1-${runId}`,
      slot_type: 'container',
      capacity_units: 10,
      status: 'available',
    }, token);
    const slot = r.json?.data;
    log('Yard slot', r.ok ? 'PASS' : 'WARN', `id=${slot?.id}`);

    r = await api('POST', '/yard-service-rates', {
      yard_id: yard.id,
      service_code: 'storage',
      service_name_ar: 'تخزين',
      billing_unit: 'day',
      rate: 100,
      currency_code: 'SAR',
      is_active: true,
    }, token);
    log('Yard service rate', r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);

    if (slot?.id && container?.id) {
      r = await api('POST', '/yard-entries', {
        yard_id: yard.id,
        yard_slot_id: slot.id,
        shipment_container_id: container.id,
        entry_type: 'inbound',
        entry_at: '2026-08-07T10:00:00',
      }, token);
      const entry = r.json?.data;
      log('Yard entry', r.ok ? 'PASS' : 'WARN', `id=${entry?.id}`);

      if (entry?.id) {
        r = await api('GET', `/yard-entries?yard_id=${yard.id}`, null, token);
        log('Yard entries filter', r.ok ? 'PASS' : 'WARN', `count=${items(r.json)?.length ?? 0}`);

        r = await api('POST', `/yard-entries/${entry.id}/exit`, {
          exit_at: '2026-08-07T18:00:00',
        }, token);
        log('Yard exit', r.ok ? 'PASS' : 'WARN', `HTTP ${r.status}`);
      }
    }
  }

  // Error handling smoke — 422 validation
  r = await api('POST', '/shipments', { transaction_number: '' }, token);
  log('422 validation (empty shipment)', r.status === 422 ? 'PASS' : 'WARN', `HTTP ${r.status}`);

  return finish(true);
}

function finish(ran) {
  const failed = results.filter(x => x.status === 'FAIL').length;
  const passed = results.filter(x => x.status === 'PASS').length;
  console.log('\n=== SUMMARY ===');
  console.log(`PASS: ${passed}  FAIL: ${failed}  WARN: ${results.filter(x => x.status === 'WARN').length}`);
  console.log(JSON.stringify({ results, state, failed, passed }, null, 2));
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });

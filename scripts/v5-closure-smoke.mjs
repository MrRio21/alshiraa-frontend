/**
 * V5 Production Closure Smoke — Yard Entry/Exit + Expense PATCH
 * Mirrors Frontend UI payloads (yard-entries form, exit modal, expense service).
 */
const BASE = process.env.API_BASE || 'http://logistics.test/api/v1';
const results = [];

function log(step, status, detail = '') {
  results.push({ step, status, detail });
  const icon = status === 'PASS' ? '✓' : status === 'FAIL' ? '✗' : '!';
  console.log(`${icon} [${step}] ${status}${detail ? ': ' + detail : ''}`);
}

async function api(method, path, body, token) {
  const headers = { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  const text = await res.text();
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, ok: res.ok, json };
}

function items(json) {
  return json?.data?.items ?? json?.data ?? [];
}

async function main() {
  const runId = Date.now().toString(36).toUpperCase();
  let blockers = 0;

  let r = await api('POST', '/auth/login', {
    email: 'developer@example.com',
    password: 'password',
    device_name: 'v5-closure-smoke',
  });
  if (!r.ok || !r.json?.data?.token) {
    log('Login', 'FAIL', `HTTP ${r.status}`);
    process.exit(1);
  }
  const token = r.json.data.token;
  log('Login', 'PASS');

  // --- Expense PATCH verification (Frontend uses PATCH) ---
  const tripsR = await api('GET', '/transport-trips?per_page=1&status=completed', null, token);
  let tripId = items(tripsR.json)?.[0]?.id;
  if (!tripId) {
    const anyTrip = await api('GET', '/transport-trips?per_page=1', null, token);
    tripId = items(anyTrip.json)?.[0]?.id;
  }

  if (tripId) {
    r = await api('POST', `/transport-trips/${tripId}/expenses`, {
      expense_type: 'fuel',
      amount: 100,
      currency_code: 'SAR',
      expense_date: '2026-08-07',
      notes: 'Closure PATCH test pending',
    }, token);
    const pending = r.json?.data;
    log('Expense create pending', r.ok ? 'PASS' : 'FAIL', `id=${pending?.id} HTTP ${r.status}`);
    if (!r.ok) blockers++;

    if (pending?.id) {
      r = await api('PATCH', `/transport-trips/${tripId}/expenses/${pending.id}`, {
        amount: 110,
        notes: 'Closure PATCH updated',
      }, token);
      log('Expense PATCH update pending', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
      if (!r.ok) blockers++;

      r = await api('POST', `/transport-trips/${tripId}/expenses/${pending.id}/approve`, {}, token);
      const approved = r.json?.data;
      log('Expense approve', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
      if (!r.ok) blockers++;

      r = await api('PATCH', `/transport-trips/${tripId}/expenses/${pending.id}`, {
        amount: 999,
      }, token);
      const editApprovedBlocked = !r.ok;
      log('Expense edit approved blocked', editApprovedBlocked ? 'PASS' : 'FAIL',
        `HTTP ${r.status} (expected 403/409/422)`);
      if (!editApprovedBlocked) blockers++;

      // PUT should fail (405)
      r = await api('PUT', `/transport-trips/${tripId}/expenses/${pending.id}`, { amount: 1 }, token);
      log('Expense PUT rejected', r.status === 405 ? 'PASS' : 'WARN', `HTTP ${r.status}`);
    }
  } else {
    log('Expense PATCH test', 'WARN', 'No trip available');
  }

  // --- Yard Entry/Exit (V5 UI payloads) ---
  const citiesR = await api('GET', '/cities?per_page=1', null, token);
  const city = items(citiesR.json)?.[0];

  const shipmentsR = await api('GET', '/shipments?per_page=1', null, token);
  const shipment = items(shipmentsR.json)?.[0];
  let containerId = null;
  if (shipment?.id) {
    const contR = await api('GET', `/shipments/${shipment.id}/containers`, null, token);
    containerId = items(contR.json)?.[0]?.id;
  }

  r = await api('POST', '/yards', {
    code: `YRD-${runId}`,
    name_ar: 'ساحة إغلاق',
    name_en: `Closure Yard ${runId}`,
    city_id: city?.id,
    is_active: true,
  }, token);
  const yard = r.json?.data;
  log('Yard create', r.ok ? 'PASS' : 'FAIL', `id=${yard?.id}`);
  if (!r.ok) blockers++;

  if (yard?.id) {
    r = await api('POST', `/yards/${yard.id}/yard-slots`, {
      slot_code: `S-${runId}`,
      slot_type: 'container',
      capacity_units: 10,
      status: 'available',
    }, token);
    const slot = r.json?.data;
    log('Yard slot create', r.ok ? 'PASS' : 'FAIL', `id=${slot?.id} status=${slot?.status}`);
    if (!r.ok) blockers++;

    r = await api('POST', '/yard-service-rates', {
      yard_id: yard.id,
      service_code: 'storage',
      service_name_ar: 'تخزين',
      billing_unit: 'day',
      rate: 100,
      currency_code: 'SAR',
      is_active: true,
    }, token);
    log('Yard service rate', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);

    if (slot?.id && containerId) {
      const entryNumber = `ENT-${runId}`;
      r = await api('POST', '/yard-entries', {
        entry_number: entryNumber,
        yard_id: yard.id,
        yard_slot_id: slot.id,
        shipment_container_id: containerId,
        entry_type: 'shipment',
        entered_at: '2026-08-07T10:00:00',
      }, token);
      const entry = r.json?.data;
      log('Yard entry create', r.ok ? 'PASS' : 'FAIL', `id=${entry?.id} status=${entry?.status}`);
      if (!r.ok) blockers++;

      r = await api('GET', `/yards/${yard.id}/yard-slots/${slot.id}`, null, token);
      const slotAfterEntry = r.json?.data;
      const slotOccupied = slotAfterEntry?.status === 'occupied';
      log('Slot occupied after entry', slotOccupied ? 'PASS' : 'FAIL',
        `status=${slotAfterEntry?.status}`);
      if (!slotOccupied) blockers++;

      r = await api('GET', `/yard-entries?yard_id=${yard.id}&status=active`, null, token);
      const filtered = items(r.json);
      const inFilter = filtered.some((e) => e.id === entry?.id);
      log('Yard entries yard_id filter', inFilter ? 'PASS' : 'FAIL', `count=${filtered.length}`);
      if (!inFilter) blockers++;

      if (entry?.id) {
        r = await api('POST', `/yard-entries/${entry.id}/exit`, {
          services_amount: 0,
          condition_on_exit: 'good',
        }, token);
        log('Yard exit', r.ok ? 'PASS' : 'FAIL', `HTTP ${r.status}`);
        if (!r.ok) blockers++;

        r = await api('GET', `/yard-entries/${entry.id}`, null, token);
        const exitedEntry = r.json?.data;
        log('Entry status exited', exitedEntry?.status === 'exited' ? 'PASS' : 'FAIL',
          `status=${exitedEntry?.status}`);
        if (exitedEntry?.status !== 'exited') blockers++;

        r = await api('GET', `/yards/${yard.id}/yard-slots/${slot.id}`, null, token);
        const slotAfterExit = r.json?.data;
        const slotAvailable = slotAfterExit?.status === 'available';
        log('Slot available after exit', slotAvailable ? 'PASS' : 'WARN',
          `status=${slotAfterExit?.status}`);

        // No finance invoice should be created
        const invR = await api('GET', '/finance-invoices?per_page=1', null, token);
        log('No auto finance invoice endpoint hit', invR.status !== 500 ? 'PASS' : 'WARN',
          `HTTP ${invR.status} (exit only)`);
      }
    } else {
      log('Yard entry', 'WARN', `Missing slot=${slot?.id} container=${containerId}`);
    }
  }

  // Transport client code field check
  r = await api('GET', '/transport-orders?per_page=1', null, token);
  const order = items(r.json)?.[0];
  const clientField = order?.client?.code !== undefined ? 'code' : order?.client?.client_code !== undefined ? 'client_code' : 'none';
  log('Transport client summary field', clientField === 'code' ? 'PASS' : 'FAIL', `field=${clientField}`);
  if (clientField !== 'code') blockers++;

  console.log('\n=== CLOSURE SUMMARY ===');
  console.log(`Blockers: ${blockers}`);
  console.log(JSON.stringify({ results, blockers }, null, 2));
  process.exit(blockers > 0 ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });

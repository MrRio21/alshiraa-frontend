# Transport Frontend — Current Source of Truth

Current Transport implementation must follow Backend:

`docs/TRANSPORT_V1_CURRENT_FLOW.md`

Old Transport Request reports are historical. Do not use them as implementation authority.

## Current operational flow

Follow-up → Work Queue → Order → Trips → planned → heading_to_pickup → in_transit → delivered → completed → POD → Expenses → Billing Readiness

Transport Requests are retired.

The retired path `Transport Request → Accept → Convert to Order` must not be rebuilt in the frontend.

Future Transport frontend work must not use old V5 Transport reports as implementation authority.

See instead:

- Backend: `docs/TRANSPORT_V1_CURRENT_FLOW.md`
- This file: `docs/TRANSPORT_CURRENT_SOURCE.md`

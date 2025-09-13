# Supabase Integration (service_app only)

This app now uses Supabase as the source of truth, and does not persist to localStorage. All reads/writes target the `service_app` schema only.

## Prerequisites

- Environment variables in `.env.local`:
  - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon key
  - `SUPABASE_SERVICE_ROLE_KEY` — service role key (server-only; used by API routes/health)

- Run the schema SQL in `db/schema.sql` (Supabase SQL editor):
  - Creates `service_app` schema
  - Enums: `ticket_status`, `ticket_priority`, `ticket_substatus`
  - Tables: `service_app.customers`, `service_app.tickets`
  - RLS: permissive for prototyping; tighten for prod

- Supabase API setting: expose the `service_app` schema via PostgREST
  - Dashboard → Project Settings → API → Configuration → Exposed schemas (db_schemas)
  - Add `service_app` to the list (alongside `public`, `storage`, etc.)
  - This is required so the client can call `.schema("service_app")` endpoints.

### Expose `service_app` Schema (Step‑by‑Step)
- Open Supabase Dashboard for your project
- Go to `Settings` → `API`
- Find `Config` → `Exposed schemas (db_schemas)`
- Add `service_app` to the comma‑separated list and click `Save`
- If a `Restart API` button is shown, click it
- Restart your Next.js dev server so env changes are picked up

## App Changes

- Client and server Supabase clients are in `lib/supabaseClient.ts`.
- Tickets context (`context/TicketsContext.tsx`) now:
  - Loads tickets from `service_app.tickets` on mount
  - Creates tickets by inserting into `service_app.tickets`
  - Updates/deletes propagate to Supabase
  - Local storage is no longer used

- Customer lookup and upsert (`lib/customers.ts`) now hit `service_app.customers`:
  - `findCustomerByPhone(phone)` → `select` by normalized phone
  - `upsertCustomer(record)` → `upsert` with `onConflict: 'phone'`

## Status Mapping

The UI uses legacy statuses (`OPEN/ASSIGNED/IN_PROGRESS/RESOLVED/CLOSED`). The DB has new statuses (`open`, `pending`, `submited to cancel`, `cancelled`). The context maps between them to avoid breaking the UI:

- DB `open` → UI `OPEN`
- DB `pending` → UI `ASSIGNED`
- DB `submited to cancel` → UI `RESOLVED`
- DB `cancelled` → UI `CLOSED`

Writes map UI → DB as:

- `OPEN` → `open`
- `ASSIGNED`/`IN_PROGRESS` → `pending`
- `RESOLVED` → `submited to cancel`
- `CLOSED` → `cancelled`

If you want a different mapping (e.g., introduce more granular states or use substatus), update the helper functions at the bottom of `context/TicketsContext.tsx`.

## Verify Locally

1. `npm install`
2. `npm run dev`
3. Create a ticket in the UI (`/tickets/new`)
4. Confirm data exists in Supabase:
   - SQL: `select * from service_app.tickets order by created_at desc limit 10;`
   - Or open `http://localhost:3000/api/health/supabase` to check connectivity.

## Troubleshooting

- Health endpoint is ok but no rows appear
  - Ensure the Supabase API exposes `service_app` in Project Settings → API → Exposed schemas (`db_schemas`). If not set, client-side inserts to `.schema("service_app")` are blocked.
  - Restart your dev server after changing `.env.local` so Next.js picks up keys.
  - Check browser DevTools → Network tab when submitting the ticket. Look for the `rest/v1/tickets` request; any 4xx/5xx will include an error JSON (e.g., schema not exposed).
  - Confirm RLS policies exist and allow your role: this SQL should return rows (not an error): `select 1 from service_app.tickets limit 1;`
  - Try the API route: `GET /api/tickets` — this queries `service_app.tickets` using the service role key and should return `{ ok: true, items: [...] }`.

## Production RLS

The current RLS policies allow anonymous read/write (prototype). Before production:

- Replace `using (true)` / `with check (true)` with rules that scope rows to authenticated users/roles (e.g., `auth.role()` or `auth.uid()` columns).
- Consider moving write operations to server routes with the service role key and using stricter client policies.

## Notes

- The schema file removes any previously created views/RPC in `public`/`tally` so all data flows through `service_app` only.
- If you cannot expose the `service_app` schema at the API layer, the client calls will fail. In that case, either:
  - ask your admin to add `service_app` to `db_schemas`, or
  - move tables into an exposed schema and update the code accordingly.

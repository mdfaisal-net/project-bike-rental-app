# PR description

**Proposed title:** `EPMCDMETST-61530: Complete bike rental pickup and return`

**Jira:** [EPMCDMETST-61530](https://jiraeu.epam.com/browse/EPMCDMETST-61530)

## Summary

Bookings can now be picked up and returned instead of staying `UPCOMING` until cancel. Check-in moves `UPCOMING` → `ACTIVE` (bike stays `BOOKED`). Check-out moves `ACTIVE` → `COMPLETED` (bike becomes `AVAILABLE`). Customers act on their own booking from Upcoming and Confirmation; admins paste a booking ID on `/admin/station`. Repeat check-in/out on the target state is a 200 no-op. Cancel still works while `ACTIVE`.

## Why

QR payloads already carried `{ bookingId }`, but the lifecycle never ran, so occupancy never cleared and history never showed completed trips. `ACTIVE` and `COMPLETED` already existed on `BookingStatus` and were unused.

## Files changed and why

**Server**

- `server/src/services/BookingService.ts` — `parseBookingId`, `assertCanAccess` (owner or admin), `checkIn` / `checkOut`; `getById` and cancel take `role`
- `server/src/controllers/BookingController.ts`, `server/src/routes/booking.routes.ts` — `PUT /api/bookings/:id/check-in` and `check-out`
- `server/src/entities/User.ts` — `toJSON()` omits `passwordHash` from API payloads
- `server/src/services/BookingService.test.ts` — Node `node:test` coverage for the lifecycle
- `server/package.json`, `server/tsconfig.json` — test script; exclude `*.test.ts` from compile

**Client**

- `client/src/services/bookingService.ts` — `checkIn` / `checkOut` wrappers
- `client/src/pages/UpcomingBookingsPage.tsx`, `BookingConfirmationPage.tsx` — Check in / Check out / Cancel; confirmation is status-aware and handles load errors
- `client/src/pages/AdminStationPage.tsx`, `App.tsx`, `Navbar.tsx` — admin station lookup at `/admin/station`
- `client/src/components/BookingLifecycleActions.tsx`, `client/src/services/api.ts` — shared actions + `getApiErrorMessage`
- `client/src/types.ts`, history/station pages — optional bike; `bikeDisplayName`
- `client/src/index.css` — confirmation centering + action row
- Login, Register, Admin Bikes, `types.ts` enums — `verbatimModuleSyntax` / `erasableSyntaxOnly` so `npm run build` passes

**Docs / SDLC**

- `docs/sdlc/EPMCDMETST-61530/*` — requirements, architecture, design review, impl plan, PR description
- `.sdlc/state.yaml` — pipeline state (include or drop as you prefer)

## Test evidence

- `server`: `npm test` — **17/17** pass (`BookingService` happy, edge, failure)
- `server`: `npm run build` — pass
- `client`: `npm run lint` — pass (1 pre-existing AuthContext warning)
- `client`: `npm run build` — pass
- Integration / e2e / CI — **not present** in the repo
- UI was not click-tested in a browser from this pipeline

## Known limitations

- No camera QR scan; paste/type booking ID only
- No `STAFF` role; admin is the station actor
- `hours` is billing-only; no overdue workflow
- Missing bike row: booking still completes; UI shows “Unknown bike”
- Returned `booking.bike.status` can still be stale (occupancy uses `GET /api/bikes/status`)
- Upcoming/confirmation buttons stay enabled while a request is in flight
- No route-level or client tests
- Root README still omits the new endpoints and `/admin/station`

## Reviewer checklist

- [ ] Requirements and architecture still match the change
- [ ] Tests cover happy, edge, and failure paths
- [ ] No secrets committed
- [ ] Jira key is in the PR title or body
- [ ] Owner check-in/out and admin station paste-ID both work
- [ ] Foreign user gets 403; invalid id gets 400; missing booking gets 404
- [ ] Second check-in/out on the target state is a no-op
- [ ] Cancel while `ACTIVE` frees the bike
- [ ] Booking JSON does not include `passwordHash`

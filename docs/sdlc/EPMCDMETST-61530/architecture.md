# Architecture

- **Jira:** EPMCDMETST-61530
- **Chosen option:** Option A — Extend `BookingService` with `PUT /api/bookings/:id/{pickup,return}` + admin Check-In/Out panel

## Context

Requirements add admin pickup (`UPCOMING → ACTIVE`) and return (`ACTIVE → COMPLETED`, bike → `AVAILABLE`) to the existing lifecycle. The backend already has the needed building blocks: `BookingStatus` includes `ACTIVE`/`COMPLETED`, booking creation sets the bike to `BOOKED` and generates a QR payload `{ bookingId }`, `cancel` implements the `PUT /:id/cancel` pattern, history already returns `COMPLETED` bookings, and `adminMiddleware` restricts routes to `ADMIN`. The client already has an admin-only page (`/admin/bikes` via `ProtectedRoute adminOnly`) and a `bookingService` client.

## Decision

Extend the existing bookings vertical slice instead of adding a new rentals namespace:

- Mirror `cancel` exactly: new `pickup`/`return` controller methods delegating to new `BookingService.pickupBooking()` / `returnBooking()`, exposed as `PUT` routes guarded by `adminMiddleware`.
- Add a compact **Check-In / Out panel** on the existing `AdminBikesPage` (no new route, page, or nav entry), plus `pickup`/`return` helpers and a booking-ID parser in `bookingService.ts`.
- No database schema changes.

This gives the smallest diff (fits the 3-task cap), reuses existing auth/admin/history behavior, and stays consistent with the repository's OOP layering.

## Options considered

| Option | Summary | Trade-offs |
| --- | --- | --- |
| A (chosen) | Extend `BookingService`; `PUT /api/bookings/:id/{pickup,return}`; panel on `AdminBikesPage` | Smallest diff, consistent with `/:id/cancel`; check-in UI shares a bikes-admin page |
| B (rejected) | New `RentalLifecycleService`; `POST /api/rentals/action`; separate `/admin/rentals` page | Cleaner separation for future growth, but new namespace/service/page boilerplate beyond this scope |

## Components and data flow

1. **Routes** (`server/src/routes/booking.routes.ts`): keep global `authMiddleware`; add `PUT /:id/pickup` and `PUT /:id/return`, each additionally guarded by `adminMiddleware` (non-admin → `403`).
2. **Controller** (`BookingController`): thin `pickup`/`return` handlers that parse the numeric id and delegate to the service, returning `200` with the updated booking.
3. **Service** (`BookingService`):
   - Validate `Number.isInteger(id) && id > 0` (rejects `NaN`, non-integers, `<= 0`) → otherwise `400` (DR-2).
   - Load the booking without owner restriction (admin acts on any booking) → otherwise `404`.
   - `pickupBooking`: require `UPCOMING` (else `409`); set `ACTIVE`; bike untouched (`BOOKED`).
   - `returnBooking`: require `ACTIVE` (else `409`); in a single `AppDataSource.transaction`, set booking `COMPLETED`, set its bike to `AVAILABLE` only if `bike.status === BOOKED` (preserving `MAINTENANCE`, DR-1), and sync `booking.bike.status` before returning `200` (DR-3).
4. **QR payload** (`QrCodeService`): unchanged — still encodes `{"bookingId": <id>}`.
5. **Client API** (`client/src/services/bookingService.ts`): add `pickup(id)` / `returnBike(id)` (`PUT` calls), and a small `parseBookingIdInput()` helper that accepts a raw numeric id **or** pasted QR JSON text and extracts the numeric `bookingId` (invalid input is rejected in the UI without an API call).
6. **Admin UI** (`AdminBikesPage`): Check-In/Out panel with one input (booking ID or QR payload), **Pickup** and **Return** buttons, success/error feedback showing the resulting booking status, and an automatic bikes-table reload after a successful Return (DR-4).
7. **Renter UI**: unchanged — `ACTIVE` bookings already appear under Upcoming, `COMPLETED` under History.

## APIs / events

| API | Auth | Success | Errors |
| --- | --- | --- | --- |
| `PUT /api/bookings/:id/pickup` | User + `ADMIN` | `200` booking with status `ACTIVE` | `400` invalid id · `403` non-admin · `404` not found · `409` not `UPCOMING` |
| `PUT /api/bookings/:id/return` | User + `ADMIN` | `200` booking with status `COMPLETED`; bike `AVAILABLE` | `400` invalid id · `403` non-admin · `404` not found · `409` not `ACTIVE` |

## Data model changes

None. `BookingStatus` and `BikeStatus` already contain all required values; no migrations or timestamp columns are added in this educational run.

## Risks and assumptions

- Concurrent double-pickup/return races are possible but acceptable for this SQLite demo; the return transaction prevents a half-applied booking/bike update.
- Identification is by pasted QR JSON text or manual ID entry only — no camera scanning.
- Admin actions are intentionally not audited (no actor/timestamp recorded).
- On return, the bike is set to `AVAILABLE` directly, per the approved assumptions.

## Out of scope for this design

Payments/fees, WebSockets, camera scanning, a `STAFF` role, `pickedUpAt`/`returnedAt` timestamps, and a separate rentals service/page.

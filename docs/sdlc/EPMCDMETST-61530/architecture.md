# Architecture

- **Jira:** [EPMCDMETST-61530](https://jiraeu.epam.com/browse/EPMCDMETST-61530)
- **Chosen option:** A — extend `BookingService` and `/api/bookings`
- **Date:** 2026-08-23

## Context

Requirements: pickup (`UPCOMING` → `ACTIVE`, bike stays `BOOKED`) and return (`ACTIVE` → `COMPLETED`, bike `AVAILABLE`). Admin can act on any booking; the owner can act on theirs. Lookup is pasted booking ID. Repeat transitions are 200 no-ops. Cancel stays allowed on `ACTIVE`.

Today: create sets `UPCOMING` + `BOOKED`; only cancel mutates status. `getById` 403s non-owners even for admin. UI has Upcoming, Confirmation (QR), History, and Admin bikes.

## Decision

Keep lifecycle in **`BookingService`**. Add `checkIn` / `checkOut`. Same Express router, JWT. Authorize **owner or admin** in the service (pass `userId` + `role`). Add customer buttons on existing pages; add `/admin/station` for ID paste. No new tables, roles, or services.

## Options considered

| Option | Summary | Trade-offs |
| --- | --- | --- |
| **A (chosen)** | Extend bookings | Fits cancel pattern; booking routes mix renter + station |
| B | Separate `/api/station` | Clearer split; duplicated rules |
| C | New workflow module | Too heavy for two transitions |

## State machine

```
UPCOMING --check-in--> ACTIVE --check-out--> COMPLETED
    |                    |
    +------ cancel ------+-----> CANCELLED  (bike AVAILABLE)
```

| Action | From | To | Bike | If already in target |
| --- | --- | --- | --- | --- |
| check-in | UPCOMING | ACTIVE | BOOKED (unchanged) | ACTIVE → 200 no-op |
| check-out | ACTIVE | COMPLETED | AVAILABLE | COMPLETED → 200 no-op |
| cancel | UPCOMING or ACTIVE | CANCELLED | AVAILABLE | (unchanged 4xx if already cancelled) |

Illegal: check-in from CANCELLED/COMPLETED; check-out from UPCOMING/CANCELLED → **400**. Missing booking → **404**. Non-owner non-admin → **403**.

## Components

**Server** (`BookingService` + `BookingController` + `booking.routes.ts`)

- `assertCanAccess(booking, userId, role)` — owner or `ADMIN`; use on get, cancel, check-in, check-out (admin may cancel any booking).
- `parseBookingId(param)` — non-numeric/empty → **400**.
- `checkIn(id, userId, role)` / `checkOut(id, userId, role)`.
- Missing bike row: still persist booking status; skip bike update.
- Check-in: do not change bike status unless it is already `BOOKED` (leave `MAINTENANCE` / `AVAILABLE` unchanged).
- Controller reads `req.user!.id` and `req.user!.role`.

**API** (all JWT)

- `PUT /api/bookings/:id/check-in`
- `PUT /api/bookings/:id/check-out`
- `GET /api/bookings/:id` — admin can load any id (needed for station paste).

**Client**

- `bookingService.checkIn(id)` / `checkOut(id)`.
- Upcoming + Confirmation: Check in if `UPCOMING`, Check out if `ACTIVE`; Cancel still on both. Confirmation title/copy follows status (not always “Booking Confirmed”).
- New `AdminStationPage` at `/admin/station` (`adminOnly`): number input, Check in / Check out, result/error. Navbar link next to Admin.
- Occupancy: unchanged `GET /api/bikes/status` poll after bike becomes `AVAILABLE`.

**Data:** no schema change. Existing `BookingStatus` / `BikeStatus` enums.

## Risks and assumptions

- Forgetting admin bypass on `getById` breaks station lookup (403).
- Check-in/out + bike update should stay sequential like cancel (same SQLite process; no extra transaction unless we already wrap cancel).
- `hours` unused for lifecycle.
- QR stays `{ bookingId }`; UI uses numeric id, no scanner.

## Out of scope for this design

Payments, overdue, WebSockets, camera scan, `STAFF` role, new microservice.

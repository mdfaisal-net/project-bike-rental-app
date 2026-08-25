# Implementation plan

- **Jira:** EPMCDMETST-61530
- **Branch (proposed):** `feat/EPMCDMETST-61530-pickup-return`
- **Date:** 2026-08-23

## Sequence

| ID | Task | Depends on | Blocked by | Files (expected) | Status |
| --- | --- | --- | --- | --- | --- |
| T1 | `parseBookingId` + `assertCanAccess`; `getById` / `cancel` take `role` (admin may cancel any) | — | — | `server/src/services/BookingService.ts`, `server/src/controllers/BookingController.ts` | done |
| T2 | `checkIn`: UPCOMING→ACTIVE; no-op if ACTIVE; 400 otherwise; bike unchanged unless BOOKED | T1 | — | `server/src/services/BookingService.ts` | done |
| T3 | `checkOut`: ACTIVE→COMPLETED; no-op if COMPLETED; bike AVAILABLE if row exists | T1 | — | `server/src/services/BookingService.ts` | done |
| T4 | Routes + controller: `PUT /api/bookings/:id/check-in` and `check-out` | T2, T3 | — | `server/src/routes/booking.routes.ts`, `server/src/controllers/BookingController.ts` | done |
| T5 | Client API wrappers `checkIn` / `checkOut` | T4 | — | `client/src/services/bookingService.ts` | done |
| T6 | Upcoming page: Check in / Check out / Cancel by status | T5 | — | `client/src/pages/UpcomingBookingsPage.tsx` | done |
| T7 | Confirmation: status-aware title + same actions (DR6) | T5 | — | `client/src/pages/BookingConfirmationPage.tsx` | done |
| T8 | `AdminStationPage` + `/admin/station` route + navbar | T4 | — | new page, `client/src/App.tsx`, `client/src/components/Navbar.tsx` | done |

## Prerequisites

- No schema migration
- No new npm dependencies
- JWT already includes `role`

## Notes

- Implement **one task at a time**; wait for review between tasks.
- Tests are SDLC phase 6 (DR8 deferred).
- Feature branch is created at the start of Implement (phase 5), not in this file-write step.

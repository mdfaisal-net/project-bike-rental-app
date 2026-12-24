# Implementation plan

- **Jira:** EPMCDMETST-61530
- **Branch (proposed):** `feat/cursor_EPMCDMETST-61530-pickup-return`

## Sequence (max 3 tasks)

| ID | Task | Depends on | Blocked by | Files (expected) | Status |
| --- | --- | --- | --- | --- | --- |
| **T1** | Add `pickupBooking` and `returnBooking` in `BookingService` with positive-integer ID validation (`400`), `404`/`409` checks, transaction on return, `MAINTENANCE` guard (DR-1), and synced `booking.bike.status` (DR-3) | — | — | `server/src/services/BookingService.ts` | done |
| **T2** | Expose `PUT /api/bookings/:id/pickup` and `PUT /api/bookings/:id/return` behind `adminMiddleware` in controller and routes | T1 | T1 | `server/src/controllers/BookingController.ts`, `server/src/routes/booking.routes.ts` | done |
| **T3** | Add `pickup`, `returnBike`, and `parseBookingIdInput` in client `bookingService.ts`, plus the Check-In/Out panel on `AdminBikesPage` (reloading bikes after return, DR-4) | T2 | T2 | `client/src/services/bookingService.ts`, `client/src/pages/AdminBikesPage.tsx` | done |

## Prerequisites

- Approved `requirements.md`, `architecture.md`, and `design-review.md` (complete).
- Feature branch `feat/cursor_EPMCDMETST-61530-pickup-return` created in Phase 5 from the currently checked-out branch (`main` if on `main`, or current feature branch if on a feature branch).

## Notes

- Capped at 3 tasks for low token usage / educational demo.

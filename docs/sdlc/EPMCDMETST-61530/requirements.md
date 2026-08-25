# Requirements

- **Jira:** [EPMCDMETST-61530](https://jiraeu.epam.com/browse/EPMCDMETST-61530)
- **Title:** Complete bike rental lifecycle (pickup and return)
- **Date:** 2026-08-23

## Problem

Users can book a bike and get a QR payload `{ bookingId }`, but a booking never leaves `UPCOMING` except via cancel. The bike stays `BOOKED`, occupancy badges never clear after a successful rental, and history never shows completed trips. `ACTIVE` and `COMPLETED` already exist on `BookingStatus` and are unused.

## In scope

- Pickup / check-in: `UPCOMING` → `ACTIVE`; bike stays `BOOKED`.
- Return / check-out: `ACTIVE` → `COMPLETED`; bike becomes `AVAILABLE`.
- Identify a booking by **pasting booking ID** (QR payload is that ID). No camera scanning in v1.
- **Admin** can check in/out any booking from an admin/station UI.
- **Customer** can check in/out **their own** booking from the customer UI (upcoming/confirmation).
- Cancel remains allowed for `UPCOMING` **and** `ACTIVE` (bike returns to `AVAILABLE`).
- Repeat pickup or return on an already-correct state is **success no-op** (same status, no error).
- Completed bookings appear in booking history (existing history query already includes `COMPLETED`).

## Out of scope

- Payments, overdue fees, WebSockets
- Camera-based QR scanning
- New `STAFF` role (admin is the station actor in v1)
- Changing how `hours` is priced (`hours` is billing-only; no overdue state in v1)

## Functional requirements

1. Authenticated **admin** can submit a booking ID to check in or check out.
2. Authenticated **user** who **owns** the booking can check in or check out that booking.
3. Other users get **403** for a booking they do not own (non-admin).
4. Unknown booking ID → **404**.
5. Illegal transition (e.g. return while `UPCOMING`, pickup while `CANCELLED`/`COMPLETED`) → **4xx** with a clear message — except when the booking is **already** in the target state, which is **200 no-op**.
6. Pickup: `UPCOMING` → `ACTIVE`; bike remains `BOOKED`.
7. Return: `ACTIVE` → `COMPLETED`; bike → `AVAILABLE`.
8. Cancel: `UPCOMING` or `ACTIVE` → `CANCELLED`; bike → `AVAILABLE`.
9. Customer UI: actions on upcoming/active booking (and confirmation page) using booking ID already on screen.
10. Admin UI: input for booking ID plus Check in / Check out.

## Acceptance criteria

- [ ] A booked bike can be picked up and later returned without cancelling.
- [ ] After pickup, booking is `ACTIVE` and bike is `BOOKED`.
- [ ] After return, booking is `COMPLETED` and bike is `AVAILABLE`.
- [ ] Completed rentals appear in booking history.
- [ ] Invalid booking IDs are rejected with a clear 4xx.
- [ ] Foreign (non-owner, non-admin) booking IDs are rejected with 403.
- [ ] Second pickup while already `ACTIVE` succeeds as no-op.
- [ ] Second return while already `COMPLETED` succeeds as no-op.
- [ ] Cancel works while `ACTIVE` and frees the bike.

## Assumptions

- Existing JWT auth and `UserRole.ADMIN` / `USER` are sufficient.
- QR remains `{ bookingId }`; v1 uses typed/pasted ID, not a scanner.
- `hours` does not drive a late-return workflow in v1.

## Open questions

- None remaining from the clarification round.

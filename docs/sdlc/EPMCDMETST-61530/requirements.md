# Requirements

- **Jira:** EPMCDMETST-61530
- **Title:** Complete bike rental lifecycle (pickup and return)
- **Date:** 2026-12-24

## Problem

Users can book a bike and receive a QR code encoding `{ bookingId }`, and the bike is marked `BOOKED`. However, bookings never transition from `UPCOMING` to `ACTIVE` or `COMPLETED` — only `CANCELLED` is implemented. As a result, occupancy badges, booking history, and the QR code rental loop are incomplete.

## In scope

- **Pickup / check-in (Admin only):** Transition a booking from `UPCOMING` → `ACTIVE`; bike remains `BOOKED`.
- **Return / check-out (Admin only):** Transition a booking from `ACTIVE` → `COMPLETED`; bike becomes `AVAILABLE`.
- **Booking identification:** Accept either a numeric `bookingId` or the existing QR JSON payload (`{"bookingId": <id>}`).
- **Minimal admin frontend:** An admin-only UI section/page to enter a booking ID or paste a QR JSON payload and trigger **Pickup** or **Return**, displaying the updated booking status or error message.
- **Fresh implementation:** Implemented fresh on a new `feat/cursor_EPMCDMETST-61530-<slug>` branch (ignoring earlier [PR #1](https://github.com/mdfaisal-net/project-bike-rental-app/pull/1)).

## Out of scope

- Payments and overdue fees
- WebSockets / push notifications
- Camera-based QR scanning
- New `STAFF` role (reuses existing `ADMIN` role via `adminMiddleware`)

## Functional requirements

1. **Admin authorization:** Pickup and return endpoints require authentication (`authMiddleware`) and `ADMIN` role (`adminMiddleware`). Non-admin users receive `403`.
2. **Pickup transition:** An admin can pick up an `UPCOMING` booking. Status changes to `ACTIVE`; bike status remains `BOOKED`.
3. **Return transition:** An admin can return an `ACTIVE` booking. Status changes to `COMPLETED`; bike status changes to `AVAILABLE`.
4. **Input parsing & validation:** Both backend (or frontend helper + backend validation) reject invalid/non-numeric booking IDs with `400`, non-existent bookings with `404`, and invalid state transitions (e.g., picking up an `ACTIVE`/`COMPLETED`/`CANCELLED` booking or returning an `UPCOMING`/`COMPLETED`/`CANCELLED` booking) with `409`.
5. **History visibility:** Completed bookings automatically appear in `GET /api/bookings/history` (already filters `COMPLETED` and `CANCELLED`).
6. **Minimal admin UI:** Admin users can enter a booking ID or paste `{"bookingId": ...}`, click **Pickup** or **Return**, and see clear success or error feedback.

## Acceptance criteria

- [ ] A booked bike (`UPCOMING`) can be picked up by an `ADMIN` without cancelling; booking becomes `ACTIVE` and bike remains `BOOKED`.
- [ ] An `ACTIVE` booking can be returned by an `ADMIN`; booking becomes `COMPLETED` and bike becomes `AVAILABLE`.
- [ ] Completed rentals appear in the user's booking history.
- [ ] Non-admin users calling pickup/return receive `403`.
- [ ] Invalid booking IDs, non-existent bookings, or already-finished/invalid-state bookings are rejected with clear `4xx` errors (`400` / `404` / `409`).
- [ ] Admin can perform pickup and return from the minimal frontend using either a booking ID or QR JSON payload.

## Assumptions

- Transition rules: pickup only from `UPCOMING`; return only from `ACTIVE`; cancelling `UPCOMING` or `ACTIVE` bookings remains unchanged.
- No database schema migration required (status-only transitions; no `pickedUpAt`/`returnedAt` columns added for this educational run).
- On return, the bike is set to `AVAILABLE` directly.

## Open questions

- None (all clarifications resolved).

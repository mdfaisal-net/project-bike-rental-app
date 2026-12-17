# Implementation Plan - EPMCDMETST-61530

## Task List

| ID | Title | Size | Depends On | Status |
|---|---|---|---|---|
| T1 | Add lifecycle identifier and HTTP error helpers | S | — | pending |
| T2 | Add transactional booking lifecycle service operations | M | T1 | pending |
| T3 | Update cancellation to use the shared transaction pattern | S | T2 | pending |
| T4 | Add pickup and return API routes/controller actions | M | T1, T2 | pending |
| T5 | Add booking lifecycle client methods | S | T4 | pending |
| T6 | Add staff-style pickup/return UI | M | T5 | pending |
| T7 | Refresh booking and bike status views | S | T5, T6 | pending |
| T8 | Add lifecycle unit and integration tests | M | T2, T3, T4 | pending |
| T9 | Run build/test verification and document evidence | S | T6, T7, T8 | pending |

## Task Details

### T1 — Add lifecycle identifier and HTTP error helpers

**Goal:** Define a shared normalizer for numeric booking IDs and QR payload objects, plus lifecycle error mapping for `400`, `404`, `409`, and existing `403` behavior.

**Files to change:** `server/src/services/BookingService.ts`, `server/src/controllers/BookingController.ts`, `server/src/errors/AppError.ts`

**Definition of done:** Malformed/missing identifiers and unknown bookings have deterministic responses; no database state is changed.

### T2 — Add transactional booking lifecycle service operations

**Goal:** Implement `pickupBooking` and `returnBooking` with TypeORM transactions, booking/bike consistency checks, status rechecks, and `UPCOMING`/`ACTIVE` transition rules.

**Files to change:** `server/src/services/BookingService.ts`

**Definition of done:** Pickup commits `UPCOMING -> ACTIVE` plus keeps bike `BOOKED`; return commits `ACTIVE -> COMPLETED` plus sets bike `AVAILABLE`; stale transitions return `409`; rollback leaves both records unchanged.

### T3 — Update cancellation to use the shared transaction pattern

**Goal:** Refactor cancellation onto the same transactional booking/bike update pattern.

**Files to change:** `server/src/services/BookingService.ts`

**Definition of done:** Cancellation atomically sets booking `CANCELLED` and bike `AVAILABLE`; concurrent or invalid cancellation cannot partially update state.

### T4 — Add pickup and return API routes/controller actions

**Goal:** Expose authenticated `POST /api/bookings/pickup` and `POST /api/bookings/return` endpoints.

**Files to change:** `server/src/routes/booking.routes.ts`, `server/src/controllers/BookingController.ts`

**Definition of done:** Both endpoints accept numeric ID or QR payload, call T2 methods, and return the updated booking or mapped AppError status.

### T5 — Add booking lifecycle client methods

**Goal:** Add typed pickup/return API calls to the React service layer.

**Files to change:** `client/src/services/bookingService.ts`

**Definition of done:** Client can submit booking IDs or QR payloads and receive typed `Booking` results.

### T6 — Add staff-style pickup/return UI

**Goal:** Add an authenticated UI for entering a booking ID or `qrPayload` value and triggering pickup/return.

**Files to change:** Relevant booking page/component files, plus route/configuration if needed

**Definition of done:** Authenticated users can select pickup or return, submit either identifier form, and see success or API error feedback.

### T7 — Refresh booking and bike status views

**Goal:** Update QR confirmation, upcoming rentals, history, and live bike-availability views after lifecycle actions.

**Files to change:** `client/src/pages/BookingConfirmationPage.tsx`, `client/src/pages/UpcomingBookingsPage.tsx`, `client/src/pages/BookingHistoryPage.tsx`, availability polling/components as needed

**Definition of done:** Successful pickup/return visibly updates existing views or refreshes their data; no WebSocket is required.

### T8 — Add lifecycle unit and integration tests

**Goal:** Verify approved lifecycle behavior and failure modes.

**Files to change:** Add existing-compatible test files under `server/` and/or `client/`; exact test runner/location determined during implementation

**Definition of done:** Tests cover happy paths, malformed/unknown IDs, unauthenticated calls, cancelled/terminal states, rollback, cancellation consistency, and concurrency; no test runner is assumed until project scripts are inspected.

### T9 — Run build/test verification and document evidence

**Goal:** Verify the implementation and capture reproducible evidence.

**Files to change:** Test evidence only unless a build/test failure requires a code fix

**Definition of done:** Server build passes or limitation is recorded; lifecycle tests pass or each failure/absence is reported with commands and output.

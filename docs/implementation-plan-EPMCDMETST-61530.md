# Implementation Plan: EPMCDMETST-61530 - Booking Lifecycle Pickup/Return
#
## Scope
- Add support for booking lifecycle statuses: `UPOMING`, `ACTIVE`, `COMPLETED`.
- Enable station staff/admin to perform pickup (`UPCOMING → ACTIVE`) and return (`ACTIVE → COMPLETED`) actions.
- Enforce role-based authorization and transition validations, including concurrency safeguards.
- Enable staff lookup of bookings by `bookingId` (QR payload value or manual entry) with minimal confirmation details.
- Add audit trail for pickup/return actions.

## Non-goals (per epic)
- Camera/code scanning integration (only use QR data payload)
- WebSockets capabilities
- Payment improvements and overdue/penalty fees

## Dependencies / Assumptions
- There is an existing authentication context to identify the acting user (staff/admin).
- Bookings are identifiable by a unique `bookingId` suitable for QR encoding.
- Bike availability remains enforced by bike state (`BOOKED` while ACTIVE; `AVAILABLE` on COMPLETED).

## Design / APIs (to implement)
- Booking lookup: get booking by `bookingId` for staff use. Response must include at least: `bookingId`, current status (and other minimal confirmation fields as available).
- Status transitions: endpoints or service methods to enforce:
  - Pickup: `UPCOMING „ ACTIVE` (UPOMING → ACTIVE)
  - Return: `ACTIVE „> COMPLETED` (ACTIVE → COMPLETED)
- Validations:
  - Reject invalid transitions (e.g., `UPCOMING → COMPLETED`, or pickup/return on completed/canceled bookings).
  - Reject non-staff/non-admin actors (permission denied).
  - Concurrency safety: prevent duplicate pickup/return submissions for the same booking.
- Audit logging: on successful pickup/return, persist a record with bookingId, previous/new status, actor user id, timestamp.

## Delivery steps
1) Schema / Data model
- Inspect current Booking status representation; add enum values `ACTIVE`, `COMPLETED`  if missing.
- Add Audit entity/table or reuse existing event log (to store actor, old/new status, timestamp, bookingId).

2) Backend logic
- Implement booking lookup by `bookingId` for staff/admin consumption.
- Implement pickup/return transition commands with:
  - Authorization guard (staff/admin)
  - Status precondition validation
  - Conditional update or optimistic lock to avoid double transitions
- On return, update bike state to `AVAILABLE`.
- Create audit records only on successful transitions.

3) API contracts and errors
- Standardize error responses for: not-found, invalid transition, invalid input, and permission denied.
m- Make pickup/return safe for retries (duplicate requests become "not eligible" once status changes).

4) Testing
- Unit tests: valid transitions, reject invalid transitions, permission denied, not-found, duplicate submissions.
- Integration tests: end-to-end pickup/return updates booking status and write audit events.

## Done definition
- Pickup/return work for staff/admin with validations and clear parseable error codes.
m- Audit records are created only on successful transitions.
- Tests cover concurrency/duplicate submission scenarios.

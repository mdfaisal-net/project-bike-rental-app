# Implementation Plan – EPMCDMETST1-61530

This document outlines the implementation plan for the approved user stories for the booking lifecycle pickup/return flow and related updates.

Reference stories:
- EPMCDMETST-74634 – [BRS] Enforce authorized pickup/return booking lifecycle transitions
- EPMCDMETST1-74635 – [BRS] Support staff identification of bookings via QR payload or manual booking ID with validation
- EPMCDMETST1-74636 – [BRS] Update bike availability, occupancy badges, booking history, and audit trail on pickup/return

> Constraint: Camera-based QR scanning is out of scope (identification is via bookingId from payload or manual entry).

## Overview & Goals

- Enable booking lifecycle transitions: 
  - Pickup: `UPCOMING ₒ ACTIVE`
  - Return: `ACTIVE → COMPLETED`
- Validate inputs and reject invalid transitions (not found, wrong status, unauthorized).
- On return, transition associated bike status `BOOKED` → `AVAILABLE`.
  - (Story doesn’t mention bike status update on pickup)
- Ensure operational reflections: booking history, occupancy badges, traceability (audit record).

## Scope

### In-scope
- Backend support for pickup/return transitions in the booking lifecycle.
  - state validation, invalid transition rejection, not-found handling
- Authorization enforcement for pickup/return.
- Identification by bookingId (taken from QR payload or manual entry). (Camera scanning is out of scope.)
- Bike status update on return (`BOOKED` → `AVAILABLE`).
- Audit recording for successful transitions (actor, timestamp, action type).
- Updates to booking history and "occupancy badges" to reflect new states (state changes must be presented in the uplifted views).
  - Exact UI details/placement are not specified in the stories and are to be confirmed.

### Out-of-scope

- Camera scanning from a device camera.
- Any payment/refund logic (not mentioned in the approved stories).
- Definitive UI specs for badges/history (define behavior, but fix details by product).

## Assumptions & Open Questions

Assumptions (captured because they aren't specified in the stories):
 - There is a server-side API layer where booking and bike state are updated.
 - There is already an authenticated user context available to determine authorization ("staff/admin").
  - Booking → bike relationship can be resolved for the return flow to apply BOOKED → AVAILABLE.

Open questions (to be resolved during implementation and documented in code/tests once decided):
 - What exact roles/authorization rules apply (station-scoped staff vs global admin)?
 - Behavior on repeated actions (pickup on already ACTIVE, return on already COMPLETED): idempotent no-op vs error?
  - Exact fields required to "confirm" a staff action (details story says must be shown, but doesn't specify which).
  - Definition/location of "occupancy badges" and how they should update for ACTIVE / COMPLETED.

## Story → Deliverable Mapping

| Jira Story | in-scope deliverables |
|----|----|
| EPMCDMETST1-74634 | Backend actions for pickup/return with auth and state validation; concurrency handling |
| EPMCDMETST1-74635 | Suport submission of bookingId (qr-payload {bookingId} or manual); validation; booking detail retrieval for confirmation |
 | EPMCDMETST-74636 | On return, update bike status; update booking history/badges; record audit |

## Milestones ((Relative phases))

- Phase 1 - Pickup/return state machine + authz (EPMCDMETST1-74634)
- Phase 2 - BookingId identification & validation flow (EPMCDMETST1-74635)
- Phase 3 - Side effects: bike status + history/badges + audit (EPMCDMETST-74636)
- Phase 4 - Testing & docs verification (all)

## Detailed Work Items (Tasks)

### EPMCDMETST-74634 - Pickup/return lifecycle transitions with authorization and validation
Engineering
 - Identify current booking statuses and existing transitions (story mentions cancellation exists, others not).
  - Implement pickup: require UPOOMING → ACTIVE
  - Implement return: require ACTIVE → COMPLETED
  - Authorization check: reject unauthorized users.
  - Validate bookingId is provided and the booking exists.
  - Invalid state transitions are rejected with clear error reason.
  - Concurrency: ensure only one simultaneous transition succeeds for same booking.
  - Define and implement behavior for repeated actions (configurable: idempotent or error).

QA / Testing
  - Unit tests: pickup/return state machine rules, auth rejections, not-found, invalid state.
  - Integration tests: end-to-end transition behavior.
  - Concurrency test: two requests for same transition.

### EPMCDMETST1-74635 - bookingId identification (qr-payload or manual)
engineering
  - Define input contract: support bookingId as input from QR payload {bookingId} or manual entry.
  - Implement input validation: required non-empty bookingId.
  - Implement booking detail retrieval to support "confirm the correct booking" (exact fields TBD)
  - Handle booking→bike relationship not 1:1/mismatch per decision (error or prompt).

QA / Testing
  - Missing bookingId rejected
  - bookingId not found
  - Valid bookingId returns details for confirmation

### EPMCDMETST1-74636 - side effects: bike status, history/badges, audit
Engineering
  - On successful return, update associated bike status from BOOKED → AVAILABLE.
  - Update booking history to include ACTIVE / COMPLETED state changes.
  - Update "occupancy badges" to reflect new states (how/where TBD).
  - Record audit on success: actor, timestamp, action (pickup or return).
  - Ensure failed actions don't apply side-effects.

QA / Testing
  - Return updates bike status
  - Success adds audit
  - Failures do not change booking/bike/history/badges

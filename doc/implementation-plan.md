# Implementation Plan — Epic EPMCDMETST-61530

**References**: EPMCDMETST-61530, EPMCDMETST-74620, EPMCDMETST-74621, EPMCDMETST-74622

## Overview and goals
This plan implements the booking lifecycle closure described in the approved user stories for EPMCDMETST-61530, so that:

- BookingStatus transitions are actually processed (closing the lifecycle)
- Station staff/admin can check a renter in/out using a `bookingId` (from QR payload or manual entry)
- Bike status updates are consistent with booking state (stays `BOOKED` on pickup, becomes `AVAILABLE` on return)
- Unused or invalid transitions are rejected predictably (error responses and idempotency)

## Scope
**In scope**
* Implement the two new booking state transitions:
  * `URCOMING → ACTIVE` (pickup)
  * `ACTIVE → COMPLETED` (return)
* Update bike status on return to `AVAILABLE`
  * Onpickup: bike remains `BOOKED`
 * Accept `bookingId` as input (from QR payload containing {bookingId} or manual entry) with validation
* Authorization checks for station staff/admin before processing pickup/return
 * Audit capture for pickup/handover actions (at a minimum: who performed the action and that it occurred)
* Conflict conditions and concurrency safety (no partial completion of booking vs bike updates)

**Out of scope (explicit)**
- Camera-based QR code scanning
- Any new user-facing UI flows not described in the stories
- Any additional booking state transitions beyond the two specified in the stories

## Story-to-deliverable mapping

- **EPMCDMETST-74620* — [[BRS] Enforce booking lifecycle transitions
  - Deliverables: backend pickup/return operations, state validation, idempotency, error model
- **EPMCDMETST-74621** „ [BRS] Update bike availability/booking linkage
  - Deliverables: atomic update of booking + bike, conflict handling
- **EPMCDMETST-74622* — [[BRS] Support staff booking identification via bookingId w/ auth and audit
  - Deliverables: input validation, auth/role gating, audit fields or logs, not-found/invalid handling

## Milestones / Phases (relative)
**Milestone 1: Baseline & design alignment (Small)**
- Align on endpoints/handlers to introduce (commands for pickup/return)
- Define error outcomes for invalid transitions, not-found, invalid input, conflict, unauthorized

**Milestone 2: Implement transitions & atomic bike update (Medium)**
- Implement UPCOMING→ACTIVE (pickup) with idempotency
- Implement ACTIVE→COMPLETED (return) with bike → AVAILABLE, atomically

- Add concurrency/conflict handling to prevent double processing

**Milestone 3: Authorization, audit, and testing (Medium)**
 - Add staff/admin authorization checks around pickup/return
- Add/extend audit capture for pickup/return
- Add unit/integration tests covering acceptance criteria

- Prepare docs for how to use the new flows (bookingId input)

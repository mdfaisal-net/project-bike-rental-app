# Implementation Plan: EPMCDMETST-61530 – Complete bike rental lifecycle (pickup & return)

Epic: EPMCDMETST-61530 – Complete bike rental lifecycle (pickup and return)

Source user stories (approved):
- [BKS] Enable station staff/admin to complete bike pickup and return lifecycle transitions
- [BKS] Identify booking for pickup/return via QR payload or manual booking ID with validation and errors
- [BKS] Capture and expose audit details for pickup/return transitions

## 1) Scope

### In-scope
- Add booking lifecycle transitions:
  - Pickup/Check-in: `UPCOMING → ACTIVE` (bike remains `BOOKED`)
  - Return/Check-out: `ACTIVE → COMPLETED` (bike becomes `AVAILABLE`)
- Staff/admin can identify booking using:
  - existing QR payload containing `{ bookingId }`
  - manually-entered booking ID
- Validation of allowed transitions and clear errors for ineligible states
- Idempotency and concurrency safety (retry-safe operations)
- Audit logging/storage for pickup/return (who/when/method) and exposing it via an admin/support retrieval path

### Out-of-scope (as in epic)
- Payments, overdue fees
- WebSockets
- Camera-based scanning

## 2) Assumptions

- The system already has a Booking entity with BookingStatus values UPCOMING, ACTIVE, COMPLETED and cancel is already implemented.
- A bike is associated to a booking at booking creation (epic: bike is set to BOOKED when booking is created).
- This repo contains both `client/` and `server/` where implementation will land.

## 3) Open Questions (need confirmation)

1) Authorization/permissions
- Which roles can perform Pickup/Return (staff, admin, both)?
- Must staff belong to the same station as the booking?

2) Data contract
- What is the bookingId format?
- Is QR payload only bookingId or signed/tamper-proof (assumed out-of-scope unless confirmed)?

3) UI flow
- Where will staff complete pickup/return (admin portal, station app, other)?
- What booking details must be shown for confirmation before executing transition?

4) Audit
- Which audit fields are mandatory (actor, timestamp, method, stationId/device)?
- Where must audit details be exposed (booking details page, admin API)?

## 4) Milestones (phased)

### M1: Backend lifecycle transitions (Pickup/Return)
Goal: Provide server-side APIs to transition booking & bike state in a retry-safe way.
Deliverables:
- Pickup and Return endpoints
- State validation + error responses
- Concurrency/idempotency handling
Estimated effort: M

### M2: Booking identification (QR payload + manual bookingId)
Goal: Allow staff/admin to find booking via QR payload or manual ID and execute actions.
Deliverables:
- QR payload parser/validator
- Booking lookup support + error handling
- Client workflow (paste/enter)
Estimated effort: S

### M3: Audit trail + admin/support retrieval
Goal: Traceability for operations.
Deliverables:
- Audit event model
- Record audit on successful transitions
- Retrieval surface/endpoint
Estimated effort: S/M

## 5) Task Breakdown

> Task naming below is referenced in AC coverage tables.

### Work Item 1 (P0): [BKS] Enable station staff/admin to complete bike pickup and return lifecycle transitions

- Task 1.1 (Backend): Define allowed state transitions + validations
  - DoD: transitions UPCOMING->ACTIVE and ACTIVE->COMPLETED are explicitly enforced; invalid transitions return consistent errors.

- Task 1.2 (Backend): Implement Pickup/Return endpoints updating BookingStatus and Bike status
  - DoD: pickup sets booking ACTIVE, bike remains BOOKED; return sets booking COMPLETED and bike becomes AVAILABLE.

- Task 1.3 (Backend): Implement idempotency behavior
  - DoD: retrying an already-applied transition returns a safe response and does not create conflicting state.

- Task 1.4 (Backend): Concurrency safety
  - DoD: concurrent attempts do not create inconsistent booking/bike state.

- Task 1.5 (Backend): Ensure booking + bike updates cannot diverge
  - DoD: failure does not leave booking and bike in conflicting states.

- Task 1.6 (QA): Add automated tests for transition rules + errors
  - DoD: tests cover happy paths, invalid transitions, idempotency.

### Work Item 2 (P1): [BKS] Identify booking for pickup/return via QR payload or manual booking ID with validation and errors

- Task 2.1 (Backend): Parse QR payload and extract bookingId
  - DoD: payload parsing returns bookingId or validation error.

- Task 2.2 (Backend): Booking lookup API behavior for staff flow
  - DoD: lookup returns booking details for confirmation; 404 for unknown; clear errors for ineligible states.

- Task 2.3 (Frontend): Staff UI for entering bookingId or pasting QR payload + confirmation view
  - DoD: operator can input, see booking details, and trigger pickup/return when eligible.

- Task 2.4 (Frontend): Wire actions to APIs and display errors
  - DoD: ineligible/validation/not-found errors are surfaced clearly.

- Task 2.5 (QA): Tests for lookup + validation
  - DoD: tests cover invalid format, not found, ineligible booking.

### Work Item 3 (P1): [BKS] Capture and expose audit details for pickup/return transitions

- Task 3.1 (Backend): Add audit event model (actor/timestamp/method/action/bookingId)
  - DoD: audit structure is persisted (store TBD based on existing persistence).

- Task 3.2 (Backend): Record audit on successful transitions only
  - DoD: success writes one audit; rejected requests do not write success audit; no duplicate audits on no-op retries.

- Task 3.3 (Backend): Expose audit details for admin/support retrieval
  - DoD: audit can be fetched for a booking (surface TBD).

- Task 3.4 (QA): Tests for audit creation and no-audit-on-failure
  - DoD: tests cover pickup/return success and rejected scenarios.

## 6) Dependencies

- Product confirmation on permissions and staff workflow entry point.
- Confirmation of bookingId format and QR payload contract.
- Agreement on where audit history must be visible.

## 7) Risks + mitigations

- Risk: Partial updates leave booking/bike inconsistent.
  - Mitigation: enforce atomic/transactional update strategy; add tests for partial failure.

- Risk: Concurrency causes double updates/duplicate audit.
  - Mitigation: idempotent endpoints; concurrency control; uniqueness constraints for audit events.

- Risk: Ambiguous bookingId/QR contract.
  - Mitigation: confirm early; codify validation and document API contract.

## 8) Acceptance Criteria coverage

### Story: [BKS] Enable station staff/admin to complete bike pickup and return lifecycle transitions

- Given UPCOMING -> Pickup -> ACTIVE: covered by [Task 1.1, Task 1.2, Task 1.6]
- Given ACTIVE -> Return -> COMPLETED: covered by [Task 1.1, Task 1.2, Task 1.6]
- Bike stays BOOKED on pickup: covered by [Task 1.2, Task 1.6]
- Bike becomes AVAILABLE on return: covered by [Task 1.2, Task 1.6]
- Reject invalid pickup/return: covered by [Task 1.1, Task 1.6]
- Retry-safe/idempotent: covered by [Task 1.3, Task 1.6]
- Concurrency safety: covered by [Task 1.4, Task 1.6]
- No conflicting booking/bike states: covered by [Task 1.5, Task 1.6]

### Story: [BKS] Identify booking for pickup/return via QR payload or manual booking ID with validation and errors

- Parse QR payload bookingId: covered by [Task 2.1, Task 2.5]
- Manual bookingId lookup: covered by [Task 2.2, Task 2.5]
- Invalid bookingId format validation error: covered by [Task 2.1, Task 2.5]
- Not found error: covered by [Task 2.2, Task 2.5]
- Ineligible state indicated: covered by [Task 2.2, Task 2.4, Task 2.5]
- Return details for confirmation: covered by [Task 2.2, Task 2.3]

### Story: [BKS] Capture and expose audit details for pickup/return transitions

- Record who/when on pickup success: covered by [Task 3.1, Task 3.2, Task 3.4]
- Record who/when on return success: covered by [Task 3.1, Task 3.2, Task 3.4]
- Record method QR/manual: covered by [Task 3.1, Task 3.2, Task 3.4]
- Expose audit details for review: covered by [Task 3.3, Task 3.4]
- No audit on rejected requests: covered by [Task 3.2, Task 3.4]

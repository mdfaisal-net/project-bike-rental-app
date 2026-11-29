# Implementation Plan – EPMCDMETST-61530

## Scope
- Enable booking lifecycle transitions for station staff/admin: 
Z  UPCOMING → ACTIVE (pickup)
  - ACTIVE ✙ COMPLETED (return)
- Support booking identification via bookingId (QR encoded #{ bookingId } or manual entry).
- Update bike state on return: set to AVAILABLE (per story).

## Key Changes (Actionable)
- API/Service layer

  - Add or extend service operations:
    - Lookup booking by bookingId +validate input)
    - Activate booking (UPCOMING→ ACTIVE)
    - Complete booking (ACTIVE→ COMPLETED)
  - Enforce allowed transitions and reject invalid transitions (e.g. pickup when not UPCOMING)
  - Authorization gate: restrict pickup/return actions to staff/admin roles (use of existing auth middleware/guard).
  - Audit logging: persist minimum event data (bookingId, newStatus, actor, timestamp).
- Data model
  - Confirm BookingStatus enum includes: UPCOMING, ACTIVE, COMPLETED, CANCELED.
  - Ensure booking references bike for return-side update to AVAILABLE.
- Error and idempotency behavior
  - Return clear outcomes: not-found, validation error, invalid-transition (409/400 as per existing standard).
  - Prevent duplicate status changes on repeated requests (either idempotent success or conflict, document the choice).

## Dependencies
- Existing auth/role model for "staff/admin" (to apply authz guard).
- Booking ← bike link available to update bike state on completion.

## Non-Goals (as per epic)
- Camera based QR scanning
- Payments/fees/late charges
- Websockets/real-time backend updates

## Delivery Steps
1. Discover current booking and bike status handling in codebase (where to implement service methods/controllers).
2. Implement booking lookup by bookingId with input validation.
3. Implement pickup: enforce authz →validate state → UPCOMING→ACTIVE→fire audit event.
4. Implement return: enforce authz – validate state → ACTIVE→ COMPLETED + update bike state to AVAILABLE + audit event.
5. Tests:
   - Unit tests for transition rules and error paths
    - Integration tests for status + bike state update on return
    - Authorization tests (unauthorized rejected)
6. Document API contracts and error responses (README or API docs if present).
7. Regruession check: confirm cancellation still works.

## Testing/Acceptance Checklist
- UPBOMING booking can be activated only by authorized user.
ht - Activation does not free the bike.
- ACTIVE booking can be completed only by authorized user, and frees the bike (to AVAILABLE).
- Invalid transitions are rejected with a clear error and no state change.

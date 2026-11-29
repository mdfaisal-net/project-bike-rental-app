# Implementation Plan �$ EPMCDMETST-61530

User stories covered:
- EPMCDMETST-74590 – [BKS] Enforce staff/admin authorization for booking pickup and return transitions
- EPMCDMETST-74591 – [BKS] Validate booking state transitions and handle invalid/duplicate requests safely
- EPMMDDMETST-74592 – [BKS] Support booking lookup by bookingId (from QR payload or manual entry) with clear error handling

## Scope
- Protect booking state transitions (pickup/return) so only staff/admin can execute them.
- Validate state transitions (e.g. only allow expected next states) and make transitions idempotent.
- Add booking lookup by bookingId with clear not-found/validation errors (QR or manual entry flow).

## Key changes (intended)
- API: add/update endpoints for booking actions (controller/router) to:
  - Enforce role-based authorization (admin/staff).
  - Validate current state → requested transition and reject invalid or out-of-order requests.
  - Make transitions idempotent (return success if already in target state, or return a clear conflict response).
- Service?Repository: centralize transition rules and error types (e.g. Conflict/BadRequest/Forbidden/NotFound).
- Lookup: add a flow to fetch booking by bookingId (from QR payload or manual entry) and return a clear 404 if missing.
- Tests: add unit/example integration tests for:
  - Authorization enforcement (customer vs staff/admin).
  - Valid/invalid/duplicate transitions.
  - Lookup by bookingId not-found and success cases.

## Dependencies / Assumptions
- Roles staff/admin exist in the auth system and are available on the request context.
- Booking domain has a state field that can be used to enforce transitions.

## Non-goals
- Add new roles or change auth mechanisms.
- Change the QR payload format or create a new QR generator.

## Delivery steps
1. Locate booking pickup/return endpoints and current auth/role checks.
2. Implement role-gate for actions (staff/admin only).
3. Add state machine/validation for allowed transitions and idempotency handling.
4. Implement bookingId lookup path and error responses.
5. Add tests and run CI (if available).
6. Update API docs or sample requests if repo has them.

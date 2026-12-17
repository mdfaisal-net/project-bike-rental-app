# Design Review - EPMCDMETST-61530

## Summary

The Option A architecture is compatible with the existing Express, TypeORM, and SQLite stack, but implementation must include transactional updates, concurrency guards, an explicit authorization policy, and focused lifecycle tests before it is implementation-ready.

## Findings

| ID | Severity | Area | Finding | Resolution |
|---|---|---|---|---|
| DR-01 | MUST-FIX | API | Existing routes, controller, and service do not expose pickup or return operations. | Add pickup and return routes, controller actions, and service methods. |
| DR-02 | MUST-FIX | Authorization | The architecture did not resolve who may change booking lifecycle state. | Any authenticated JWT user may perform pickup or return for this Epic. |
| DR-03 | MUST-FIX | Consistency | Existing booking and bike updates are not grouped into one transaction. | Use one TypeORM transaction for pickup, return, and cancellation. |
| DR-04 | MUST-FIX | Concurrency | State validation alone does not prevent duplicate concurrent transitions. | Recheck booking/bike state in the write transaction and reject stale transitions with `409 Conflict`. |
| DR-05 | SHOULD-FIX | Identifier validation | Numeric ID and QR payload validation outcomes were not fully defined. | Return `400` for malformed input, `404` for unknown bookings, and `409` for invalid or repeated states. |
| DR-06 | SHOULD-FIX | Test coverage | The architecture did not include a lifecycle test strategy. | Test success, authorization, malformed identifiers, rollback, invalid states, and concurrent operations. |

## Agreed Design Decisions

- Pickup changes `UPCOMING` -> `ACTIVE`; bike remains `BOOKED`.
- Return changes `ACTIVE` -> `COMPLETED`; bike becomes `AVAILABLE`.
- Cancellation remains supported and uses the same transactional pattern.
- Repeated or invalid transitions return `409 Conflict`.
- Numeric booking IDs and QR `{ bookingId }` payloads are accepted.
- Browser camera scanning remains out of scope.

## Architecture Changes Made

- Defined the authenticated-user authorization policy.
- Added explicit identifier and bike-state error outcomes.
- Added transaction requirements for pickup, return, and cancellation.
- Added concurrent-transition behavior and focused verification coverage.

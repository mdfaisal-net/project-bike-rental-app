# Requirements - EPMCDMETST-61530

## User Story

> Complete the bike rental lifecycle so station staff can check a renter in at pickup and check them out at return using the booking ID or QR payload. Pickup changes an upcoming booking to active, and return changes an active booking to completed and makes the bike available again.

## Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | The system must accept both a numeric booking ID and a QR payload containing `{ bookingId }`. |
| FR-02 | Pickup must identify an existing booking and allow only an `UPCOMING` booking to transition to `ACTIVE`. |
| FR-03 | Successful pickup must keep or set the bike to `BOOKED` and expose it as occupied. |
| FR-04 | Return must allow only an `ACTIVE` booking to transition to `COMPLETED`. |
| FR-05 | Successful return must change the bike to `AVAILABLE`. |
| FR-06 | Pickup and return operations must use consistent authorization rules for authenticated users. |
| FR-07 | Invalid, missing, unknown, cancelled, or already-transitioned booking identifiers must be rejected with a clear error. |
| FR-08 | QR confirmation, upcoming rentals, booking history, and live availability must reflect the resulting status. |
| FR-09 | Existing booking cancellation behavior must remain supported and must not allow pickup or return after cancellation. |
| FR-10 | Repeated pickup or return should be rejected or treated as an idempotent success if the booking is already in the requested state. |

## Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Security | Pickup/return operations must validate authentication and authorization before state changes. |
| NFR-02 | Consistency | Booking and bike state transitions must be persisted atomically to prevent partial updates. |
| NFR-03 | Reliability | Concurrent pickup/return requests must not create inconsistent booking and bike states. |
| NFR-04 | Performance | Project default: state-change APIs should respond within 1 second for normal usage. |
| NFR-05 | Testability | Unit and integration tests must cover happy paths and invalid, missing, cancelled, and duplicate states. |
| NFR-06 | Compatibility | Operations must work with existing JWT authentication and TypeORM/SQLite storage. |

## Acceptance Criteria

- [ ] AC-01: A valid upcoming booking can be checked in using its booking ID.
- [ ] AC-02: A valid upcoming booking can be checked in using `{ bookingId }` from the QR payload.
- [ ] AC-03: Successful pickup changes booking status `UPCOMING` -> `ACTIVE`.
- [ ] AC-04: Successful pickup exposes the bike as occupied without changing it to an unsupported status.
- [ ] AC-05: An active booking can be checked out using either accepted identifier format.
- [ ] AC-06: Successful return changes booking status `ACTIVE` -> `COMPLETED`.
- [ ] AC-07: Successful return changes bike status to `AVAILABLE`.
- [ ] AC-08: Unknown, missing, cancelled, or already-used identifiers return clear API errors.
- [ ] AC-09: QR confirmation and booking lists show the updated state.
- [ ] AC-10: Live bike availability reflects pickup and return results.
- [ ] AC-11: Concurrent or repeated operations cannot result in invalid state.

## Out of Scope

- Payments and overdue fees.
- WebSockets.
- Camera-based QR scanning.
- Introducing a separate staff role unless required by authorization rules.
- Audit retention or reporting beyond existing application data.

## Open Questions

- Authorization: Does "all users" include only authenticated users or every role?
- Authorization: May any authenticated user act on someone else's booking?
- Timing: Are pickup before, at, or after `startTime` restrictions required?
- Bike status: Use existing `BOOKED` for occupied bikes or introduce a new `OCCUPIED` status?
- Duplicate requests: Should a repeated pickup/return return an error or an idempotent success?
- Project defaults: Are response-time and test-coverage thresholds final?

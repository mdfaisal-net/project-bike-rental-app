# Implementation Plan - EPMCDMETST-61530 [BKS]

## 1) Title and source stories

Source stories (Jira key and title copied exactly as provided):

- EPMCDMETST-74590 [BKS] Enforce staff/admin authorization for booking pickup and return transitions
- EPMCDMETST-74591 [BKS] Validate booking state transitions and handle invalid/duplicate requests safely
- EPMCDMETST-74592 [BKS] Support booking lookup by bookingId (from QR payload or manual entry) with clear error handling

Epic (from attached file):
- EPMCDMETST-61530

## 2) Summary

Implement a safe, authorized booking transition flow for pickup and return operations in the BKS area, and add a robust booking lookup by bookingId (e.g., from a QR payload or manual entry).

The plan emphasizes:
- Authorization checks for staff/admin-only transitions
- State-machine-like validation of allowed transitions
- Idempotent handling of duplicate requests
- Clear, consistent error responses for not-found, unauthorized, and invalid transitions

Note: None of the story bodies/original acceptance criteria were provided in the attachment. This plan uses explicit assumptions and open questions below and must be validated against the actual Jira stories before implementation.

## 3) Scope (in-scope / out-of-scope)

### In-scope
- Add/enforce authorization guards for booking pickup and return state transitions (staff/admin only).
- Add state-transition validation for pickup/return operations, including invalid and duplicate request behavior.
- Add booking lookup by bookingId for quick access via QR payload or manual entry.
- Add clear error handling and response contract for not found/unauthorized/invalid transitions.
- Tests (unit + integration) for authz, validation, and idempotency.
- Documentation updates for new endpoints/response behavior.

### Out-of-scope
- Redesign of the overall booking domain model beyond what is needed for pickup/return transitions and lookup by id.
- Creating/changing user management, role admin UI, or auth provider integration (except where required to enforce role-based access control).
- QR scanning camera/UI changes (endpoint support only).
- Any data migration unless identified as required.

## 4) Assumptions

Assumptions (must be confirmed against Jira stories and codebase):

1. The app has a backend API (e.g., Node/TypeScript) under `server/` and a client under `client/`.
2. There is already an authentication mechanism (e.g., JWT session or cookie session) decoding user identity and some form of role/claims for authorization.
3. There exists a booking entity with a status/state field, and the state must change through backend operations for pickup and return.
4. On duplicate transition requests (e.g., pickup called twice), the API should respond idempotently with a success response if the booking is already in the target state (rather than 409/398), unless the story says otherwise.
5. "Clear" means consistent HTTP status codes and a structured error response body that client logic can rely on.

## 5) Open Questions

None provided - see below:

- Q1: What are the exact booking states and allowed transitions matrix (e.g., RESERVED, PICKED_UP, RETURNED, CANCELLED, NO_SHOW, etc.)?
- Q2: Which endpoints are in scope (PICKUP, RETURN, GET by bookingId), and what are their existing paths/methods?
- Q3: What exactly defines "staff" vs "admin" in this app (roles, permissions, claims, or groups)?
- Q4: Are these transitions restricted to a specific location/store/station context? i.e., do we need to authorize by "staff at location X" vs general staff?
- Q5: Exact error responses required: status codes, error code enum, error messages, and whether to include current state/allowed actions in the error body.
- Q6: Idempotency contract: should the API be idempotent via current state check only, or also support idempotency keys?
- Q7: Booking lookup by bookingId: what is the desired response payload (full booking, light summary, including customer data)?
- Q8: Should we add audit logging for pickup/return transitions (trace who triggered, when, from what state to what state, and request source)?
- Q9: Are there any performance requirements for lookup by bookingId (e.g., p95)?
- Q10: Any feature flag requirement for this change?

## 6) Milestones (phased delivery)

Phase 1 - Discovery and contract
- Locate existing booking endpoints and state model in code
- Agree on state transition matrix and error contract
- Agree on roles/authorization mechanism

Phase 2 - Backend implementation
- Implement authorization enforcement
- Implement state transition validation and idempotency handling
- Implement booking lookup by bookingId

Phase 3 - Testing and documentation
- Unit/integration tests for authorization, transition validation, idempotency, lookup
- API docs updated (README or OpenAPI)

## 7) Task Breakdown

Task id format: TX-001, TX-002, ...

| ID | Description | Owner/Role | Dependencies | Linked story | Definition of Done |
|---|---|---|---|---|---|
| TX-001 | Repo discovery - identify current booking endpoints, controllers/routes, booking model schema, and auth middleware usage in `server/`. Capture findings into notes inside this plan (update PR) if needed. | Backend Eng (TBD) | Access to repo code | EPMCDMETST-74590, EPMCDMETST-74591, EPMCDMETST-74592 | Locations of code paths identified (files + functions), and recommended integration points documented. |
| TX-002 | Define booking state transition matrix for pickup/return and any other related states (allowed from -> to). Implement as a central module (e.g., `BookingStateMachine` or a constant map) used by transition endpoints. | Backend Eng (TBD) | TX-001, product confirmation (Q1) | EPMCDMETST-74591 | Transition rules represented in code with unit tests for allowed/denied transitions. |
| TX-003 | Implement authorization guard for pickup and return transitions requiring staff/admin role. Integrate with existing auth middleware (or add new middleware). | Backend Eng (TBD) | TX-001, product confirmation (Q3) | EPMCDMETST-74590 | Unauthorized users receive consistent 401/403; authorized roles succeed (subject to state validation). Unit tests cover both. |
| TX-004 | Implement idempotent handling for duplicate pickup/return requests: if booking already in target state, return success with current booking state (or agreed payload). | Backend Eng (TBD) | TX-002, Q6 | EPMCDMETST-74591 | Duplicate requests do not create errors or side effects; tests prove idempotency. |
| TX-005 | Implement invalid transition handling: if current state does not allow requested transition, return deterministic error response (code/message) without side effects. | Backend Eng (TBD) | TX-002, Q5 | EPMCDMETST-74591 | Invalid transition returns expected HTTP code + error body; tests cover negative cases. |
| TX-006 | Add booking lookup endpoint/service by bookingId with clear error handling (not found, invalid format). | Backend Eng (TBD) | TX-001, Q7 | EPMCDMETST-74592 | Endpoint returns booking data for valid id; returns 404 for not found; 400 for invalid id format; tests cover. |
| TX-007 | Ensure DB queries/indexing support bookingId lookup efficiently (add index/migration if required by current schema). | Backend Eng (TBD) / DBA (TBD) | TX-006, Q9 | EPMCDMETST-74592 | Lookup uses indexed field; migration applied and validated; no breaking changes. |
| TX-008 | Add audit logging for pickup/return transitions including actor, timestamp, bookingId, fromState, toState, request source. | Backend Eng (TBD) | TX-003, TX-002, Q8 | EPMCDMETST-74590, EPMCDMETST-74591 | Logs/records written on successful transitions; tested or verified in non-prod. |
| TX-009 | Integration tests for transition endpoints covering authz, allowed/denied transitions, idempotency, not found, and invalid input. | QA/Backend Eng (TBD) | TX-003, TX-004, TX-005 | EPMCDMETST-74590, EPMCDMETST-74591 | Tests run in CI and pass; includes negative cases. |
| TX-010 | Integration tests for booking lookup endpoint covering success, 404, 400 invalid format. | QA/Backend Eng (TBD) | TX-006 | EPMCDMETST-74592 | Tests run in CI and pass. |
| TX-011 | Update API documentation (README or OpenAPI) to describe pickup/return endpoints authorization requirements, state rules (high level), and lookup endpoint response/errors. | Backend Eng (TBD) / Tech Writer (TBD) | TX-003, TX-006, Q5 | All | Documentation updated and reviewed; includes sample requests/responses. |
| TX-012 | Add/update error response schema for consistent client consumption (e.g., `{ code, message, details }`). | Backend Eng (TBD) | TX-001, Q5 | EPMCDMETST-74591, EPMCDMETST-74592 | Error schema used consistently; tests verify. |

## 8) Dependencies (systems, teams, libraries, approvals)

None provided - see Open Questions.

Potential dependencies to validate:
- Authentication/authorization provider and role claim source
- Database schema/migrations tooling
- CI test framework (Jest, Vitest, Supertest, etc.)

## 9) Risks and Mitigations (table)

| Risk | Impact | Likelihood | Mitigation |
|---|---|---:|---|
| Missing Jira story details (descriptions/AC) leads to wrong behavior | High | High | Validate assumptions; request Jira story details; adjust plan/tasks once confirmed. |
| Unclear role model (staff vs admin) | High | Medium | Confirm Q3; implement middleware that can be configured via role list; add tests. |
| State transition rules differ from assumptions | High | Medium | Confirm Q1; implement rules centrally so changes are localized. |
| Duplicate request behavior not agreed | Medium | Medium | Confirm Q6; implement idempotency based on current state; optionally add idempotency key support if required. |
| bookingId not indexed - lookup performance issues | Medium | Low-Med | Add index/migration (TX-007) if needed; measure query plan. |
| Error contract inconsistency breaks client | Medium | Medium | Standardize error schema (TX-012) and document it (TX-011). |

## 10) Acceptance Criteria (testable) + coverage matrix

None provided - see Open Questions.

Derived, testable acceptance criteria (to be validated against Jira):

AC-01 (Authorization - pickup/return)
- Given a user without staff/admin role
- When they call the booking pickup transition endpoint
- Then the API responds with 401 or 403 (as per existing auth patterns) and does not change booking state.

AC-02 (Authorization - return)
- Given a user without staff/admin role
- When they call the booking return transition endpoint
- Then the API responds with 401 or 403 and does not change booking state.

AC-03 (Allowed state transitions)
- Given a booking in a state that allows pickup
- When an authorized staff/admin calls pickup
- Then the booking state transitions to the pickup target state and the response indicates success.

AC-04 (Invalid state transitions)
- Given a booking in a state that does not allow the requested transition
- When an authorized staff/admin calls pickup or return
- Then the API responds with a deterministic error (status + body) and booking state remains unchanged.

AC-05 (Duplicate requests are safe)
- Given a booking already in the target state for pickup or return
- When an authorized staff/admin repeats the same transition request
- Then the API returns success (idempotent) and does not apply additional side effects.

AC-06 (Lookup by bookingId)
- Given a valid bookingId that exists
- When a user calls the lookup endpoint
- Then the API returns the booking record (or agreed projection) with HTTP 200.

AC-07 (Lookup not found)
- Given a bookingId that does not exist
- When a user calls the lookup endpoint
- Then the API returns 404 with a clear error body.

AC-08 (Lookup invalid input)
- Given an invalid bookingId format
- When a user calls the lookup endpoint
- Then the API returns 400 with a clear error body.

Acceptance Criteria -> Task coverage matrix:

| AC | Covered by tasks |
|---|---|
| AC-01 | TX-003, TX-009 |
| AC-02 | TX-003, TX-009 |
| AC-03 | TX-002, TX-003, TX-009 |
| AC-04 | TX-002, TX-005, TX-009, TX-012 |
| AC-05 | TX-004, TX-009 |
| AC-06 | TX-006, TX-010 |
| AC-07 | TX-006, TX-010, TX-012 |
| AC-08 | TX-006, TX-010, TX-012 |

## 11) Testing Strategy

Unit tests:
- State machine/transition matrix tests (allowed vs disallowed) (TX-002)
- Authorization middleware/guard tests (TX-003)
- Error schema tests (TX-012)

Integration tests:
- Pickup/return endpoints for: authorized, unauthorized, invalid transition, duplicate request idempotency, not found bookingId (TX-009)
- Lookup endpoint: 200/404/400 (TX-010)

Negative/error cases:
- Missing bookingId
- Malformed bookingId
- Booking not found
- Unauthorized roles
- Invalid transition from current state

Idempotency:
- Repeat same transition twice -> second call returns success without side effects (TX-004)

Audit:
- Verify audit log emitted on successful transition; no audit log for rejected attempts unless required (TX-008)

## 12) Rollout Plan

None provided - see Open Questions.

Suggested rollout (to confirm with product/ops):
- Phase rollout behind a config flag if the codebase supports it (Q10)
- Deploy to staging, run integration suite
- Enable for limited staff/admin cohort
- Monitor logs and error rates; rollback by disabling flag or reverting deploy

Rollback:
- Revert to previous deployment version, or disable feature flag if present.

## 13) Documentation Plan

- Update API docs (README and/or OpenAPI spec) for:
  - Pickup/return endpoints authorization requirements
  - State transition constraints (high-level matrix)
  - Error response schema
  - Booking lookup endpoint (request/response examples)
- Add a short developer note on where transition rules live in code and how to extend them.

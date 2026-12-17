# Architecture - EPMCDMETST-61530

## Overview

Use Option A: extend the existing `BookingService` and `BookingController` with dedicated pickup and return operations. Use one TypeORM transaction per state-change request so the booking and bike records update together. Keep identifier parsing, transition validation, authorization, and persistence in the existing server stack.

## Component Diagram

```mermaid
flowchart LR
    UI[Authenticated React UI] --> MW[JWT Auth Middleware]
    MW --> C[BookingController]
    C --> BSI[Identifier Normalizer]
    BSI --> BS[BookingService]
    BS --> BT[TypeORM Transaction]
    BT --> BR[Booking Repository]
    BT --> KR[Bike Repository]
    BR --> DB[(SQLite)]
    KR --> DB
```

## Components and Responsibilities

| Component | Responsibility |
|---|---|
| `BookingController` | Accept pickup/return requests and map service outcomes to HTTP responses. |
| Identifier normalizer | Accept a numeric `bookingId` or a QR payload such as `{ "bookingId": 123 }`; reject malformed or missing identifiers. |
| `BookingService` | Validate state transitions, authorization, and bike consistency; coordinate atomic persistence. |
| TypeORM transaction | Update booking and bike rows together with rollback on failure. |
| Booking/bike repositories | Read and persist `Booking` and `Bike` entities. |
| React booking views | Display pickup/return outcomes and refresh confirmation, history, upcoming, and availability views. |

## API Shape

| Method | Endpoint | Request body | Result |
|---|---|---|---|
| `POST` | `/api/bookings/pickup` | `{ "bookingId": 123 }` or `{ "qrPayload": { "bookingId": 123 } }` | Booking `ACTIVE`; bike `BOOKED` |
| `POST` | `/api/bookings/return` | `{ "bookingId": 123 }` or `{ "qrPayload": { "bookingId": 123 } }` | Booking `COMPLETED`; bike `AVAILABLE` |

Both endpoints remain protected by `authMiddleware`. The initial implementation uses the same authenticated-user policy until a separate staff authorization rule is approved. The service checks ownership or role consistently and returns `403` for unauthorized transitions.

## Technology Choices

| Choice | Rationale |
|---|---|
| Extend existing `BookingService` | Matches the repository's existing domain-service pattern. |
| Existing `BookingController` routes | Keeps lifecycle actions with existing booking HTTP handling. |
| TypeORM transaction | Prevents partial booking/bike updates with SQLite. |
| Existing JWT middleware | Reuses authentication without introducing a new identity subsystem. |
| Existing React booking services/pages | Reuses current API and status-view patterns. |

## Data Flow

1. An authenticated request reaches the booking route.
2. The controller normalizes `bookingId` or `qrPayload.bookingId`.
3. `BookingService` loads the booking and bike.
4. The service validates authentication/authorization, identifier, booking status, bike consistency, and allowed transition.
5. It starts a TypeORM transaction and updates both records.
6. On success it returns the updated booking. On failure it rolls back and maps the error to `400`, `403`, `404`, or `409` as appropriate.

## State Rules

| Operation | From booking status | To booking status | Bike result |
|---|---|---|---|
| Pickup | `UPCOMING` | `ACTIVE` | `BOOKED` |
| Return | `ACTIVE` | `COMPLETED` | `AVAILABLE` |
| Cancel | `UPCOMING` or `ACTIVE` | `CANCELLED` | `AVAILABLE` |

Invalid or terminal transitions return `409 Conflict`. Existing values remain: `AVAILABLE`, `BOOKED`, and `MAINTENANCE`. A new `OCCUPIED` bike status is not introduced.

## Key Design Decisions

- No separate staff role or camera-scanning implementation in this architecture.
- Both identifier formats are accepted by the API; browser camera capture can be added later.
- Pickup and return require authenticated callers and enforce one caller policy consistently.
- Pickup timing restrictions, if introduced later, belong in `BookingService`.
- SQLite concurrency is guarded by transaction and transition rules; no queue or WebSocket is introduced.
- UI refreshes existing booking and bike views after successful state changes.

## Rejected Alternatives

| Option | Reason rejected |
|---|---|
| A separate lifecycle microservice | Excessive for this SQLite monorepo. |
| Direct controller-to-repository updates | Would bypass booking-domain validation and duplicate cancellation logic. |
| Separate `OCCUPIED` bike status | The requirements do not require it and it widens the existing bike-status contract. |
| Camera scanning in this epic | Explicitly out of scope; API accepts QR payload structure now. |

# PR: Complete Bike Rental Pickup and Return - EPMCDMETST-61530

## Summary

This PR completes the bike rental lifecycle for pickup and return. Authenticated users can check an upcoming booking in by booking ID or QR payload, and check an active booking out, with booking and bike states updated consistently.

It adds lifecycle API routes and UI, transactional pickup/return/cancellation handling, JWT fail-closed configuration, and focused lifecycle/auth unit coverage.

## Changes Made

| File | Action | Reason |
|---|---|---|
| `server/src/services/BookingService.ts` | Modified | Added transactional pickup/return logic and made cancellation atomic. |
| `server/src/controllers/BookingController.ts` | Modified | Added identifier normalization and pickup/return controller actions. |
| `server/src/routes/booking.routes.ts` | Modified | Added authenticated pickup and return endpoints. |
| `server/src/config/auth.ts` | Added | Requires `JWT_SECRET` instead of a development fallback. |
| `server/src/middleware/auth.middleware.ts` | Modified | Fails closed when JWT configuration is missing. |
| `client/src/services/bookingService.ts` | Modified | Added typed pickup/return requests and lifecycle refresh events. |
| `client/src/pages/BookingLifecyclePage.tsx` | Added | Added booking-ID/QR-payload pickup and return interface. |
| Existing booking pages/navbar/styles | Modified | Added lifecycle navigation and status refresh behavior. |
| `server/src/services/BookingService.test.ts` | Modified | Added lifecycle state, rollback, and concurrency tests. |
| `server/src/middleware/auth.middleware.test.ts` | Modified | Added authentication configuration and token tests. |

## Test Evidence

```text
Server unit tests: 37 passed, 0 failed
- lifecycle identifier tests: 5 passed
- authentication middleware tests: 4 passed
- lifecycle service tests: 28 passed

Server build: PASS
npm run build

Client lint: PASS
npm run lint
- Existing warning: AuthContext fast-refresh only-export-components warning

Client build: FAIL
npm run build
- Baseline TypeScript 6 enum and type-only import errors remain outside the lifecycle implementation.

Whitespace validation: PASS
git diff --check
```

## Known Limitations

- SQLite-backed HTTP integration coverage is not present.
- Client build is blocked by existing enum and type-only-import issues in `AdminBikesPage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, and `types.ts`.
- The UI shows generic Axios error text for some lifecycle failures; server `{ message }` formatting is a remaining SHOULD-FIX finding.
- Camera scanning remains out of scope; the API accepts QR payload JSON now.
- The Epic requirements have unresolved authorization/time-window questions; this implementation follows the approved `any authenticated user` and existing-bike-status decisions.

## Reviewer Checklist

- [ ] Requirements in `requirements.md` are implemented as far as approved decisions allow.
- [ ] No secrets appear in source or generated output.
- [ ] Lifecycle API and UI support numeric booking IDs and QR payload objects.
- [ ] Server unit tests pass.
- [ ] Known build/integration limitations are documented above.
- [ ] No known-vulnerable dependency was introduced intentionally.
- [ ] Pickup/return/cancellation state changes are transactionally scoped.

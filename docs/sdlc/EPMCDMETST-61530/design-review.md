# Design review

- **Jira:** EPMCDMETST-61530
- **Architecture:** docs/sdlc/EPMCDMETST-61530/architecture.md
- **Date:** 2026-08-23

## Findings

| ID | Severity | Finding | Must fix? |
| --- | --- | --- | --- |
| DR1 | High | Cancel/getById today are owner-only; admin station cancel is undefined | Yes — admin may cancel any booking via same `assertCanAccess` |
| DR2 | High | Non-numeric/empty booking id can 500 | Yes — **400** before DB; station UI requires integer > 0 |
| DR3 | Medium | Missing bike row on check-out/cancel | Accepted — complete booking transition; skip bike update |
| DR4 | Medium | Check-in vs bike `MAINTENANCE` | Accepted — allow check-in; do not change bike unless it is `BOOKED` (leave as-is) |
| DR5 | Medium | No extra locking for concurrent check-out | Accepted — SQLite last-write, same as cancel |
| DR6 | Low | Confirmation page always says “Booking Confirmed” | Yes — title and actions follow status |
| DR7 | Low | No audit of who checked in | Deferred |
| DR8 | Low | No test strategy in architecture | Deferred to SDLC tests phase |

## Decisions from review

- Must fix: DR1, DR2, DR6
- Accepted as-is: DR3, DR4, DR5
- Deferred: DR7, DR8

## Architecture updates made

- `assertCanAccess` applies to get, cancel, check-in, check-out (admin or owner).
- Invalid `:id` → 400.
- Missing bike: booking status still updates.
- Check-in does not overwrite a non-`BOOKED` bike status.
- Confirmation UI is status-aware.

## Final design approval

- Status: approved (user 2026-08-23)
- Date: 2026-08-23

# Design Review

- **Jira:** EPMCDMETST-61530
- **Date:** 2026-12-24
- **Reviewed artifact:** `docs/sdlc/EPMCDMETST-61530/architecture.md`

## Findings

| ID | Severity | Finding | Suggested Action | Decision |
| --- | --- | --- | --- | --- |
| DR-1 | High | Unconditionally setting `bike.status = AVAILABLE` on return could overwrite `MAINTENANCE`. | Only set `bike.status = AVAILABLE` if `bike.status === BOOKED` (preserve `MAINTENANCE`). | **Must-fix** |
| DR-2 | Medium | Non-numeric `:id` becomes `NaN` via `Number(req.params.id)`. | Validate `Number.isInteger(id) && id > 0` in `BookingService` and return `400`. | **Must-fix** |
| DR-3 | Medium | Returned `booking` entity may serialize stale `booking.bike.status = BOOKED` after return. | Sync `booking.bike.status` (or reload booking) before returning `200`. | **Must-fix** |
| DR-4 | Low | `AdminBikesPage` bikes table may not reflect `AVAILABLE` immediately after Return. | Trigger the existing bikes list reload after a successful Return. | **Must-fix** |

## Summary of Architecture Revisions

- Updated `docs/sdlc/EPMCDMETST-61530/architecture.md` to incorporate DR-1, DR-2, DR-3, and DR-4.

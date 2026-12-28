# Mediateka — Product Requirements

## Product

REST API for a personal media tracker. One person registers, logs in, and
maintains their own list of books, movies, series, and games. No frontend;
consumed via HTTP client. Users never see each other's records.

## Features

- **Auth** — register, login, logout, session check (`GET /auth/me`).
  Cookie sessions, 7-day TTL, bcrypt passwords.
- **Media CRUD** — create, read, update, delete at `/media`.
- **Filtered list** — `GET /media` with optional `status` filter, pagination
  (`page`, `perPage` max 100), newest-first.

## Media item

| Field         | Type                                    | On create         |
| ------------- | --------------------------------------- | ----------------- |
| `title`       | string, 1-100 chars, trimmed            | required          |
| `type`        | `book` · `movie` · `series` · `game`    | required          |
| `status`      | `planned` · `in_progress` · `completed` | default `planned` |
| `rating`      | integer 1-5                             | optional          |
| `completedAt` | datetime                                | server-managed    |

## Business rules

1. **Rating requires completed.** Rating only on items with status `completed`;
   otherwise → 400.
2. **`completedAt` is automatic.** Transition to completed sets it; transition
   away clears both rating and completedAt.
3. **User isolation.** Every query filters by userId. Wrong user → 404.
4. **Update needs ≥ 1 field.** Empty PATCH → 400.
5. **Duplicate email → 409.**
6. **Timing-safe login.** Dummy bcrypt compare when email is unknown.

## Confirmed constraints

- No maximum items per user.
- No rate limiting.
- No date restrictions beyond the completion rule.
- Media types and statuses are fixed.
- Local-only; no production deployment.

## Open questions

None.

## Rules traced to code

| #   | Rule                      | Source                         | Lines                        |
| --- | ------------------------- | ------------------------------ | ---------------------------- |
| 1   | Rating requires completed | `src/media/completion-rule.ts` | 22-31                        |
| 2   | completedAt automatic     | `src/media/completion-rule.ts` | 32, 43                       |
| 3   | User isolation            | `src/media/media.service.ts`   | 46, 67-68, 100, 103, 120-121 |
| 4   | Update ≥ 1 field          | `src/media/media.schema.ts`    | 25-29                        |
| 5   | Duplicate email → 409     | `src/auth/auth.service.ts`     | 48-53                        |
| 6   | Timing-safe login         | `src/auth/auth.service.ts`     | 13-14, 62-64                 |

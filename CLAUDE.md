# CLAUDE.md

## Checks

Run all four after every change:

```sh
npm test              # Vitest — integration + unit tests
npm run typecheck     # tsc
npm run lint          # ESLint
npm run format:check  # Prettier (fix: npm run format)
```

Tests run sequentially against one shared SQLite file.

## Reuse

Check `src/auth/auth.schema.ts` and `src/media/media.schema.ts` before writing
a new Zod schema — compose from existing exports (`ratingSchema`,
`mediaTypeSchema`, `mediaStatusSchema`). Use `z.strictObject` for request
bodies.

Check `src/helpers/` and `src/middleware/` before writing a new utility.

## Traps

- **`res.locals` holds parsed query and params.** The `validate` middleware
  writes `res.locals["query"]` and `res.locals["params"]`; only `req.body` is
  replaced in place.
- **`applyCompletionRule` owns `completedAt` and the rating invariant.** Route
  every write that touches status or rating through it. It throws `ZodError`
  directly — throw `ZodError` for all validation failures so the error handler
  catches them uniformly.
- **Express 5** propagates async errors automatically. Write bare
  `async (req, res)` handlers.
- **Node 24 runs `.ts` natively.** The project has no build step.
- **`POST /auth/logout` skips `authenticate` intentionally** — it reads the
  cookie directly.
- **Prisma enums** import from `generated/prisma/enums.ts`. Run
  `prisma generate` after schema changes.

## Docs

- `PRD.md` — business rules, product scope, confirmed constraints. Read before
  adding a feature or changing a business rule.
- `ROADMAP.md` — prioritised task list. Read before picking up new work.
- `docs/openapi.yaml` — OpenAPI 3.1.0 spec served at `GET /docs` via Swagger UI.
- `specs/` — feature specs. Read the relevant spec before implementing a
  feature from ROADMAP.md.

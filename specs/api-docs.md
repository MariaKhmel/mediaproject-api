# API Documentation

## Goal

Provide a browsable, accurate API reference so that any HTTP client consumer
can discover every endpoint, its inputs, outputs, errors, and authentication
requirements without reading the source code.

## Done when

1. A single OpenAPI 3.1.0 file at `docs/openapi.yaml` describes every endpoint
   the server exposes: `POST /auth/register`, `POST /auth/login`,
   `POST /auth/logout`, `GET /auth/me`, `GET /media`, `POST /media`,
   `GET /media/:id`, `PATCH /media/:id`, `DELETE /media/:id`.

2. `GET /docs` serves a Swagger UI page accessible without authentication.

3. Each endpoint documents:
   - Request body schema (where applicable) with field constraints
     (types, min/max, required/optional, defaults).
   - Successful response schema and status code.
   - Every error status code the endpoint can return (400, 401, 404, 409, 500)
     with an example response body matching the application's error shapes.

4. Three error body shapes are documented:
   - Validation error: `{ "message": "...", "errors": { "<field>": ["..."] } }`.
   - Non-400 HTTP error: `{ "message": "..." }`.
   - JSON parse failure: `{ "message": "...", "errors": { "body": ["..."] } }`.

5. The `GET /media` response schema includes the full pagination envelope:
   `items`, `page`, `perPage`, `totalItems`, `totalPages`.

6. `completedAt` is described as nullable. Set automatically on transition to
   `completed`; cleared on transition away from `completed`.

7. `rating` is described as nullable. Allowed only when status is `completed`;
   cleared automatically when status changes away from `completed`.

8. A `cookieAuth` security scheme (type `apiKey`, in cookie, name `session`)
   is defined. All endpoints that require authentication reference it.
   `POST /auth/logout` does not require a valid session.

9. `CLAUDE.md` Docs section references `docs/openapi.yaml`.

## Edge cases

- **`POST /auth/logout` without a cookie or with an invalid cookie** returns
  204 silently, not an error. Document as success.

- **`PATCH /media/:id` with `rating` but status is not `completed`** returns
  400 with a rating-specific validation message, even when `status` is not in
  the request body (the current status is checked, not just the input).

- **`PATCH /media/:id` with an empty body** returns 400. The "at least one
  field" rule applies after schema validation, so the error shape matches a
  validation error.

- **`POST /auth/register` with a duplicate email** returns 409, not 400.
  Different error shape from validation: `{ "message": "Email is already taken" }`
  without the `errors` object.

- **`POST /auth/login` with wrong credentials** returns 401 with
  `{ "message": "Invalid email or password" }` whether the email exists or not.

## Out of scope

- Hosting or deployment of the documentation outside `GET /docs`.
- Automated sync validation between `openapi.yaml` and the running server.
- Authentication flow in Swagger UI's "Authorize" dialog (cookie is set by
  `POST /auth/login`, not entered manually).
- Versioning or changelog of the OpenAPI spec itself.
- Generating code or client SDKs from the spec.

## Open questions

None. All behavioral decisions resolved.

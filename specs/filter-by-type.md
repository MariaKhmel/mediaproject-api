# Filter media list by type

## Goal

Let the user filter their media list by type so they can view only
books, movies, series, or games at a time.

## Done when

- `GET /media` accepts an optional `type` query parameter with values
  `book`, `movie`, `series`, or `game`.
- When `type` is provided, only items matching that type are returned.
- `totalItems` and `totalPages` in the response count only the filtered
  items.
- When `type` is not provided the list includes all types (current
  behaviour).
- The `type` filter combines with the existing `status` filter using AND
  logic (`?type=book&status=completed` returns only completed books).
- The `type` filter works together with sorting (`sortBy`, `order`) and
  pagination (`page`, `perPage`).

## Edge cases

- No items match the filter — response has an empty `items` array,
  `totalItems` 0, `totalPages` 0.
- `type` combined with `status` where the intersection is empty — same
  empty response, not an error.
- Invalid `type` value (e.g. `?type=podcast`) — 400 validation error.

## Out of scope

- Filtering by multiple types in a single request.
- New endpoints or aggregations (e.g. counts per type).
- Changes to sorting behaviour.

## Open questions

None.

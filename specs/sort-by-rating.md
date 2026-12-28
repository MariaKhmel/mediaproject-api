# Sort media list by rating

## Goal

Let the user sort their media list by rating so they can find their
highest- or lowest-rated items quickly.

## Done when

- `GET /media` accepts an optional `sortBy` query parameter.
  `sortBy=rating` sorts the list by the item's rating.
- `GET /media` accepts an optional `order` query parameter with values
  `asc` or `desc`. Default is `desc` (highest rating first).
- Items with no rating (`null`) appear after all rated items, regardless
  of the `order` direction.
- Items that share the same rating (including multiple `null`s) are
  sorted by `createdAt` descending (newest first).
- When `sortBy` is not provided the list order stays unchanged:
  `createdAt` descending.
- When `order` is provided without `sortBy` it is ignored — the
  response uses the default sort and does not return an error.
- Sorting works together with the existing `status` filter and
  pagination (`page`, `perPage`). `totalItems` and `totalPages` are
  unaffected by sort order.

## Edge cases

- All items have the same rating — order falls back to `createdAt desc`.
- No items have a rating (e.g. none are completed) — the entire list is
  `null`-rated and ordered by `createdAt desc`.
- `status=completed` combined with `sortBy=rating` — every returned
  item may have a rating; nulls (completed without a rating) still sort
  last.

## Out of scope

- Sorting by fields other than `rating` (e.g. `title`, `type`).
- Changing the default sort order when no `sortBy` is given.
- Making `order` affect the default `createdAt` sort.

## Open questions

None.

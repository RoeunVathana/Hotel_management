# API Design — Phase 1

## Compatibility

Existing `/api/...` routes remain unchanged for the current frontend. New foundation routes use `/api/v1/...` so the API can evolve without breaking existing callers.

## Response shape

Successful responses:

```json
{ "success": true, "message": "...", "data": {} }
```

Errors use the same fields with an appropriate HTTP status. Sensitive values, password hashes, tokens, and raw database errors are never returned.

## Authentication

- Existing access-token contract: `Authorization: Bearer <token>`.
- Phase 1 foundation endpoints require the access token middleware.
- Refresh-token rotation and persistent revocation require a dedicated refresh-token table; until that migration is applied, the legacy login flow remains available and this limitation is documented rather than hidden.

## Foundation endpoints

### Hotels and branches

- `GET /api/v1/hotels`
- `POST /api/v1/hotels`
- `GET /api/v1/branches`
- `POST /api/v1/branches`
- `GET /api/v1/branches/:id`
- `PATCH /api/v1/branches/:id`

### Floors

- `GET /api/v1/floors?branch_id=:branchId`
- `POST /api/v1/floors`
- `PATCH /api/v1/floors/:id`

### Rooms

- `GET /api/v1/rooms?branch_id=:branchId&floor_id=:floorId`
- `POST /api/v1/rooms`
- `GET /api/v1/rooms/:id`
- `PATCH /api/v1/rooms/:id`
- `GET /api/v1/rooms/availability`

Room creation accepts the legacy display `status` plus the independent `operational_status` and `housekeeping_status` fields. A floor must belong to the selected branch; assigning a floor also derives its branch when the branch is omitted.

Static `/availability` is registered before dynamic `/:id` routes.

## Existing compatibility endpoints

Room, room type, reservation, check-in/check-out, payment, service, service order, staff, employee, role, permission, and dashboard endpoints continue under their existing `/api/...` paths until their v1 adapters are implemented.

# Database Design — Phase 1

## Existing source of truth

The current database is PostgreSQL accessed through Sequelize migrations and models in `project_nodejs/`. Existing tables such as `Users`, `Roles`, `Rooms`, `RoomTypes`, `Reservations`, and `ReservationDetails` remain the source of truth during this phase.

## Phase 1 additions

### Hotels

Stores the top-level property identity, default currency, timezone, tax, service charge, and standard check-in/check-out settings.

### Branches

Belongs to a hotel and stores branch name, code, contact information, address, and active state. `code` is unique within a hotel.

### Floors

Belongs to a branch and stores display name, floor number, and active state. The `(branch_id, floor_number)` pair is unique.

### Rooms

Existing room records gain nullable `branch_id` and `floor_id` foreign keys for backward compatibility. Existing `floor` remains during migration and can be backfilled into `Floors`. Room availability is computed from reservation details and stays; `status` is retained as an operational compatibility field.

## Integrity rules

- Foreign keys use restrictive behavior for active operational data where possible.
- Demo seed records use `DEMO`/`QA` labels and are safe to identify and remove later.
- Money remains decimal in PostgreSQL/Sequelize; do not use JavaScript floating-point totals for financial persistence.
- Reservation intervals are inclusive arrival and exclusive departure.
- Room overlap checks run inside a transaction before reservation detail creation.
- Branch scoping is enforced at the API boundary once branch context is present; frontend visibility is not a security boundary.

## Future normalized entities

The broader target model is captured in the specification and will be added in slices: guest documents, folios, invoices, payment allocations, housekeeping tasks, maintenance blocks, restaurant orders, inventory movements, employees, cashier shifts, accounting journals, notifications, and audit logs.

## ER diagram

```mermaid
erDiagram
  HOTELS ||--o{ BRANCHES : contains
  BRANCHES ||--o{ FLOORS : contains
  BRANCHES ||--o{ ROOMS : contains
  FLOORS ||--o{ ROOMS : groups
  ROOM_TYPES ||--o{ ROOMS : classifies
  CUSTOMERS ||--o{ RESERVATIONS : books
  RESERVATIONS ||--o{ RESERVATION_DETAILS : assigns
  ROOMS ||--o{ RESERVATION_DETAILS : assigned_to
  RESERVATIONS ||--o{ SERVICE_ORDERS : includes
  SERVICES ||--o{ SERVICE_ORDERS : fulfills
  RESERVATIONS ||--o{ PAYMENTS : receives
```

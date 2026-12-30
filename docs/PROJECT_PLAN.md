# Phase 1 Project Plan

## Goal

Deliver a verified operational foundation for the existing hotel management system: authentication, protected dashboard access, role/permission management, branch and floor boundaries, room type and room management, room status visibility, API documentation, and development seed data.

## Compatibility decision

The workspace is already implemented with React/Vite, Express, Sequelize, and PostgreSQL. Replacing it immediately with Next.js, TypeScript, and Prisma would discard working hotel/POS behavior and create a parallel application. Phase 1 therefore follows the existing architecture while introducing clear module boundaries and documenting a future migration path.

## Work sequence

1. Document acceptance criteria, data boundaries, API conventions, and current blockers.
2. Harden the Express entrypoint without changing existing endpoint contracts.
3. Add branch and floor persistence with migrations, models, controllers, routes, and protected UI.
4. Extend room data with branch/floor and separate operational and housekeeping state where safe.
5. Improve dashboard metrics using actual room/reservation records.
6. Add development seed data and Swagger/OpenAPI documentation.
7. Add focused backend checks and manually verify login, CRUD, availability, and protected navigation.

## Phase 1 acceptance criteria

- Existing dashboard, reservations, housekeeping, service, POS, and payment routes remain available.
- Unauthenticated users are redirected away from protected routes.
- Authenticated users can manage hotels/branches/floors/room types/rooms through protected API endpoints and dashboard pages.
- Room availability is derived from reservations and active stays rather than a single overloaded status field.
- Reservation creation rejects overlapping room assignments transactionally.
- API responses retain `{ success, message, data }` compatibility.
- Development seed data is clearly labeled and does not contain real guest/payment data.
- API documentation lists implemented Phase 1 endpoints and authentication behavior.
- Frontend lint/build pass; changed backend files pass syntax checks and affected flows are manually exercised.

## Deferred until after Phase 1

Accounting double-entry, full folio/invoice history, production Bakong integration, Socket.IO authorization, Redis/BullMQ jobs, full report exports, and a Next.js/Prisma replatform are intentionally not claimed complete by this slice.

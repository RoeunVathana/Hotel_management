# Implementation Status

Updated: 2026-11-29

## Phase 1

| Module | Status | Evidence / next action |
| --- | --- | --- |
| Existing React/Vite dashboard | Existing and verified | Keep current routes and UI conventions. |
| Existing Express/Sequelize API | Existing and verified | Add modular v1 foundation incrementally. |
| Protected access-token login | Existing | Refresh-token persistence and rotation remain to be hardened. |
| Roles and permissions | Existing plus foundation role guard | New v1 writes require Super Admin, Admin, Hotel Admin, or Hotel Manager through `requireRole`. Fine-grained permission mapping remains follow-up work. |
| Hotel/branch persistence | Implemented | `20261129120000-create-hotel-foundation.js`, models, v1 controller/router, and Branches & Floors screen. |
| Floor persistence | Implemented | Floor migration/model/controller/router with branch-scoped uniqueness. |
| Room type CRUD | Existing | Verify and connect branch/floor context. |
| Room CRUD and status board | Implemented incrementally | Room branch/floor links and operational/housekeeping status fields are migrated; legacy status updates remain compatible. |
| Dashboard metrics | Existing and verified | Current dashboard reads existing operational data; branch-aware metric expansion remains follow-up work. |
| Swagger documentation | Implemented | Swagger UI is available at `/api/docs` for health and v1 foundation routes. |
| Development seed data | Implemented | Idempotent, clearly labeled DEMO hotel, branch, floors, and room assignments. |
| Automated backend integration tests | Blocked by current placeholder script | Add focused Node test harness without deleting existing workflows. |

## Current known limitations

- The project does not yet contain a Next.js/TypeScript/Prisma application; a replatform is a separate migration and is not silently mixed into the working app.
- Existing database credentials are in `project_nodejs/config/config.json`; new code must prefer environment variables and must not expose them.
- Existing reservation data contains historical rows with missing guest/room associations; reports should distinguish incomplete legacy data from new records.
- Real payment confirmation is intentionally never simulated during QA.

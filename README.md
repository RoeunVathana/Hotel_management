# Project Hotel

Hotel management and POS workspace with a React/Vite dashboard and an Express/PostgreSQL API.

## Current architecture

- `project_reactJs/` — React 19 + Vite dashboard and public booking pages.
- `project_nodejs/` — CommonJS Express 5 API, Sequelize 6, PostgreSQL migrations, and feature routes.
- `docs/` — Phase 1 plan, database design, API design, and implementation status.

The repository already contains working hotel operations and POS functionality. Phase 1 is being delivered incrementally on top of that system so existing routes and data are preserved. A future TypeScript/Next.js/Prisma migration can be performed as a separate, explicitly approved project once the current workflows are stable.

## Run locally

```text
cd project_nodejs
npm start

cd ../project_reactJs
npm run dev
```

The frontend uses `http://localhost:3000` for the API. Apply Sequelize migrations only after confirming the configured PostgreSQL database:

```text
cd project_nodejs
npx sequelize-cli db:migrate
```

## Verification

```text
cd project_reactJs
npm run lint
npm run build
```

The backend currently has no meaningful automated test script; use `node --check` for changed CommonJS files and manually exercise authentication, room, reservation, and payment flows against the configured development database.

# Sprint 2 Week 3

Day 13: Drizzle Queries, Repositories, and Seeds

## Set up

1. Install dependencies by running "npm install" in a local terminal.

2. Create a PostgreSQL database, then copy `.env.example` to `.env` and set
   `DATABASE_URL` to that database. Make sure to include your password as well.

3. Apply the migrations by running "npm run db:migrate" in a local terminal.

4. To load the sample data into a fresh database, run `sql/seed.sql` using a
   PostgreSQL client connected to the same database. 

## Run the API

Start the development server by running "npm run dev" in a local terminal.

Access Swagger UI with this URL: `http://localhost:3000/api-docs`

To build and run the compiled application, run "npm run build" and "npm start" in a local terminal.

## Useful commands

- `npm run typecheck` — check TypeScript types
- `npm run test:integration` — run the checkout rollback integration test against a migrated, non-production PostgreSQL database; the test creates and removes fixture records
- `npm run db:test` — test the PostgreSQL connection
- `npm run db:studio` — open Drizzle Studio
- `npm run db:generate` — generate a migration after changing the Drizzle schema
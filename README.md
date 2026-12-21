# Sprint 2 Week 3 (THIS BRANCH IS INCORRECT)

Day 13: Drizzle Queries, Repositories, and Seeds

## Set up

1. Install dependencies by running "npm install" in a local terminal.

2. Create a PostgreSQL database, then copy `.env.example` to `.env` and set
   `DATABASE_URL` to that database. Make sure to include your password as well.

3. Apply the migrations by running "npm run db:migrate" in a local terminal.

4. Set `SEED_ADMIN_PASSWORD` and `SEED_CASHIER_PASSWORD` in `.env`, then create
   the default staff accounts with `npm run db:seed:staff`. The admin account
   `admin01` uses the admin password; `cashier01` and `cashier02` use the
   cashier password. Seeding only creates missing accounts and does not replace
   passwords on existing accounts.

5. To load sample customer, category, product, and sale data, run `sql/seed.sql`
   using a PostgreSQL client connected to the same database. You can run it
   again to add two more sales; existing sample customers, categories, and
   products are reused. Sample sales are assigned to the active `cashier01` and
   `cashier02` accounts created in the previous step.

## Run the API

Start the development server by running "npm run dev" in a local terminal.

Open the Store Console at `http://localhost:3000`. Sign in with an active
staff account to manage products, check out a sale, and browse sales. Admin
accounts can also create, edit, or delete products and view the sales summary.
They can list staff and reset staff passwords from the Staff accounts tab; new
passwords are stored as bcrypt hashes and are independent of seed environment
variables.

Open Swagger UI at `http://localhost:3000/api-docs` to inspect and call the API
directly.

To build and run the compiled application, run "npm run build" and "npm start" in a local terminal.

## Test checkout rollback with Swagger

Use a migrated, non-production database. Start the server and open
`http://localhost:3000/api-docs`. Find a product with stock and note its current
price and stock, then temporarily set its price above the `sale_items.unit_price`
limit (`numeric(10, 2)`):

```sql
UPDATE products SET price = 100000000 WHERE id = <product_id>;
```

In the `POST /api/checkout` operation, submit JSON using an existing user ID and
that product ID. For one unit, set `cashReceived` to `100000000`. The sale item
insert should fail and Swagger should show a `500` response. Check that the
product stock and the number of sales and sale items have not changed. Restore
the product's original price afterward. Do not perform this test in production.

## Useful commands

- `npm run typecheck` — check TypeScript types
- `npm run test:integration` — run the checkout rollback integration test against a migrated, non-production PostgreSQL database; the test creates and removes fixture records and needs `JWT_SECRET`
- `npm run db:test` — test the PostgreSQL connection
- `npm run db:studio` — open Drizzle Studio
- `npm run db:generate` — generate a migration after changing the Drizzle schema
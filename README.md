# Sprint 2 Week 3 (THIS BRANCH IS INCORRECT)

Day 13: Drizzle Queries, Repositories, and Seeds

## Set up

1. Install dependencies by running "npm install" in a local terminal.

2. Create a PostgreSQL database, then copy `.env.example` to `.env` and set
   `DATABASE_URL` to that database. Make sure to include your password as well.

3. Apply the migrations by running "npm run db:migrate" in a local terminal.

4. Set `SEED_STAFF_PASSWORD` in `.env`, then create the default admin/cashier
   login accounts by running `npm run db:seed:staff`. The accounts are
   `admin01`, `cashier01`, and `cashier02`, all using that password.

5. To load the sample customer, category, product, and sale data into a fresh
   database, run `sql/seed.sql` using a
   PostgreSQL client connected to the same database. 

## Run the API

Start the development server by running "npm run dev" in a local terminal.

Access Swagger UI with this URL: `http://localhost:3000/api-docs`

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
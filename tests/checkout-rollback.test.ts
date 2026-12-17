import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import { count, eq, inArray } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { db, pool } from '../src/db/index.js';
import {
    categories,
    products,
    saleItems,
    sales,
    staff,
    users,
} from '../src/db/schema.js';

after(async () => {
    await pool.end();
});

test('checkout rolls back stock and sale changes when saving a sale item fails', async () => {
    const suffix = randomUUID();
    let userId: number | undefined;
    let cashierId: number | undefined;
    let categoryId: number | undefined;
    let saleId: number | undefined;
    const productIds: number[] = [];
    let server: ReturnType<typeof app.listen> | undefined;

    try {
        const { rows: salesColumns } = await pool.query(
            `SELECT column_name
             FROM information_schema.columns
             WHERE table_schema = 'public'
               AND table_name = 'sales'
               AND column_name = ANY($1::text[])`,
            [['cash_received', 'change_given', 'created_at']]
        );
        assert.deepEqual(
            salesColumns.map((column) => column.column_name).sort(),
            ['cash_received', 'change_given', 'created_at'],
            'Apply the checkout schema migrations before running this test'
        );
        const { rows: saleItemPriceColumns } = await pool.query(
            `SELECT numeric_precision, numeric_scale
             FROM information_schema.columns
             WHERE table_schema = 'public'
               AND table_name = 'sale_items'
               AND column_name = 'unit_price'`
        );
        assert.equal(
            saleItemPriceColumns[0]?.numeric_precision,
            10,
            'Apply migrations so sale_items.unit_price is numeric(10, 2)'
        );
        assert.equal(saleItemPriceColumns[0]?.numeric_scale, 2);

        const secret = process.env.JWT_SECRET;
        assert.ok(secret, 'Set JWT_SECRET before running the integration test');

        const [cashier] = await db
            .insert(staff)
            .values({
                username: `rollback-${suffix}`,
                passwordHash: 'integration-test',
                role: 'cashier',
            })
            .returning({ id: staff.id });
        assert.ok(cashier);
        cashierId = cashier.id;

        const [user] = await db
            .insert(users)
            .values({
                username: `rollback-${suffix}`,
                password: 'integration-test',
                email: `rollback-${suffix}@example.test`,
            })
            .returning({ id: users.id });
        assert.ok(user);
        userId = user.id;

        const [category] = await db
            .insert(categories)
            .values({ name: `rollback-${suffix}` })
            .returning({ id: categories.id });
        assert.ok(category);
        categoryId = category.id;

        const [sale] = await db
            .insert(sales)
            .values({
                userId,
                cashierId,
                total: 0,
                cashReceived: 0,
                changeGiven: 0,
            })
            .returning({ id: sales.id });
        assert.ok(sale);
        saleId = sale.id;

        const [product] = await db
            .insert(products)
            .values({
                categoryId,
                name: `Rollback ${suffix}`,
                // This exceeds sale_items.unit_price numeric(10, 2), forcing an insert
                // failure after the sale and stock update have occurred.
                price: 100_000_000,
                stock: 5,
                isForSale: true,
                code: `rollback-${suffix}`,
            })
            .returning({ id: products.id });
        assert.ok(product);
        productIds.push(product.id);

        const salesBefore = await countSalesForUser(userId);
        const saleItemsBefore = await countSaleItemsForProducts(productIds);
        const token = jwt.sign(
            {},
            secret,
            {
                subject: String(cashierId),
                expiresIn: '1h',
                algorithm: 'HS256',
            }
        );

        server = app.listen(0, '127.0.0.1');
        await new Promise<void>((resolve, reject) => {
            server?.once('listening', resolve);
            server?.once('error', reject);
        });

        const address = server.address();
        assert.ok(address && typeof address !== 'string');

        const response = await fetch(
            `http://127.0.0.1:${address.port}/api/checkout`,
            {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    userId,
                    items: [{ productId: product.id, quantity: 2 }],
                    cashReceived: 200_000_000,
                }),
            }
        );

        const responseBody = await response.json() as { message?: string };
        assert.equal(response.status, 500);
        assert.equal(responseBody.message, 'Checkout failed');

        const [firstProduct] = await db
            .select({ stock: products.stock })
            .from(products)
            .where(eq(products.id, product.id));

        assert.equal(firstProduct?.stock, 5);
        assert.equal(await countSalesForUser(userId), salesBefore);
        assert.equal(
            await countSaleItemsForProducts(productIds),
            saleItemsBefore
        );
    } finally {
        if (server?.listening) {
            await new Promise<void>((resolve, reject) => {
                server?.close((error) => error ? reject(error) : resolve());
            });
        }

        if (productIds.length > 0) {
            await db
                .delete(saleItems)
                .where(inArray(saleItems.productId, productIds));
            await db
                .delete(products)
                .where(inArray(products.id, productIds));
        }

        if (saleId !== undefined) {
            await db.delete(sales).where(eq(sales.id, saleId));
        }

        if (categoryId !== undefined) {
            await db.delete(categories).where(eq(categories.id, categoryId));
        }

        if (userId !== undefined) {
            await db.delete(users).where(eq(users.id, userId));
        }

        if (cashierId !== undefined) {
            await db.delete(staff).where(eq(staff.id, cashierId));
        }
    }
});

async function countSalesForUser(userId: number): Promise<number> {
    const [result] = await db
        .select({ count: count() })
        .from(sales)
        .where(eq(sales.userId, userId));

    return result?.count ?? 0;
}

async function countSaleItemsForProducts(
    productIds: number[]
): Promise<number> {
    const [result] = await db
        .select({ count: count() })
        .from(saleItems)
        .where(inArray(saleItems.productId, productIds));

    return result?.count ?? 0;
}

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { eq, inArray } from 'drizzle-orm';
import app from '../src/app.js';
import { authConfig } from '../src/config/auth.js';
import { db, pool } from '../src/db/index.js';
import { sales, staff, users } from '../src/db/schema.js';

after(async () => {
    await pool.end();
});

test('admins see all sales while cashiers see only their own', async () => {
    const suffix = randomUUID();
    const staffIds: number[] = [];
    const saleIds: number[] = [];
    let userId: number | undefined;
    let server: ReturnType<typeof app.listen> | undefined;

    try {
        const [customer] = await db
            .insert(users)
            .values({
                username: `sales-access-${suffix}`,
                password: 'integration-test',
                email: `sales-access-${suffix}@example.test`,
            })
            .returning({ id: users.id });
        assert.ok(customer);
        userId = customer.id;

        const createdStaff = await db
            .insert(staff)
            .values([
                {
                    username: `sales-admin-${suffix}`,
                    passwordHash: 'integration-test',
                    role: 'admin',
                },
                {
                    username: `sales-cashier-one-${suffix}`,
                    passwordHash: 'integration-test',
                    role: 'cashier',
                },
                {
                    username: `sales-cashier-two-${suffix}`,
                    passwordHash: 'integration-test',
                    role: 'cashier',
                },
            ])
            .returning({
                id: staff.id,
                role: staff.role,
            });
        assert.equal(createdStaff.length, 3);
        staffIds.push(...createdStaff.map(({ id }) => id));

        const admin = createdStaff.find(({ role }) => role === 'admin');
        const cashiers = createdStaff.filter(({ role }) => role === 'cashier');
        assert.ok(admin);
        assert.equal(cashiers.length, 2);

        const createdSales = await db
            .insert(sales)
            .values([
                {
                    userId,
                    cashierId: cashiers[0].id,
                    total: 10,
                    cashReceived: 10,
                    changeGiven: 0,
                },
                {
                    userId,
                    cashierId: cashiers[1].id,
                    total: 20,
                    cashReceived: 20,
                    changeGiven: 0,
                },
                {
                    userId,
                    cashierId: null,
                    total: 30,
                    cashReceived: 30,
                    changeGiven: 0,
                },
            ])
            .returning({
                id: sales.id,
                cashierId: sales.cashierId,
            });
        saleIds.push(...createdSales.map(({ id }) => id));
        assert.equal(createdSales.length, 3);

        server = app.listen(0, '127.0.0.1');
        await new Promise<void>((resolve, reject) => {
            server?.once('listening', resolve);
            server?.once('error', reject);
        });

        const address = server.address();
        assert.ok(address && typeof address !== 'string');
        const baseUrl = `http://127.0.0.1:${address.port}/api/sales`;

        const unauthenticatedResponse = await fetch(baseUrl);
        assert.equal(unauthenticatedResponse.status, 401);

        const adminResponse = await fetch(baseUrl, {
            headers: {
                authorization: `Bearer ${createAccessToken(admin.id)}`,
            },
        });
        assert.equal(adminResponse.status, 200);
        const adminSales = await adminResponse.json() as { id: number }[];
        for (const id of saleIds) {
            assert.ok(adminSales.some((sale) => sale.id === id));
        }

        const cashierResponse = await fetch(
            `${baseUrl}?cashierId=${cashiers[1].id}`,
            {
                headers: {
                    authorization: `Bearer ${createAccessToken(cashiers[0].id)}`,
                },
            }
        );
        assert.equal(cashierResponse.status, 200);
        const cashierSales = await cashierResponse.json() as {
            id: number;
            cashierId: number | null;
        }[];
        assert.deepEqual(
            cashierSales.map(({ id, cashierId }) => ({ id, cashierId })),
            [{
                id: createdSales[0].id,
                cashierId: cashiers[0].id,
            }]
        );
    } finally {
        if (server?.listening) {
            await new Promise<void>((resolve, reject) => {
                server?.close((error) => error ? reject(error) : resolve());
            });
        }

        if (saleIds.length > 0) {
            await db.delete(sales).where(inArray(sales.id, saleIds));
        }

        if (staffIds.length > 0) {
            await db.delete(staff).where(inArray(staff.id, staffIds));
        }

        if (userId !== undefined) {
            await db.delete(users).where(eq(users.id, userId));
        }
    }
});

function createAccessToken(staffId: number): string {
    return jwt.sign(
        {},
        authConfig.secret,
        {
            subject: String(staffId),
            algorithm: authConfig.algorithm,
            expiresIn: authConfig.expiresIn,
        }
    );
}

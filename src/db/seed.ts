import bcrypt from 'bcrypt';
import { db, pool } from './index.js';
import { staff } from './schema.js';

async function seedStaff() {
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    const cashierPassword = process.env.SEED_CASHIER_PASSWORD;

    if (!adminPassword || !cashierPassword) {
        throw new Error('Seed passwords are missing');
    }

    const accounts = [
        {
            username: 'admin01',
            password: adminPassword,
            role: 'admin',
        },
        {
            username: 'cashier01',
            password: cashierPassword,
            role: 'cashier',
        },
        {
            username: 'cashier02',
            password: cashierPassword,
            role: 'cashier',
        },
    ] as const;

    for (const account of accounts) {
        if (
            Buffer.byteLength(account.password, 'utf8') > 72
        ) {
            throw new Error('Password exceeds bcrypt limit');
        }

        const passwordHash = await bcrypt.hash(
            account.password,
            12
        );

        await db.insert(staff)
            .values({
                username: account.username,
                passwordHash,
                role: account.role,
            })
            .onConflictDoNothing({
                target: staff.username,
            });
    }

    console.log('Staff accounts seeded');
}

async function main() {
    try {
        await seedStaff();
    } finally {
        await pool.end();
    }
}

main().catch((error: unknown) => {
    console.error('Failed to seed staff accounts:', error);
    process.exitCode = 1;
});
import bcrypt from 'bcrypt';
import { db, pool } from './index.js';
import { staff } from './schema.js';

async function seedStaff() {
    const password = process.env.SEED_STAFF_PASSWORD;

    if (!password) {
        throw new Error(
            'SEED_STAFF_PASSWORD is required'
        );
    }

    const accounts = [
        {
            username: 'admin01',
            role: 'admin',
        },
        {
            username: 'cashier01',
            role: 'cashier',
        },
        {
            username: 'cashier02',
            role: 'cashier',
        },
    ] as const;

    for (const account of accounts) {
        const passwordHash = await bcrypt.hash(
            password,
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

seedStaff()
    .catch((error: unknown) => {
        console.error('Failed to seed staff accounts:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await pool.end();
    });
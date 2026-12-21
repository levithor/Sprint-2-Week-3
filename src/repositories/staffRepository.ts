import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { staff } from '../db/schema.js';

export async function findAll() {
    return db
        .select({
            id: staff.id,
            username: staff.username,
            role: staff.role,
            isActive: staff.isActive,
        })
        .from(staff)
        .orderBy(asc(staff.id));
}

export async function findByUsername(
    username: string
) {
    const [account] = await db
        .select()
        .from(staff)
        .where(eq(staff.username, username))
        .limit(1);
    
    return account ?? null;
}

export async function updatePasswordHash(
    id: number,
    passwordHash: string
) {
    const [account] = await db
        .update(staff)
        .set({ passwordHash })
        .where(eq(staff.id, id))
        .returning({
            id: staff.id,
            username: staff.username,
            role: staff.role,
            isActive: staff.isActive,
        });

    return account ?? null;
}

export async function findById(id: number) {
    const [account] = await db
        .select({
            id: staff.id,
            username: staff.username,
            role: staff.role,
            isActive: staff.isActive,
        })
        .from(staff)
        .where(eq(staff.id, id))
        .limit(1);

    return account ?? null;
}
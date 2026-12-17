import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { staff } from '../db/schema.js';

export async function findByUsername(
    username: string
) {
    const [result] = await db
        .select()
        .from(staff)
        .where(eq(staff.username, username))
        .limit(1);

    return result ?? null;
}

export async function findById(id: number) {
    const [result] = await db
        .select({
            id: staff.id,
            username: staff.username,
            role: staff.role,
            isActive: staff.isActive,
        })
        .from(staff)
        .where(eq(staff.id, id))
        .limit(1);

    return result ?? null;
}
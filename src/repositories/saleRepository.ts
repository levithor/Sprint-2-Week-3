import { desc, eq } from 'drizzle-orm';
import type { Transaction } from '../db/index.js';
import { db } from '../db/index.js';
import { sales } from '../db/schema.js';

type NewSale = Omit<typeof sales.$inferInsert, 'cashierId'> & {
    cashierId: number;
};

export async function create(
    data: NewSale,
    tx: Transaction
) {
    const result = await tx
        .insert(sales)
        .values(data)
        .returning();
    
    return result[0];
}

export async function findAll() {
    return db
        .select()
        .from(sales)
        .orderBy(desc(sales.createdAt), desc(sales.id));
}

export async function findByCashierId(cashierId: number) {
    return db
        .select()
        .from(sales)
        .where(eq(sales.cashierId, cashierId))
        .orderBy(desc(sales.createdAt), desc(sales.id));
}
import type { Transaction } from '../db/index.js';
import { sales } from '../db/schema.js';

type NewSale = typeof sales.$inferInsert;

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
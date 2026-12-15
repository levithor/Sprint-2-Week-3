import type { Transaction } from '../db/index.js';
import { saleItems } from '../db/schema.js';

type NewSaleItem = typeof saleItems.$inferInsert;

export async function createMany(
    items: NewSaleItem[],
    tx: Transaction
) {
    return await tx
        .insert(saleItems)
        .values(items) // Accepts an array of items allowing multiple records to be inserted in a single operation
        .returning();
}
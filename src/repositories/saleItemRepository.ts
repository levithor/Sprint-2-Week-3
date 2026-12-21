import type { Transaction } from '../db/index.js';
import { saleItems, products, } from '../db/schema.js';
import { eq, asc, sql } from 'drizzle-orm';
import {db } from '../db/index.js';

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

export async function findBySaleId(
    saleId: number
) {
    return db
        .select({
            productId: saleItems.productId,
            productName: products.name,
            code: products.code,
            quantity: saleItems.quantity,
            unitPrice: saleItems.unitPrice,

            lineTotal: sql<number>`
                ${saleItems.quantity}
                * ${saleItems.unitPrice}
            `.mapWith(Number),
        })
        .from(saleItems)
        .innerJoin(
            products,
            eq(saleItems.productId, products.id)
        )
        .where(eq(saleItems.saleId, saleId))
        .orderBy(asc(saleItems.id));
}
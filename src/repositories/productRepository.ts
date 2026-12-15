import {
    eq,
    gte,
    or,
    and,
    ilike,
    asc,
    desc,
    type SQL,
    sql
} from 'drizzle-orm';
import { 
    db,
    type DatabaseExecutor,
    type Transaction,
} from '../db/index.js';
import { products } from '../db/schema.js';
import type {
    NewProduct,
    UpdateProduct,
    ProductListQuery,
} from '../types/product.types.js';

// Applies filters, sorting, and pagination to the Drizzle query. Sort order uses the selected column as the primary sort
// and falls back to sorting by ID in ascending order for consistent results when the primary sort column has duplicate values.
export async function findAll(query: ProductListQuery) {
    const sortColumn = sortableColumns[query.sortBy];
    const primaryOrder = query.sortOrder === 'desc'
        ? desc(sortColumn)
        : asc(sortColumn);
    const orderBy = query.sortBy === 'id'
        ? [primaryOrder]
        : [primaryOrder, asc(products.id)];

    return await db
        .select()
        .from(products)
        .where(buildProductConditions(query)) // Searches the schema's name and description columns for the search term.
        .orderBy(...orderBy)
        .limit(query.limit)
        .offset((query.page - 1) * query.limit);
}

export async function findById(id: number, executor: DatabaseExecutor = db) {
    const result = await executor
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

    return result[0] ?? null;
}

export async function create(data: NewProduct) {
    const result = await db
        .insert(products)
        .values(data)
        .returning();

    return result[0];
}

export async function updateById(
    id: number,
    data: UpdateProduct
) {
    const result = await db
        .update(products)
        .set(data)
        .where(eq(products.id, id))
        .returning();

    return result[0] ?? null;
}

export async function deleteById(id: number) {
    const result = await db
        .delete(products)
        .where(eq(products.id, id))
        .returning();
    
    return result[0] ?? null;
}

export async function deductStock(
    productId: number,
    quantity: number,
    tx: Transaction
) {
    const result = await tx
        .update(products)
        .set({
            stock: sql`${products.stock} - ${quantity}`,
        })
        .where(
            and(
                eq(products.id, productId),
                gte(products.stock, quantity),
                eq(products.isForSale, true)
            )
        )
        .returning();

    return result[0] ?? null;
}

function buildProductConditions(query: ProductListQuery) {
    const conditions: SQL[] = [];

    if (query.search) {
        const pattern = `%${query.search}%`;

        conditions.push(
            or(
                ilike(products.name, pattern),
                ilike(products.description, pattern)
            )!
        );
    }

    if (query.categoryId !== undefined) {
        conditions.push(
            eq(products.categoryId, query.categoryId)
        );
    }

    if (query.isForSale !== undefined) {
        conditions.push(
            eq(products.isForSale, query.isForSale)
        );
    }

    return and(...conditions);
}

const sortableColumns = {
    id: products.id,
    name: products.name,
    price: products.price,
    stock: products.stock,
};
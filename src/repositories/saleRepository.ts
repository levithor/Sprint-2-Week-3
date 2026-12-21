import { 
    and,
    or,
    eq,
    gte,
    lt,
    ilike,
    asc,
    desc,
    count,
    sql,
 } from 'drizzle-orm';
import type { Transaction } from '../db/index.js';
import { db } from '../db/index.js';
import { 
    sales,
    staff,
    users,
    saleItems,
    products,
 } from '../db/schema.js';
import type { SQL } from 'drizzle-orm';
import type {
    SaleFilters,
    SaleListQuery,
} from '../types/sale.types.js';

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

function buildSaleConditions(
    filters: SaleFilters
) {
    const conditions: SQL[] = [];

    if (filters.cashierId !== undefined) {
        conditions.push(
            eq(sales.cashierId, filters.cashierId)
        );
    }

    if (filters.dateFrom) {
        conditions.push(
            gte(sales.createdAt, filters.dateFrom)
        );
    }

    if (filters.dateToExclusive) {
        conditions.push(
            lt(
                sales.createdAt,
                filters.dateToExclusive
            )
        );
    }

    if (filters.q) {
        const searchPattern = `%${filters.q}%`;

        const searchCondition = or(
            ilike(
                sql`${sales.id}::text`,
                searchPattern
            ),
            ilike(
                staff.username,
                searchPattern
            )
        );

        if (searchCondition) {
            conditions.push(searchCondition);
        }
    }

    return and(...conditions);
}

const saleSortColumns = {
    id: sales.id,
    total: sales.total,
    createdAt: sales.createdAt,
} as const;

export async function findSalePage(
    query: SaleListQuery
) {
    const conditions = buildSaleConditions(query);

    const offset = (query.page - 1) * query.limit;

    const sortColumn = saleSortColumns[query.sortBy];

    const direction =
        query.sortOrder === 'asc' ? asc : desc;

    const ordering =
        query.sortBy === 'id'
            ? [direction(sales.id)]
            : [
                direction(sortColumn),
                direction(sales.id),
            ];

    const data = await db
        .select({
            id: sales.id,
            userId: sales.userId,
            customerName: users.username,
            cashierId: sales.cashierId,
            cashierName: staff.username,
            total: sales.total,
            cashReceived: sales.cashReceived,
            changeGiven: sales.changeGiven,
            createdAt: sales.createdAt,
        })
        .from(sales)
        .innerJoin(
            users,
            eq(sales.userId, users.id)
        )
        .leftJoin(
            staff,
            eq(sales.cashierId, staff.id)
        )
        .where(conditions)
        .orderBy(...ordering)
        .limit(query.limit)
        .offset(offset);

    const [countResult] = await db
        .select({
            totalRecords: count(),
        })
        .from(sales)
        .innerJoin(
            users,
            eq(sales.userId, users.id)
        )
        .leftJoin(
            staff,
            eq(sales.cashierId, staff.id)
        )
        .where(conditions);

    const totalRecords = countResult?.totalRecords ?? 0;

    return {
        data,
        pagination: {
            page: query.page,
            limit: query.limit,
            totalRecords,
            totalPages: Math.ceil(
                totalRecords / query.limit
            ),
        },
    };
}

export async function findSaleHeader(
    id: number,
    cashierId?: number
) {
    const [sale] = await db
        .select({
            id: sales.id,
            userId: sales.userId,
            customerName: users.username,
            cashierId: sales.cashierId,
            cashierName: staff.username,
            total: sales.total,
            cashReceived: sales.cashReceived,
            changeGiven: sales.changeGiven,
            createdAt: sales.createdAt,
        })
        .from(sales)
        .innerJoin(
            users,
            eq(sales.userId, users.id)
        )
        .leftJoin(
            staff,
            eq(sales.cashierId, staff.id)
        )
        .where(
            and(
                eq(sales.id, id),
                cashierId === undefined
                    ? undefined
                    : eq(sales.cashierId, cashierId)
            )
        )
        .limit(1);

    return sale ?? null;
}

function buildQuantitySubquery() {
    return db
        .select({
            saleId: saleItems.saleId,

            quantitySold: sql<number>`
                SUM(${saleItems.quantity})
            `
                .mapWith(Number)
                .as('quantity_sold'),
        })
        .from(saleItems)
        .groupBy(saleItems.saleId)
        .as('sale_quantities');
}

export async function getSummary(
    filters: SaleFilters
) {
    const conditions = buildSaleConditions(filters);

    const quantities = buildQuantitySubquery();

    const [summary] = await db
        .select({
            revenue: sql<number>`
                COALESCE(SUM(${sales.total}), 0)
            `.mapWith(Number),

            saleCount: count(sales.id),

            averageSale: sql<number>`
                COALESCE(
                    ROUND(AVG(${sales.total}), 2),
                    0
                )
            `.mapWith(Number),

            quantitySold: sql<number>`
                COALESCE(
                    SUM(${quantities.quantitySold}),
                    0
                )
            `.mapWith(Number),
        })
        .from(sales)
        .leftJoin(
            staff,
            eq(sales.cashierId, staff.id)
        )
        .leftJoin(
            quantities,
            eq(sales.id, quantities.saleId)
        )
        .where(conditions);

    return summary;
}

export async function getSummaryByCashier(
    filters: SaleFilters
) {
    const conditions = buildSaleConditions(filters);

    const quantities = buildQuantitySubquery();

    const revenue = sql<number>`
        COALESCE(SUM(${sales.total}), 0)
    `.mapWith(Number);

    return db
        .select({
            cashierId: sales.cashierId,
            cashierName: staff.username,

            revenue,

            saleCount: count(sales.id),

            averageSale: sql<number>`
                COALESCE(
                    ROUND(AVG(${sales.total}), 2),
                    0
                )
            `.mapWith(Number),

            quantitySold: sql<number>`
                COALESCE(
                    SUM(${quantities.quantitySold}),
                    0
                )
            `.mapWith(Number),
        })
        .from(sales)
        .leftJoin(
            staff,
            eq(sales.cashierId, staff.id)
        )
        .leftJoin(
            quantities,
            eq(sales.id, quantities.saleId)
        )
        .where(conditions)
        .groupBy(
            sales.cashierId,
            staff.username
        )
        .orderBy(
            desc(revenue),
            asc(sales.cashierId)
        );
}
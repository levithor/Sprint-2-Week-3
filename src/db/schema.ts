import {
    boolean,
    integer,
    numeric,
    pgTable,
    text,
    check,
    index,
    timestamp,
    unique,
    pgEnum,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const users = pgTable('users', {
    id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
    username: text('username').notNull(),
    password: text('password').notNull(),
    email: text('email').notNull().unique(),
});

export const categories = pgTable('categories', {
    id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
    name: text('name').notNull().unique(),
    description: text('description'),
});

export const sales = pgTable('sales', {
    id: integer('id')
        .primaryKey()
        .generatedAlwaysAsIdentity(),

    userId: integer('user_id')
        .notNull()
        .references(() => users.id, {
            onDelete: 'restrict',
        }),

    total: numeric('total', {
        precision: 12,
        scale: 2,
        mode: 'number',
    }).notNull(),

    cashReceived: numeric('cash_received', {
        precision: 12,
        scale: 2,
        mode: 'number',
    }).notNull(),

    changeGiven: numeric('change_given', {
        precision: 12,
        scale: 2,
        mode: 'number',
    }).notNull(),

    createdAt: timestamp('created_at', {
        withTimezone: true,
    }).defaultNow().notNull(),

    cashierId: integer('cashier_id')
        .references(() => staff.id, {
            onDelete: 'restrict',
        }),

}, (table) => [
    check(
        'sales_total_check',
        sql`${table.total} >= 0`
    ),

    check(
        'sales_cash_received_check',
        sql`${table.cashReceived} >= ${table.total}`
    ),

    check(
        'sales_change_check',
        sql`${table.changeGiven} =
            ${table.cashReceived} - ${table.total}`
    ),

    index('sales_user_idx').on(table.userId),
    index('sales_cashier_idx').on(table.cashierId),
    index('sales_created_at_idx')
    .on(table.createdAt),

    index('sales_cashier_created_at_idx')
        .on(
            table.cashierId,
            table.createdAt
        ),
]);

export const products = pgTable('products', {
    id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
    categoryId: integer('category_id').notNull().references(() => categories.id),
    saleId: integer('sale_id').notNull().references(() => sales.id),
    name: text('name').notNull(),
    description: text('description'),
    price: numeric('price', { mode: 'number' }).notNull(),
    stock: integer('stock').notNull(),
    isForSale: boolean('is_for_sale').notNull(),
    code: text('code').notNull().unique(),
});

export const saleItems = pgTable('sale_items', {
    id: integer('id')
        .primaryKey()
        .generatedAlwaysAsIdentity(),

    saleId: integer('sale_id')
        .notNull()
        .references(() => sales.id, {
            onDelete: 'cascade',
        }),

    productId: integer('product_id')
        .notNull()
        .references(() => products.id, {
            onDelete: 'restrict',
        }),

    quantity: integer('quantity')
        .notNull(),

    unitPrice: numeric('unit_price', {
        precision: 10,
        scale: 2,
        mode: 'number',
    }).notNull(),

}, (table) => [
    check(
        'sale_items_quantity_check',
        sql`${table.quantity} > 0`
    ),

    check(
        'sale_items_price_check',
        sql`${table.unitPrice} >= 0`
    ),

    unique('sale_items_sale_product_unique')
        .on(table.saleId, table.productId),

    index('sale_items_product_idx')
        .on(table.productId),
]);

export const staffRole = pgEnum('staff_role', [
    'admin',
    'cashier',
]);

export const staff = pgTable('staff', {
    id: integer('id')
        .generatedAlwaysAsIdentity()
        .primaryKey(),

    username: text('username')
        .notNull()
        .unique(),

    passwordHash: text('password_hash')
        .notNull(),

    role: staffRole('role')
        .notNull()
        .default('cashier'),

    isActive: boolean('is_active')
        .notNull()
        .default(true),
});
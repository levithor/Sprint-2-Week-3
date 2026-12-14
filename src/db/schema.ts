import {
    boolean,
    integer,
    numeric,
    pgTable,
    text,
} from 'drizzle-orm/pg-core';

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
    id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
    userId: integer('user_id').notNull().references(() => users.id),
    total: numeric('total').notNull(),
});

export const products = pgTable('products', {
    id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
    categoryId: integer('category_id').notNull().references(() => categories.id),
    saleId: integer('sale_id').notNull().references(() => sales.id),
    name: text('name').notNull(),
    description: text('description'),
    price: numeric('price').notNull(),
    stock: integer('stock').notNull(),
    isForSale: boolean('is_for_sale').notNull(),
    code: text('code').notNull().unique(),
});

export const saleItems = pgTable('sale_items', {
    id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
    saleId: integer('sale_id').notNull().references(() => sales.id),
    productId: integer('product_id').notNull().references(() => products.id),
    quantity: integer('quantity').notNull(),
    unitPrice: numeric('unit_price').notNull(),
});
import { products } from '../db/schema.js';

export type Product = typeof products.$inferSelect;

export type NewProduct = typeof products.$inferInsert;

export type UpdateProduct = Partial<
    Omit<NewProduct, 'id'>
>;

export interface ProductListQuery {
    search?: string;
    categoryId?: number;
    isForSale?: boolean;

    sortBy: 'id' | 'name' | 'price' | 'stock';
    sortOrder: 'asc' | 'desc';

    page: number;
    limit: number;
}
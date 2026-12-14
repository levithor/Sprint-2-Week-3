import type { Request, Response } from 'express';
import * as productService
    from '../services/productService.js';
import type { ProductListQuery } from '../types/product.types.js';

function isSortField(value: string): value is ProductListQuery['sortBy'] {
    return value === 'id'
        || value === 'name'
        || value === 'price'
        || value === 'stock';
}

// Checks if the provided value is a valid sort order ('asc' or 'desc').
function isSortOrder(value: string): value is ProductListQuery['sortOrder'] {
    return value === 'asc' || value === 'desc';
}

function parsePositiveInteger(
    value: string | undefined
): number | undefined | null {
    if (value === undefined) {
        return undefined;
    }

    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseBoolean(
    value: string | undefined
): boolean | undefined | null {
    if (value === undefined) {
        return undefined;
    }

    if (value === 'true') {
        return true;
    }

    if (value === 'false') {
        return false;
    }

    return null;
}

// Parses and validates query parameters, applies defaults, and calls the productService to retrieve products.
export async function getAllProducts(
    req: Request,
    res: Response
) {
    const rawParams = [
        req.query.search,
        req.query.categoryId,
        req.query.isForSale,
        req.query.sortBy,
        req.query.sortOrder,
        req.query.page,
        req.query.limit,
    ];

    if (rawParams.some(
        (value) => value !== undefined && typeof value !== 'string'
    )) {
        res.status(400).json({
            message: 'Query parameters must each be supplied once as strings',
        });
        return;
    }

    // Parse and validate query parameters, applying defaults where necessary.
    const search = typeof req.query.search === 'string'
        ? req.query.search.trim()
        : undefined;
    const categoryIdParam = typeof req.query.categoryId === 'string'
        ? req.query.categoryId
        : undefined;
    const isForSaleParam = typeof req.query.isForSale === 'string'
        ? req.query.isForSale
        : undefined;
    const sortByParam = typeof req.query.sortBy === 'string'
        ? req.query.sortBy
        : undefined;
    const sortOrderParam = typeof req.query.sortOrder === 'string'
        ? req.query.sortOrder
        : undefined;
    const pageParam = typeof req.query.page === 'string'
        ? req.query.page
        : undefined;
    const limitParam = typeof req.query.limit === 'string'
        ? req.query.limit
        : undefined;

    const categoryId = parsePositiveInteger(categoryIdParam);
    const isForSale = parseBoolean(isForSaleParam);
    const page = parsePositiveInteger(pageParam);
    const limit = parsePositiveInteger(limitParam);

    if (
        categoryId === null
        || isForSale === null
        || page === null
        || limit === null
        || (sortByParam !== undefined && !isSortField(sortByParam))
        || (sortOrderParam !== undefined && !isSortOrder(sortOrderParam))
    ) {
        res.status(400).json({
            message: 'Invalid product list query parameters',
        });
        return;
    }

    const query: ProductListQuery = {
        sortBy: sortByParam ?? 'id',
        sortOrder: sortOrderParam ?? 'asc',
        page: page ?? 1,
        limit: limit ?? 20,
        ...(search ? { search } : {}),
        ...(categoryId !== undefined ? { categoryId } : {}),
        ...(isForSale !== undefined ? { isForSale } : {}),
    };

    try {
        const products = await productService.getAllProducts(query);

        res.json(products);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Failed to retrieve products',
        });
    }
}

export async function getProductById(
    req: Request,
    res: Response
) {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({
            message: 'Invalid product ID',
        });
        return;
    }

    try {
        const product = await productService.getProductById(id);

        if (!product) {
            res.status(404).json({
                message: 'Product not found',
            });
            return;
        }

        res.json(product);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Failed to retrieve product',
        });
    }
}
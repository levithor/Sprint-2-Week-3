import type { Request, Response } from 'express';
import * as productService
    from '../services/productService.js';
import type {
    NewProduct,
    ProductListQuery,
    UpdateProduct,
} from '../types/product.types.js';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
    return Number.isSafeInteger(value)
        && typeof value === 'number'
        && value > 0
        && value <= 2147483647;
}

function parseNewProduct(value: unknown): NewProduct | null {
    if (!isRecord(value)) {
        return null;
    }

    const {
        categoryId,
        saleId,
        name,
        description,
        price,
        stock,
        isForSale,
        code,
    } = value;

    if (
        !isPositiveInteger(categoryId)
        || !isPositiveInteger(saleId)
        || typeof name !== 'string'
        || !name.trim()
        || (description !== undefined
            && description !== null
            && typeof description !== 'string')
        || typeof price !== 'number'
        || !Number.isFinite(price)
        || price < 0
        || typeof stock !== 'number'
        || !Number.isSafeInteger(stock)
        || stock < 0
        || typeof isForSale !== 'boolean'
        || typeof code !== 'string'
        || !code.trim()
    ) {
        return null;
    }

    const product: NewProduct = {
        categoryId,
        saleId,
        name: name.trim(),
        price,
        stock,
        isForSale,
        code: code.trim(),
    };

    if (description !== undefined) {
        product.description = description;
    }

    return product;
}

function parseProductUpdate(value: unknown): UpdateProduct | null {
    if (!isRecord(value)) {
        return null;
    }

    const update: UpdateProduct = {};

    if ('categoryId' in value) {
        if (!isPositiveInteger(value.categoryId)) {
            return null;
        }
        update.categoryId = value.categoryId;
    }

    if ('saleId' in value) {
        if (!isPositiveInteger(value.saleId)) {
            return null;
        }
        update.saleId = value.saleId;
    }

    if ('name' in value) {
        if (typeof value.name !== 'string' || !value.name.trim()) {
            return null;
        }
        update.name = value.name.trim();
    }

    if ('description' in value) {
        if (
            value.description !== null
            && typeof value.description !== 'string'
        ) {
            return null;
        }
        update.description = value.description;
    }

    if ('price' in value) {
        if (
            typeof value.price !== 'number'
            || !Number.isFinite(value.price)
            || value.price < 0
        ) {
            return null;
        }
        update.price = value.price;
    }

    if ('stock' in value) {
        if (
            typeof value.stock !== 'number'
            || !Number.isSafeInteger(value.stock)
            || value.stock < 0
        ) {
            return null;
        }
        update.stock = value.stock;
    }

    if ('isForSale' in value) {
        if (typeof value.isForSale !== 'boolean') {
            return null;
        }
        update.isForSale = value.isForSale;
    }

    if ('code' in value) {
        if (typeof value.code !== 'string' || !value.code.trim()) {
            return null;
        }
        update.code = value.code.trim();
    }

    return Object.keys(update).length > 0 ? update : null;
}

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

export async function createProduct(
    req: Request,
    res: Response
) {
    const product = parseNewProduct(req.body);

    if (!product) {
        res.status(400).json({
            message: 'Invalid product data',
        });
        return;
    }

    try {
        const created = await productService.createProduct(product);
        res.status(201).json(created);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to create product',
        });
    }
}

export async function updateProduct(
    req: Request,
    res: Response
) {
    const id = Number(req.params.id);
    const product = parseNewProduct(req.body);

    if (!isPositiveInteger(id) || !product) {
        res.status(400).json({
            message: 'Invalid product ID or data',
        });
        return;
    }

    await saveProductUpdate(id, product, res);
}

export async function patchProduct(
    req: Request,
    res: Response
) {
    const id = Number(req.params.id);
    const product = parseProductUpdate(req.body);

    if (!isPositiveInteger(id) || !product) {
        res.status(400).json({
            message: 'Invalid product ID or data',
        });
        return;
    }

    await saveProductUpdate(id, product, res);
}

async function saveProductUpdate(
    id: number,
    data: UpdateProduct,
    res: Response
) {
    try {
        const updated = await productService.updateProduct(id, data);

        if (!updated) {
            res.status(404).json({
                message: 'Product not found',
            });
            return;
        }

        res.json(updated);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to update product',
        });
    }
}

export async function deleteProduct(
    req: Request,
    res: Response
) {
    const id = Number(req.params.id);

    if (!isPositiveInteger(id)) {
        res.status(400).json({
            message: 'Invalid product ID',
        });
        return;
    }

    try {
        const deleted = await productService.deleteProduct(id);

        if (!deleted) {
            res.status(404).json({
                message: 'Product not found',
            });
            return;
        }

        res.json(deleted);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to delete product',
        });
    }
}

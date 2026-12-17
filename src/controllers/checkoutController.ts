import type { Request, Response } from 'express';

import * as checkoutService
    from '../services/checkoutService.js';

import { AppError } from '../errors/AppError.js';

import type {
    CheckoutRequest,
} from '../types/checkout.types.js';

function isPositiveInteger(value: unknown): value is number {
    return (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value > 0 &&
        value <= 2147483647
    );
}

function isCashReceived(value: unknown): value is number {
    return (
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0 &&
        value <= 9_999_999_999.99
    );
}

export async function checkout(
    req: Request, 
    res: Response
) {
    const body = req.body;

    if (!body || typeof body !== 'object') {
        res.status(400).json({
            message: 'Invalid request body',
        });
        return;
    }

    const { userId, items, cashReceived } = body;

    if (!isPositiveInteger(userId)) {
        res.status(400).json({
            message: 'Invalid user ID',
        });
        return;
    }

    const cashierId = req.user?.id;

    if (!isPositiveInteger(cashierId)) {
        res.status(401).json({
            message: 'Authenticated cashier is unavailable',
        });
        return;
    }

    if (
        !Array.isArray(items) ||
        items.length === 0 ||
        items.length > 100
    ) {
        res.status(400).json({
            message: 'Checkout requires 1 to 100 items',
        });
        return;
    }

    for (const item of items) {
        if (
            !item ||
            !isPositiveInteger(item.productId) ||
            !isPositiveInteger(item.quantity)
        ) {
            res.status(400).json({
                message: 'Invalid product ID or quantity',
            });
            return;
        }
    }

    if (!isCashReceived(cashReceived)) {
        res.status(400).json({
            message: 'Invalid cash received',
        });
        return;
    }

    const request: CheckoutRequest = {
        userId,
        cashierId,
        items: items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
        })),
        cashReceived,
    };

    try {
        const result = await checkoutService.checkout(request);

        res.status(201).json(result);

    } catch (error) {

        if (error instanceof AppError) {
            res.status(error.statusCode).json({
                message: error.message,
            });
            return;
        }

        console.error(error);

        res.status(500).json({
            message: 'Checkout failed',
        });
    }
}
import { db } from '../db/index.js';
import * as productRepository from '../repositories/productRepository.js';
import * as saleRepository from '../repositories/saleRepository.js';
import * as saleItemRepository from '../repositories/saleItemRepository.js';
import * as userRepository from '../repositories/userRepository.js';
import { AppError } from '../errors/AppError.js';
import type {
    CheckoutRequest,
    CheckoutResponse,
    CheckoutItem,
    CheckoutLine,
} from '../types/checkout.types.js';

const maxAmount = 9_999_999_999.99;

export async function checkout(
    request: CheckoutRequest,
    cashierId: number
): Promise<CheckoutResponse> {
    const items = combineItems(request.items);

    if (
        !Number.isFinite(request.cashReceived)
        || request.cashReceived < 0
    ) {
        throw new AppError(400, 'Cash received must be a non-negative number');
    }

    const cashReceived = roundMoney(request.cashReceived);

    if (cashReceived > maxAmount) {
        throw new AppError(
            400,
            'Cash received exceeds supported amount'
        );
    }

    return await db.transaction(async (tx) => {
        const user = await userRepository.findById(
            request.userId,
            tx
        );

        if (!user) {
            throw new AppError(404, 'Customer not found');
        }

        const lines: CheckoutLine[] = [];
        let total = 0;

        for (const item of items) {
            const product = await productRepository.findById(
                item.productId,
                tx
            );

            if (!product) {
                throw new AppError(
                    404,
                    `Product ${item.productId} not found`
                );
            }

            if (!product.isForSale) {
                throw new AppError(
                    409,
                    `${product.name} is not for sale`
                );
            }

            if (product.stock < item.quantity) {
                throw new AppError(
                    409,
                    `Insufficient stock for ${product.name}`
                );
            }

            const updatedProduct = await productRepository.deductStock(
                item.productId,
                item.quantity,
                tx
            );

            if (!updatedProduct) {
                throw new AppError(
                    409,
                    `Product ${item.productId} is no longer available in the requested quantity`
                );
            }

            const unitPrice = roundMoney(updatedProduct.price);
            const lineTotal = roundMoney(unitPrice * item.quantity);
            total = roundMoney(total + lineTotal);

            lines.push({
                productId: updatedProduct.id,
                name: updatedProduct.name,
                quantity: item.quantity,
                unitPrice,
                lineTotal,
            });
        }

        if (total > maxAmount) {
            throw new AppError(
                400,
                'Sale total exceeds supported amount'
            );
        }

        if (cashReceived < total) {
            throw new AppError(400, 'Insufficient cash received');
        }

        const changeGiven = roundMoney(cashReceived - total);

        const sale = await saleRepository.create({
            userId: request.userId,
            cashierId,
            total,
            cashReceived,
            changeGiven,
        }, tx);

        if (!sale) {
            throw new AppError(500, 'Failed to create sale');
        }

        await saleItemRepository.createMany(
            lines.map((line) => ({
                saleId: sale.id,
                productId: line.productId,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
            })),
            tx
        );

        return {
            saleId: sale.id,
            userId: request.userId,
            items: lines,
            total,
            cashReceived,
            changeGiven,
        };
    });
}

function combineItems(items: CheckoutItem[]): CheckoutItem[] {
    if (items.length === 0) {
        throw new AppError(400, 'At least one item is required');
    }

    const combined = new Map<number, number>();

    for (const item of items) {
        if (!Number.isSafeInteger(item.productId) || item.productId <= 0) {
            throw new AppError(400, 'Product IDs must be positive integers');
        }

        if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
            throw new AppError(400, 'Item quantities must be positive integers');
        }

        const quantity = (combined.get(item.productId) ?? 0) + item.quantity;

        if (!Number.isSafeInteger(quantity)) {
            throw new AppError(400, 'Combined item quantity is too large');
        }

        combined.set(item.productId, quantity);
    }

    return Array.from(
        combined,
        ([productId, quantity]) => ({ productId, quantity })
    );
}

function roundMoney(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
}

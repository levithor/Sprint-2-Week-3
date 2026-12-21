import * as saleRepository from '../repositories/saleRepository.js';
import * as saleItemRepository from '../repositories/saleItemRepository.js';
import type { AuthenticatedUser } from '../types/auth.types.js';
import { AppError } from '../errors/AppError.js';
import type { SaleFilters, SaleListQuery } from '../types/sale.types.js';

export async function getVisibleSales(user: AuthenticatedUser) {
    if (user.role === 'admin') {
        return saleRepository.findAll();
    }

    return saleRepository.findByCashierId(user.id);
}

export async function getSales(
    query: SaleListQuery,
    currentUser: AuthenticatedUser
) {
    if (currentUser.role === 'admin') {
        return saleRepository.findSalePage(query);
    }

    if (currentUser.role === 'cashier') {
        if (query.cashierId !== undefined) {
            throw new AppError(
                403,
                'Cashier filtering requires Admin access'
            );
        }

        return saleRepository.findSalePage({
            ...query,
            cashierId: currentUser.id,
        });
    }

    throw new AppError(403, 'Access denied');
}

export async function getSaleById(
    id: number,
    currentUser: AuthenticatedUser
) {
    if (
        currentUser.role !== 'admin' &&
        currentUser.role !== 'cashier'
    ) {
        throw new AppError(403, 'Access denied');
    }

    const cashierId =
        currentUser.role === 'cashier'
            ? currentUser.id
            : undefined;

    const sale = await saleRepository.findSaleHeader(
        id,
        cashierId
    );

    if (!sale) {
        throw new AppError(404, 'Sale not found');
    }

    const items =
        await saleItemRepository.findBySaleId(sale.id);

    return {
        id: sale.id,

        customer: {
            id: sale.userId,
            username: sale.customerName,
        },

        cashier:
            sale.cashierId === null
                ? null
                : {
                    id: sale.cashierId,
                    username: sale.cashierName,
                },

        total: sale.total,
        cashReceived: sale.cashReceived,
        changeGiven: sale.changeGiven,
        createdAt: sale.createdAt,
        items,
    };
}

export async function getSalesSummary(
    filters: SaleFilters,
    currentUser: AuthenticatedUser
) {
    if (currentUser.role !== 'admin') {
        throw new AppError(403, 'Admin access required');
    }

    const [summary, byCashier] = await Promise.all([
        saleRepository.getSummary(filters),

        saleRepository.getSummaryByCashier(filters),
    ]);

    return {
        summary,
        byCashier,
    };
}
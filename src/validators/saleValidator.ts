import { AppError } from '../errors/AppError.js';
import type {
    SaleFilters,
    SaleListQuery,
} from '../types/sale.types.js';

import {
    parseThaiDate,
    parseThaiEndDate,
} from '../utils/dateUtils.js';

function optionalString(
    value: unknown,
    field: string
): string | undefined {
    if (value === undefined) {
        return undefined;
    }

    if (typeof value !== 'string') {
        throw new AppError(400, `Invalid ${field}`);
    }

    return value;
}

function positiveInteger(
    value: unknown,
    field: string,
    max = 1234567890
): number {
    if (
        typeof value !== 'string' ||
        !/^\d+$/.test(value)
    ) {
        throw new AppError(400, `Invalid ${field}`);
    }

    const parsed = Number(value);

    if (
        !Number.isSafeInteger(parsed) ||
        parsed <= 0 ||
        parsed > max
    ) {
        throw new AppError(400, `Invalid ${field}`);
    }

    return parsed;
}

export function parseSaleFilters(
    query: Record<string, unknown>
): SaleFilters {
    const q = optionalString(query.q, 'q')?.trim();

    if (q && q.length > 100) {
        throw new AppError(400, 'Search query too long');
    }

    const cashierId =
        query.cashierId === undefined
            ? undefined
            : positiveInteger(
                query.cashierId,
                'cashierId'
            );

    const rawFrom = optionalString(
        query.dateFrom,
        'dateFrom'
    );

    const rawTo = optionalString(
        query.dateTo,
        'dateTo'
    );

    const dateFrom =
        rawFrom === undefined
            ? undefined
            : parseThaiDate(rawFrom);

    const dateToExclusive =
        rawTo === undefined
            ? undefined
            : parseThaiEndDate(rawTo);

    if (
        dateFrom &&
        dateToExclusive &&
        dateFrom >= dateToExclusive
    ) {
        throw new AppError(400, 'Invalid date range');
    }

    // How the hell does this work?
    return {
        ...(q ? { q } : {}),
        ...(cashierId === undefined ? {} : { cashierId }),
        ...(dateFrom === undefined ? {} : { dateFrom }),
        ...(dateToExclusive === undefined
            ? {}
            : { dateToExclusive }),
    };
}

export function parseSaleListQuery(
    query: Record<string, unknown>
): SaleListQuery {
    const filters = parseSaleFilters(query);

    const page = positiveInteger(
        query.page ?? '1',
        'page',
        1000000
    );

    const limit = positiveInteger(
        query.limit ?? '10',
        'limit',
        100
    );

    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';

    if (
        sortBy !== 'id' &&
        sortBy !== 'total' &&
        sortBy !== 'createdAt'
    ) {
        throw new AppError(400, 'Invalid sortBy');
    }

    if (
        sortOrder !== 'asc' &&
        sortOrder !== 'desc'
    ) {
        throw new AppError(400, 'Invalid sortOrder');
    }

    return {
        ...filters,
        page,
        limit,
        sortBy,
        sortOrder,
    };
}
import type { NextFunction, Request, Response } from 'express';
import * as saleService from '../services/saleService.js';
import { parseSaleFilters, parseSaleListQuery } from '../validators/saleValidator.js';
import { AppError } from '../errors/AppError.js';

export async function getSales(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        if (!req.user) {
            throw new AppError(
                401,
                'Authentication required'
            );
        }

        const query = parseSaleListQuery(req.query);

        const result = await saleService.getSales(
            query,
            req.user
        );

        res.status(200).json(result);

    } catch (error) {
        next(error);
    }
}

export async function getSaleById(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        if (!req.user) {
            throw new AppError(
                401,
                'Authentication required'
            );
        }

        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            throw new AppError(400, 'Invalid sale ID');
        }

        const sale = await saleService.getSaleById(
            id,
            req.user
        );

        res.status(200).json(sale);
    } catch (error) {
        next(error);
    }
}

export async function getSalesSummary(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        if (!req.user) {
            throw new AppError(
                401,
                'Authentication required'
            );
        }

        const filters = parseSaleFilters(req.query);

        const result =
            await saleService.getSalesSummary(
                filters,
                req.user
            );

        res.status(200).json(result);

    } catch (error) {
        next(error);
    }
}
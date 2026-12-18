import type { Request, Response } from 'express';
import * as saleService from '../services/saleService.js';

export async function getSales(
    req: Request,
    res: Response
) {
    if (!req.user) {
        res.status(401).json({
            message: 'Authentication required',
        });
        return;
    }

    try {
        const sales = await saleService.getVisibleSales(req.user);
        res.json(sales);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to retrieve sales',
        });
    }
}

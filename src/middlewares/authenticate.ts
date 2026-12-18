import type {
    Request,
    Response,
    NextFunction,
} from 'express';

import jwt from 'jsonwebtoken';

import { authConfig } from '../config/auth.js';

import * as staffRepository
    from '../repositories/staffRepository.js';

export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const header = req.headers.authorization;

    const match = header?.match(
        /^Bearer\s+(\S+)$/i
    );

    if (!match) {
        res.status(401).json({
            message: 'Authentication required',
        });
        return;
    }

    const token = match?.[1];

    if (!token) {
        res.status(401).json({
            message: 'Authenticcation required',
        });
        return;
    }

    let staffId: number;

    try {
        const payload = jwt.verify(
            token,
            authConfig.secret,
            {
                algorithms: [authConfig.algorithm],
            }
        );

        if (
            typeof payload === 'string' ||
            typeof payload.sub !== 'string' ||
            typeof payload.exp !== 'number' ||
            !/^\d+$/.test(payload.sub)
        ) {
            throw new Error('Invalid token payload');
        }

        staffId = Number(payload.sub);

        if (
            !Number.isSafeInteger(staffId) ||
            staffId <= 0 ||
            staffId > 2147483647
        ) {
            throw new Error('Invalid staff ID');
        }

    } catch {
        res.status(401).json({
            message: 'Invalid or expired access token',
        });
        return;
    }

    try {
        const account =
            await staffRepository.findById(staffId);

        if (!account || !account.isActive) {
            res.status(401).json({
                message: 'Account unavailable',
            });
            return;
        }

        req.user = {
            id: account.id,
            username: account.username,
            role: account.role,
        };

        next();

    } catch (error) {
        next(error);
    }
}
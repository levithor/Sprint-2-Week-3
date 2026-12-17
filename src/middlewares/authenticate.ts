import type {
    Request,
    Response,
    NextFunction,
} from 'express';

import jwt from 'jsonwebtoken';

import * as staffRepository
    from '../repositories/staffRepository.js';
import type { StaffRole } from '../types/auth.types.js';

export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const header = req.headers.authorization;

    if (!header?.startsWith('Bearer ')) {
        res.status(401).json({
            message: 'Authentication required',
        });
        return;
    }

    const token = header.slice(7);

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        next(new Error('JWT_SECRET is missing'));
        return;
    }

    let staffId: number;

    try {
        const payload = jwt.verify(
            token,
            secret,
            { algorithms: ['HS256'] }
        );

        if (
            typeof payload === 'string' ||
            typeof payload.sub !== 'string' ||
            !/^\d+$/.test(payload.sub)
        ) {
            throw new Error('Invalid token payload');
        }

        staffId = Number(payload.sub);

        if (
            !Number.isInteger(staffId) ||
            staffId <= 0 ||
            staffId > 2147483647
        ) {
            throw new Error('Invalid staff ID');
        }

    } catch {
        res.status(401).json({
            message: 'Invalid or expired token',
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

export function authorize(...allowedRoles: StaffRole[]) {
    return (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        if (!req.user) {
            res.status(401).json({
                message: 'Authentication required',
            });
            return;
        }

        if (!allowedRoles.includes(req.user.role)) {
            res.status(403).json({
                message: 'Insufficient permissions',
            });
            return;
        }

        next();
    };
}
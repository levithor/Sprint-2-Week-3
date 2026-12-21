import type {
    Request,
    Response,
    NextFunction,
} from 'express';
import * as authService from '../services/authService.js';
import { AppError } from '../errors/AppError.js';

export async function login(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const { username, password } = req.body ?? {};

        if (
            typeof username !== 'string' ||
            typeof password !== 'string' ||
            !username.trim() ||
            !password ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            throw new AppError(
                400,
                'Invalid login request'
            );
        }

        const result = await authService.login({
            username: username.trim(),
            password,
        });

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}

export function getMe(
    req: Request,
    res: Response
) {
    if (!req.user) {
        res.status(401).json({
            message: 'Authentication required',
        });
        return;
    }

    res.status(200).json(req.user);
}

export async function getStaffAccounts(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const accounts = await authService.getStaffAccounts();
        res.status(200).json(accounts);
    } catch (error) {
        next(error);
    }
}

export async function resetStaffPassword(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const id = Number(req.params.id);
    const password = req.body?.password;

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {
        res.status(400).json({
            message: 'Invalid staff ID',
        });
        return;
    }

    if (
        typeof password !== 'string' ||
        !password ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        res.status(400).json({
            message: 'Password must be non-empty and no more than 72 UTF-8 bytes',
        });
        return;
    }

    try {
        const account = await authService.resetStaffPassword(
            id,
            password
        );

        res.status(200).json({
            message: 'Staff password reset successfully',
            staff: account,
        });
    } catch (error) {
        if (error instanceof AppError) {
            res.status(error.statusCode).json({
                message: error.message,
            });
            return;
        }
        next(error);
    }
}
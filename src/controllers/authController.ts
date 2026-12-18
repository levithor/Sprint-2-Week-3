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
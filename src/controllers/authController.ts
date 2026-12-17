import type { Request, Response } from 'express';

import * as authService
    from '../services/authService.js';

import { AppError } from '../errors/AppError.js';

export async function login(
    req: Request,
    res: Response
) {
    const { username, password } = req.body ?? {};

    if (
        typeof username !== 'string' ||
        typeof password !== 'string' ||
        !username.trim() ||
        !password ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        res.status(400).json({
            message: 'Invalid username or password',
        });
        return;
    }

    try {
        const result = await authService.login({
            username,
            password,
        });

        res.status(200).json(result);

    } catch (error) {
        if (error instanceof AppError) {
            res.status(error.statusCode).json({
                message: error.message,
            });
            return;
        }

        console.error(error);

        res.status(500).json({
            message: 'Login failed',
        });
    }
}
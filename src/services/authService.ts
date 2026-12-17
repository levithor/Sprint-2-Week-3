import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import * as staffRepository
    from '../repositories/staffRepository.js';

import { AppError } from '../errors/AppError.js';

import type {
    LoginRequest,
} from '../types/auth.types.js';

export async function login(
    request: LoginRequest
) {
    const account =
        await staffRepository.findByUsername(
            request.username
        );

    if (!account || !account.isActive) {
        throw new AppError(
            401,
            'Invalid credentials'
        );
    }

    const validPassword = await bcrypt.compare(
        request.password,
        account.passwordHash
    );

    if (!validPassword) {
        throw new AppError(
            401,
            'Invalid credentials'
        );
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error('JWT_SECRET is missing');
    }

    const token = jwt.sign(
        {},
        secret,
        {
            subject: String(account.id),
            expiresIn: '1h',
            algorithm: 'HS256',
        }
    );

    return {
        token,
        user: {
            id: account.id,
            username: account.username,
            role: account.role,
        },
    };
}
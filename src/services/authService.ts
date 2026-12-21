import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import * as staffRepository
    from '../repositories/staffRepository.js';

import { authConfig } from '../config/auth.js';
import { AppError } from '../errors/AppError.js';

import type {
    LoginRequest,
    LoginResponse,
} from '../types/auth.types.js';

export async function login(
    request: LoginRequest
): Promise<LoginResponse> {

    const account =
        await staffRepository.findByUsername(
            request.username
        );

    if (!account || !account.isActive) {
        throw new AppError(
            401,
            'Invalid username or password'
        );
    }

    const validPassword = await bcrypt.compare(
        request.password,
        account.passwordHash
    );

    if (!validPassword) {
        throw new AppError(
            401,
            'Invalid username or password'
        );
    }

    const accessToken = jwt.sign(
        {},
        authConfig.secret,
        {
            subject: String(account.id),
            algorithm: authConfig.algorithm,
            expiresIn: authConfig.expiresIn,
        }
    );

    return {
        accessToken,
        tokenType: 'Bearer',
        expiresIn: 3600,
        user: {
            id: account.id,
            username: account.username,
            role: account.role,
        },
    };
}

export async function getStaffAccounts() {
    return staffRepository.findAll();
}

export async function resetStaffPassword(
    id: number,
    password: string
) {
    const passwordHash = await bcrypt.hash(password, 12);
    const account = await staffRepository.updatePasswordHash(
        id,
        passwordHash
    );

    if (!account) {
        throw new AppError(404, 'Staff account not found');
    }

    return account;
}
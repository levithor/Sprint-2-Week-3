import 'dotenv/config';

const secret = process.env.JWT_SECRET;

if (!secret) {
    throw new Error('JWT_SECRET is not configured');
}

export const authConfig = {
    secret,
    algorithm: 'HS256' as const,
    expiresIn: '1h' as const,
};
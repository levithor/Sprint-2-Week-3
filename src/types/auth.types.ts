export type StaffRole = 'admin' | 'cashier';

export interface LoginRequest {
    username: string;
    password: string;
}

export interface AuthenticatedUser {
    id: number;
    username: string;
    role: StaffRole;
}

export interface LoginResponse {
    accessToken: string;
    tokenType: 'Bearer';
    expiresIn: number;
    user: AuthenticatedUser;
}
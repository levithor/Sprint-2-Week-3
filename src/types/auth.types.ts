export type StaffRole = 'admin' | 'cashier';

export interface AuthenticatedUser {
    id: number;
    username: string;
    role: StaffRole;
}

export interface LoginRequest {
    username: string;
    password: string;
}
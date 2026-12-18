import type {
    Request,
    Response,
    NextFunction,
} from 'express';
import type {
    StaffRole,
} from '../types/auth.types.js';

export function authorize(
    ...allowedRoles: StaffRole[]
) {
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
                message: 'Access denied',
            });
            return;
        }

        next();
    };
}
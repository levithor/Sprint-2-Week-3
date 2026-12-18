import * as saleRepository from '../repositories/saleRepository.js';
import type { AuthenticatedUser } from '../types/auth.types.js';

export async function getVisibleSales(user: AuthenticatedUser) {
    if (user.role === 'admin') {
        return saleRepository.findAll();
    }

    return saleRepository.findByCashierId(user.id);
}

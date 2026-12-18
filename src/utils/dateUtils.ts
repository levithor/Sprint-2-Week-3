import { AppError } from '../errors/AppError.js';

const THAI_OFFSET = '+07:00';
const DAY_MS = 24 * 60 * 60 * 1000;

export function parseThaiDate(
    value: string
): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new AppError(400, 'Date must use YYYY-MM-DD format')
    };
    
    const calendarDate = new Date(
        `${value}T00:00:00Z`
    );

    if (
        Number.isNaN(calendarDate.getTime()) ||
        calendarDate.toISOString().slice(0, 10) !== value
    ) {
        throw new AppError(400, 'Invalid calendar date');
    }

    return new Date(
        `${value}T00:00:00${THAI_OFFSET}`
    );
}

export function parseThaiEndDate(
    value: string
): Date {
    const start = parseThaiDate(value);

    return new Date(start.getTime() + DAY_MS);
}
export type SaleSortField = 
    | 'id'
    | 'total'
    | 'createdAt';

export type SortOrder = 'asc' | 'desc';

export interface SaleFilters {
    q?: string;
    cashierId?: number;
    dateFrom?: Date;
    dateToExclusive?: Date;
}

export interface SaleListQuery extends SaleFilters {
    page: number;
    limit: number;
    sortBy: SaleSortField;
    sortOrder: SortOrder;
}

export interface Pagination {
    page: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: Pagination;
}
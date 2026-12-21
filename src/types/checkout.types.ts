export interface CheckoutItem {
    productId: number;
    quantity: number;
}

export interface CheckoutRequest {
    userId: number;
    cashierId: number;
    items: CheckoutItem[];
    cashReceived: number;
}

export interface CheckoutLine {
    productId: number;
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
}

export interface CheckoutResponse {
    saleId: number;
    userId: number;
    items: CheckoutLine[];
    total: number;
    cashReceived: number;
    changeGiven: number;
}
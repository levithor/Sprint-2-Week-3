import * as productRepository
    from '../repositories/productRepository.js';

import type {
    NewProduct,
    UpdateProduct,
    ProductListQuery,
} from '../types/product.types.js';

// Passes queries to the productRepository and returns the results. 
export async function getAllProducts(query: ProductListQuery) {
    return await productRepository.findAll(query);
}

export async function getProductById(id: number) {
    return await productRepository.findById(id);
}

export async function createProduct(data: NewProduct) {
    return await productRepository.create(data);
}

export async function updateProduct(
    id: number,
    data: UpdateProduct
) {
    return await productRepository.updateById(id, data);
}

export async function deleteProduct(id: number) {
    return await productRepository.deleteById(id);
}
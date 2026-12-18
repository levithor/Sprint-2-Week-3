import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import * as productController
    from '../controllers/productController.js';

const router = Router();

/**
 * @openapi
 * /api/products:
 *   get:
 *     summary: List products
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search product names and descriptions
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *           minimum: 1
 *       - in: query
 *         name: isForSale
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [id, name, price, stock]
 *           default: id
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 20
 *     responses:
 *       200:
 *         description: Products returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 *       400:
 *         description: Invalid product list query parameters
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Staff role is not permitted
 *       500:
 *         description: Failed to retrieve products
 */
router.get(
    '/',
    authenticate,
    authorize('admin', 'cashier'),
    productController.getAllProducts
);

/**
 * @openapi
 * /api/products/{id}:
 *   get:
 *     summary: Get a product by ID
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       400:
 *         description: Invalid product ID
 *       404:
 *         description: Product not found
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Staff role is not permitted
 *       500:
 *         description: Failed to retrieve product
 */
router.get(
    '/:id',
    authenticate,
    authorize('admin', 'cashier'),
    productController.getProductById
);

/**
 * @openapi
 * /api/products:
 *   post:
 *     summary: Create a product (Admin only)
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductWriteRequest'
 *     responses:
 *       201:
 *         description: Product created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       400:
 *         description: Invalid product data
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Admin role required
 *       500:
 *         description: Failed to create product
 */
router.post(
    '/',
    authenticate,
    authorize('admin'),
    productController.createProduct
);

/**
 * @openapi
 * /api/products/{id}:
 *   put:
 *     summary: Replace a product (Admin only)
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductWriteRequest'
 *     responses:
 *       200:
 *         description: Product replaced
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       400:
 *         description: Invalid product ID or data
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Product not found
 *       500:
 *         description: Failed to update product
 */
router.put(
    '/:id',
    authenticate,
    authorize('admin'),
    productController.updateProduct
);

/**
 * @openapi
 * /api/products/{id}:
 *   patch:
 *     summary: Partially update a product (Admin only)
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductPatchRequest'
 *     responses:
 *       200:
 *         description: Product updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       400:
 *         description: Invalid product ID or data
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Product not found
 *       500:
 *         description: Failed to update product
 */
router.patch(
    '/:id',
    authenticate,
    authorize('admin'),
    productController.patchProduct
);

/**
 * @openapi
 * /api/products/{id}:
 *   delete:
 *     summary: Delete a product (Admin only)
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *     responses:
 *       200:
 *         description: Product deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       400:
 *         description: Invalid product ID
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Product not found
 *       500:
 *         description: Failed to delete product
 */
router.delete(
    '/:id',
    authenticate,
    authorize('admin'),
    productController.deleteProduct
);

export default router;

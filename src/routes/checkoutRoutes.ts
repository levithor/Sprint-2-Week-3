import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js'
import { authorize } from '../middlewares/authorize.js'
import * as checkoutController from '../controllers/checkoutController.js';

const router = Router();

/**
 * @openapi
 * /api/checkout:
 *   post:
 *     summary: Check out products
 *     description: |
 *       Calculates the total using product prices stored by the server, deducts
 *       stock, and creates the sale and sale items in one transaction.
 *
 *       To manually verify rollback in a local test database, temporarily set a
 *       product price above 99,999,999.99. The sale-item insert will fail because
 *       `unit_price` is `numeric(10, 2)`, and the transaction should roll back.
 *       Do not use this failure setup in production.
 *     tags:
 *       - Checkout
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CheckoutRequest'
 *           examples:
 *             normalCheckout:
 *               summary: Normal checkout
 *               value:
 *                 userId: 1
 *                 items:
 *                   - productId: 2
 *                     quantity: 1
 *                 cashReceived: 1500
 *             rollbackFailure:
 *               summary: Rollback demonstration (local test database only)
 *               description: >-
 *                 Replace IDs with valid values and use a product priced above
 *                 99,999,999.99.
 *               value:
 *                 userId: 1
 *                 items:
 *                   - productId: 2
 *                     quantity: 1
 *                 cashReceived: 100000000
 *     responses:
 *       201:
 *         description: Checkout completed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CheckoutResponse'
 *       400:
 *         description: Invalid request or insufficient cash
 *       404:
 *         description: Customer or product not found
 *       409:
 *         description: Product is unavailable or stock is insufficient
 *       500:
 *         description: Checkout failed; database changes are rolled back
 */
router.post('/', authenticate, authorize('admin', 'cashier'), checkoutController.checkout);

export default router;
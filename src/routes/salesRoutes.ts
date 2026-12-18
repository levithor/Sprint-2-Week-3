import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import * as saleController from '../controllers/saleController.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/sales:
 *   get:
 *     summary: List sales visible to the authenticated staff member
 *     description: Admins see all sales. Cashiers see only sales they recorded.
 *     tags:
 *       - Sales
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sales returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Sale'
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Staff role is not permitted
 *       500:
 *         description: Failed to retrieve sales
 */
router.get(
    '/',
    authenticate,
    authorize('admin', 'cashier'),
    saleController.getSales
);

router.get(
    '/summary',
    authorize('admin'),
    saleController.getSalesSummary
);

router.get(
    '/:id',
    authorize('admin', 'cashier'),
    saleController.getSaleById
);

export default router;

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
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Search sale IDs and cashier usernames.
 *       - in: query
 *         name: cashierId
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter by cashier ID. Admin only; cashiers receive 403 if supplied.
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date
 *         description: Inclusive start date in YYYY-MM-DD (Asia/Bangkok).
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date
 *         description: Inclusive end date in YYYY-MM-DD (Asia/Bangkok).
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 1000000
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [id, total, createdAt]
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Sales returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginatedSales'
 *       400:
 *         description: Invalid query parameter or date range
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Staff role is not permitted or cashier filtering was requested
 *       500:
 *         description: Failed to retrieve sales
 */
router.get(
    '/',
    authenticate,
    authorize('admin', 'cashier'),
    saleController.getSales
);

/**
 * @openapi
 * /api/sales/summary:
 *   get:
 *     summary: Get sales summary (Admin only)
 *     description: Returns aggregate totals and a breakdown by cashier.
 *     tags:
 *       - Sales
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Search sale IDs and cashier usernames.
 *       - in: query
 *         name: cashierId
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Include sales recorded by this cashier.
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date
 *         description: Inclusive start date in YYYY-MM-DD (Asia/Bangkok).
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date
 *         description: Inclusive end date in YYYY-MM-DD (Asia/Bangkok).
 *     responses:
 *       200:
 *         description: Summary returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SalesSummary'
 *       400:
 *         description: Invalid query parameter or date range
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Admin role required
 *       500:
 *         description: Failed to retrieve sales summary
 */
router.get(
    '/summary',
    authorize('admin'),
    saleController.getSalesSummary
);

/**
 * @openapi
 * /api/sales/{id}:
 *   get:
 *     summary: Get sale details by ID
 *     description: Cashiers can view only sales they recorded.
 *     tags:
 *       - Sales
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Sale ID
 *     responses:
 *       200:
 *         description: Sale details returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SaleDetail'
 *       400:
 *         description: Invalid sale ID
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Staff role is not permitted
 *       404:
 *         description: Sale not found or not visible to this cashier
 *       500:
 *         description: Failed to retrieve sale details
 */
router.get(
    '/:id',
    authorize('admin', 'cashier'),
    saleController.getSaleById
);

export default router;

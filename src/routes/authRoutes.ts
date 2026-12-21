import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import * as authController from '../controllers/authController.js';

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Log in a staff account
 *     description: >-
 *       Returns a JWT access token. Copy the accessToken value into Swagger
 *       UI's Authorize dialog to call protected endpoints.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *           example:
 *             username: admin01
 *             password: your-password
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       400:
 *         description: Invalid login request
 *       401:
 *         description: Invalid username or password
 */
router.post('/login', authController.login);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     summary: Get the authenticated staff account
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Authenticated staff account
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthenticatedUser'
 *       401:
 *         description: Authentication required or token invalid or expired
 */
router.get('/me', authenticate, authController.getMe);

/**
 * @openapi
 * /api/auth/staff:
 *   get:
 *     summary: List staff accounts (Admin only)
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Staff accounts returned without password hashes
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/StaffAccount'
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Admin role required
 */
router.get(
    '/staff',
    authenticate,
    authorize('admin'),
    authController.getStaffAccounts
);

/**
 * @openapi
 * /api/auth/staff/{id}/password:
 *   patch:
 *     summary: Reset a staff password (Admin only)
 *     description: Stores a bcrypt hash in the staff account. Seed environment variables are not consulted.
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Staff account ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/StaffPasswordResetRequest'
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/StaffPasswordResetResponse'
 *       400:
 *         description: Invalid staff ID or password
 *       401:
 *         description: Authentication required or token invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Staff account not found
 */
router.patch(
    '/staff/:id/password',
    authenticate,
    authorize('admin'),
    authController.resetStaffPassword
);

export default router;
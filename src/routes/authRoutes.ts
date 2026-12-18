import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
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

export default router;
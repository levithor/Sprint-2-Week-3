import express from 'express';
import productRoutes from './routes/productRoutes.js';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import checkoutRoutes from './routes/checkoutRoutes.js';
import authRoutes from './routes/authRoutes.js';

const app = express();

app.use(express.json());

app.use('/api/products', productRoutes);

app.use('/api/checkout', checkoutRoutes);

app.use('/api/auth', authRoutes);

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Check whether the API is running
 *     tags:
 *       - Health
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 */
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Sprint 2 Week 3 API',
      version: '1.0.0',
      description: 'API documentation for the products service',
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT ?? 3000}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Product: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            categoryId: { type: 'integer' },
            saleId: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            price: { type: 'number', format: 'double', example: 25000 },
            stock: { type: 'integer' },
            isForSale: { type: 'boolean' },
            code: { type: 'string' },
          },
        },
        CheckoutRequest: {
          type: 'object',
          required: ['userId', 'items', 'cashReceived'],
          properties: {
            userId: { type: 'integer', minimum: 1, example: 1 },
            items: {
              type: 'array',
              minItems: 1,
              maxItems: 100,
              items: {
                type: 'object',
                required: ['productId', 'quantity'],
                properties: {
                  productId: { type: 'integer', minimum: 1, example: 2 },
                  quantity: { type: 'integer', minimum: 1, example: 1 },
                },
              },
            },
            cashReceived: {
              type: 'number',
              format: 'double',
              minimum: 0,
              maximum: 9999999999.99,
              example: 1500,
            },
          },
          example: {
            userId: 1,
            items: [{ productId: 2, quantity: 1 }],
            cashReceived: 1500,
          },
        },
        CheckoutLine: {
          type: 'object',
          properties: {
            productId: { type: 'integer' },
            name: { type: 'string' },
            quantity: { type: 'integer' },
            unitPrice: { type: 'number', format: 'double' },
            lineTotal: { type: 'number', format: 'double' },
          },
        },
        CheckoutResponse: {
          type: 'object',
          properties: {
            saleId: { type: 'integer' },
            userId: { type: 'integer' },
            items: {
              type: 'array',
              items: { $ref: '#/components/schemas/CheckoutLine' },
            },
            total: { type: 'number', format: 'double' },
            cashReceived: { type: 'number', format: 'double' },
            changeGiven: { type: 'number', format: 'double' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', example: 'cashier01' },
            password: { type: 'string', format: 'password' },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            token: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'integer' },
                username: { type: 'string' },
                role: { type: 'string', enum: ['admin', 'cashier'] },
              },
            },
          },
        },
      },
    },
  },
  apis: ['./src/app.ts', './src/routes/*.ts', './dist/app.js', './dist/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
export default app;
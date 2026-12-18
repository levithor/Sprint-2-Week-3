import express from 'express';
import productRoutes from './routes/productRoutes.js';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import checkoutRoutes from './routes/checkoutRoutes.js';
import authRoutes from './routes/authRoutes.js';
import salesRoutes from './routes/salesRoutes.js';

const app = express();

app.use(express.json());

app.use('/api/products', productRoutes);

app.use('/api/checkout', checkoutRoutes);

app.use('/api/auth', authRoutes);

app.use('/api/sales', salesRoutes);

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
          required: [
            'id',
            'categoryId',
            'saleId',
            'name',
            'price',
            'stock',
            'isForSale',
            'code',
          ],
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
        ProductWriteRequest: {
          type: 'object',
          required: [
            'categoryId',
            'saleId',
            'name',
            'price',
            'stock',
            'isForSale',
            'code',
          ],
          properties: {
            categoryId: { type: 'integer', minimum: 1 },
            saleId: { type: 'integer', minimum: 1 },
            name: { type: 'string', minLength: 1 },
            description: { type: 'string', nullable: true },
            price: { type: 'number', format: 'double', minimum: 0 },
            stock: { type: 'integer', minimum: 0 },
            isForSale: { type: 'boolean' },
            code: { type: 'string', minLength: 1 },
          },
        },
        ProductPatchRequest: {
          type: 'object',
          minProperties: 1,
          properties: {
            categoryId: { type: 'integer', minimum: 1 },
            saleId: { type: 'integer', minimum: 1 },
            name: { type: 'string', minLength: 1 },
            description: { type: 'string', nullable: true },
            price: { type: 'number', format: 'double', minimum: 0 },
            stock: { type: 'integer', minimum: 0 },
            isForSale: { type: 'boolean' },
            code: { type: 'string', minLength: 1 },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', minLength: 1 },
            password: {
              type: 'string',
              minLength: 1,
              description: 'Must be no more than 72 bytes when UTF-8 encoded.',
            },
          },
        },
        LoginResponse: {
          type: 'object',
          required: ['accessToken', 'tokenType', 'expiresIn', 'user'],
          properties: {
            accessToken: { type: 'string' },
            tokenType: { type: 'string', enum: ['Bearer'] },
            expiresIn: { type: 'integer', example: 3600 },
            user: { $ref: '#/components/schemas/AuthenticatedUser' },
          },
        },
        AuthenticatedUser: {
          type: 'object',
          required: ['id', 'username', 'role'],
          properties: {
            id: { type: 'integer' },
            username: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'cashier'] },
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
        Sale: {
          type: 'object',
          required: [
            'id',
            'userId',
            'total',
            'cashReceived',
            'changeGiven',
            'createdAt',
          ],
          properties: {
            id: { type: 'integer' },
            userId: { type: 'integer' },
            cashierId: { type: 'integer', nullable: true },
            total: { type: 'number', format: 'double' },
            cashReceived: { type: 'number', format: 'double' },
            changeGiven: { type: 'number', format: 'double' },
            createdAt: { type: 'string', format: 'date-time' },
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
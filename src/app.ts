import express from 'express';
import productRoutes from './routes/productRoutes.js';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import checkoutRoutes from './routes/checkoutRoutes.js';
import authRoutes from './routes/authRoutes.js';
import salesRoutes from './routes/salesRoutes.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

const serverUrl = process.env.API_BASE_URL
  ? process.env.API_BASE_URL
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : `http://localhost:${process.env.PORT || 3000}`;

app.use(express.json());

app.use('/api/products', productRoutes);

app.use('/api/checkout', checkoutRoutes);

app.use('/api/auth', authRoutes);

app.use('/api/sales', salesRoutes);

app.get('/', (_req, res) => {
  res.sendFile(path.join(projectRoot, 'index.html'));
});

app.get('/app.js', (_req, res) => {
  res.sendFile(path.join(projectRoot, 'public', 'app.js'));
});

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
      description: 'API for product catalog, checkout, sales, and staff authentication.',
    },
    servers: [
      {
        url: serverUrl,
        description: process.env.VERCEL_URL ? 'Deployed server' : 'Local server',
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
        StaffAccount: {
          type: 'object',
          required: ['id', 'username', 'role', 'isActive'],
          properties: {
            id: { type: 'integer' },
            username: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'cashier'] },
            isActive: { type: 'boolean' },
          },
        },
        StaffPasswordResetRequest: {
          type: 'object',
          required: ['password'],
          properties: {
            password: {
              type: 'string',
              minLength: 1,
              maxLength: 72,
              description: 'New password; maximum 72 UTF-8 bytes.',
            },
          },
        },
        StaffPasswordResetResponse: {
          type: 'object',
          required: ['message', 'staff'],
          properties: {
            message: { type: 'string' },
            staff: { $ref: '#/components/schemas/StaffAccount' },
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
            'customerName',
            'cashierId',
            'cashierName',
            'total',
            'cashReceived',
            'changeGiven',
            'createdAt',
          ],
          properties: {
            id: { type: 'integer' },
            userId: { type: 'integer' },
            customerName: { type: 'string' },
            cashierId: { type: 'integer', nullable: true },
            cashierName: { type: 'string', nullable: true },
            total: { type: 'number', format: 'double' },
            cashReceived: { type: 'number', format: 'double' },
            changeGiven: { type: 'number', format: 'double' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        SalePagination: {
          type: 'object',
          required: ['page', 'limit', 'totalRecords', 'totalPages'],
          properties: {
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100 },
            totalRecords: { type: 'integer', minimum: 0 },
            totalPages: { type: 'integer', minimum: 0 },
          },
        },
        PaginatedSales: {
          type: 'object',
          required: ['data', 'pagination'],
          properties: {
            data: {
              type: 'array',
              items: { $ref: '#/components/schemas/Sale' },
            },
            pagination: {
              $ref: '#/components/schemas/SalePagination',
            },
          },
        },
        SaleDetailItem: {
          type: 'object',
          required: [
            'productId',
            'productName',
            'code',
            'quantity',
            'unitPrice',
            'lineTotal',
          ],
          properties: {
            productId: { type: 'integer' },
            productName: { type: 'string' },
            code: { type: 'string' },
            quantity: { type: 'integer' },
            unitPrice: { type: 'number', format: 'double' },
            lineTotal: { type: 'number', format: 'double' },
          },
        },
        SaleDetail: {
          type: 'object',
          required: [
            'id',
            'customer',
            'cashier',
            'total',
            'cashReceived',
            'changeGiven',
            'createdAt',
            'items',
          ],
          properties: {
            id: { type: 'integer' },
            customer: {
              type: 'object',
              required: ['id', 'username'],
              properties: {
                id: { type: 'integer' },
                username: { type: 'string' },
              },
            },
            cashier: {
              type: 'object',
              nullable: true,
              required: ['id', 'username'],
              properties: {
                id: { type: 'integer' },
                username: { type: 'string' },
              },
            },
            total: { type: 'number', format: 'double' },
            cashReceived: { type: 'number', format: 'double' },
            changeGiven: { type: 'number', format: 'double' },
            createdAt: { type: 'string', format: 'date-time' },
            items: {
              type: 'array',
              items: { $ref: '#/components/schemas/SaleDetailItem' },
            },
          },
        },
        SaleSummaryTotals: {
          type: 'object',
          required: ['revenue', 'saleCount', 'averageSale', 'quantitySold'],
          properties: {
            revenue: { type: 'number', format: 'double' },
            saleCount: { type: 'integer', minimum: 0 },
            averageSale: { type: 'number', format: 'double' },
            quantitySold: { type: 'integer', minimum: 0 },
          },
        },
        SaleCashierSummary: {
          allOf: [
            { $ref: '#/components/schemas/SaleSummaryTotals' },
            {
              type: 'object',
              required: ['cashierId', 'cashierName'],
              properties: {
                cashierId: { type: 'integer', nullable: true },
                cashierName: { type: 'string', nullable: true },
              },
            },
          ],
        },
        SalesSummary: {
          type: 'object',
          required: ['summary', 'byCashier'],
          properties: {
            summary: {
              $ref: '#/components/schemas/SaleSummaryTotals',
            },
            byCashier: {
              type: 'array',
              items: { $ref: '#/components/schemas/SaleCashierSummary' },
            },
          },
        },
      },
    },
  },
  apis: [
    path.resolve(projectRoot, 'src/app.ts'),
    path.resolve(projectRoot, 'src/routes/*.ts'),
    path.resolve(projectRoot, 'dist/app.js'),
    path.resolve(projectRoot, 'dist/routes/*.js'),
  ].map((pattern) => pattern.replace(/\\/g, '/')),
};

export const swaggerSpec = swaggerJsdoc(options);

function hasDocumentedOperations(spec: object): boolean {
  if (
    !('paths' in spec) ||
    typeof spec.paths !== 'object' ||
    spec.paths === null
  ) {
    return false;
  }

  return Object.keys(spec.paths).length > 0;
}

if (!hasDocumentedOperations(swaggerSpec)) {
  throw new Error(
    'Swagger found no API operations. Ensure src/app.ts and src/routes/*.ts are included in the deployment.',
  );
}

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
export default app;
import express from 'express';
import productRoutes from './routes/productRoutes.js';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import checkoutRoutes from './routes/checkoutRoutes.js';

const app = express();

app.use(express.json());

app.use('/api/products', productRoutes);

app.use('/api/checkout', checkoutRoutes);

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
      schemas: {
        Product: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            categoryId: { type: 'integer' },
            saleId: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            price: { type: 'string', example: '25000' },
            stock: { type: 'integer' },
            isForSale: { type: 'boolean' },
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
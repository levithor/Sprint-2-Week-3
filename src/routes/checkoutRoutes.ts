import { Router } from 'express';

import * as checkoutController from '../controllers/checkoutController.js';

const router = Router();

router.post('/', checkoutController.checkout);

export default router;
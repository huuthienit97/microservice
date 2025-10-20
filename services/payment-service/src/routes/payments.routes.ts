import { Router } from 'express';
import { paymentsController } from '../controllers/payments.controller';

export const paymentsRouter = Router();

/**
 * @openapi
 * /payments/intents:
 *   post:
 *     summary: Create a payment intent (USDT on Polygon)
 *     tags: [Payments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userId: { type: string }
 *               amountFiat: { type: number }
 *               currencyFiat: { type: string, example: USD }
 *               tokenSymbol: { type: string, enum: [USDT, USDC], example: USDT }
 *               chainId: { type: number, example: 137 }
 *               fromAddress: { type: string }
 *               metadata: { type: object }
 *     responses:
 *       201:
 *         description: Created
 */
paymentsRouter.post('/intents', paymentsController.create);

/**
 * @openapi
 * /payments/{id}:
 *   get:
 *     summary: Get a payment intent
 *     tags: [Payments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 *       404: { description: Not found }
 */
paymentsRouter.get('/:id', paymentsController.getById);

/**
 * @openapi
 * /payments/{id}/attach-wallet:
 *   post:
 *     summary: Attach a payer wallet address to an existing intent
 *     tags: [Payments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fromAddress: { type: string }
 *     responses:
 *       200: { description: OK }
 */
paymentsRouter.post('/:id/attach-wallet', paymentsController.attachWallet);

/**
 * @openapi
 * /payments/{id}/uri:
 *   get:
 *     summary: Get EIP-681 URI for this payment intent
 *     tags: [Payments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 */
paymentsRouter.get('/:id/uri', paymentsController.uri);

/**
 * @openapi
 * /payments/{id}/qrcode:
 *   get:
 *     summary: Get QR code for the payment intent (EIP-681)
 *     tags: [Payments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [png, svg] }
 *       - in: query
 *         name: size
 *         schema: { type: integer, example: 256 }
 *     responses:
 *       200: { description: OK }
 */
paymentsRouter.get('/:id/qrcode', paymentsController.qrcode);



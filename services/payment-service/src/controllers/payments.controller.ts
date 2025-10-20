import { Request, Response } from 'express';
import { z } from 'zod';
import { paymentsService } from '../services/payments.service';
import { buildEip681TransferUri } from '../utils/eip681';
import QRCode from 'qrcode';

const createSchema = z.object({
  userId: z.string().optional(),
  amountFiat: z.coerce.number().positive(),
  currencyFiat: z.string().min(1),
  tokenSymbol: z.enum(['USDT', 'USDC']),
  chainId: z.coerce.number().optional(),
  fromAddress: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

const attachWalletSchema = z.object({ fromAddress: z.string().min(1) });

export class PaymentsController {
  create = async (req: Request, res: Response) => {
    const input = createSchema.parse(req.body);
    const data = await paymentsService.createIntent(input);
    res.status(201).json({ success: true, data });
  };

  getById = async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = await paymentsService.getIntent(id);
    if (!data) return res.status(404).json({ success: false, error: { message: 'Not found' } });
    res.json({ success: true, data });
  };

  attachWallet = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { fromAddress } = attachWalletSchema.parse(req.body);
    const data = await paymentsService.attachPayerAddress(id, fromAddress);
    res.json({ success: true, data });
  };

  uri = async (req: Request, res: Response) => {
    const { id } = req.params;
    const intent = await paymentsService.getIntent(id);
    if (!intent) return res.status(404).json({ success: false, error: { message: 'Not found' } });
    const eip681 = buildEip681TransferUri({ tokenSymbol: intent.tokenSymbol as 'USDT' | 'USDC', toAddress: intent.toAddress, amountHuman: intent.amountToken });
    res.json({ success: true, data: { eip681 } });
  };

  qrcode = async (req: Request, res: Response) => {
    const { id } = req.params;
    const format = (req.query.format as string) || 'png';
    const size = parseInt((req.query.size as string) || '256', 10);
    const intent = await paymentsService.getIntent(id);
    if (!intent) return res.status(404).json({ success: false, error: { message: 'Not found' } });
    const eip681 = buildEip681TransferUri({ tokenSymbol: intent.tokenSymbol as 'USDT' | 'USDC', toAddress: intent.toAddress, amountHuman: intent.amountToken });
    if (format === 'svg') {
      const svg = await QRCode.toString(eip681, { type: 'svg', width: size });
      res.setHeader('Content-Type', 'image/svg+xml');
      return res.send(svg);
    }
    const png = await QRCode.toBuffer(eip681, { type: 'png', width: size });
    res.setHeader('Content-Type', 'image/png');
    return res.send(png);
  };
}

export const paymentsController = new PaymentsController();



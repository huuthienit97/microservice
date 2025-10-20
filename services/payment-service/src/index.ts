import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';

import { env } from './config/env';
import { paymentsRouter } from './routes/payments.routes';
import { startWatcherIfEnabled } from './services/watcher.service';

const logger = pino({ level: env.LOG_LEVEL });
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger }));

app.get('/health', (_req, res) => {
  res.json({ success: true, service: 'payment-service', status: 'ok' });
});

app.get('/openapi.json', (_req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/payments', paymentsRouter);

const port = env.PORT;
app.listen(port, () => {
  logger.info({ port }, 'payment-service started');
  startWatcherIfEnabled(logger).catch((error) => {
    logger.error({ error }, 'failed to start watcher');
  });
});



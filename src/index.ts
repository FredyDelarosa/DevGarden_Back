import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { sequelize } from './config/database';

import authRoutes from './routes/auth';
import paymentRoutes from './routes/payments';
import webhookRoutes from './routes/webhooks';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Webhooks de PayPal necesitan el body RAW, debe ir antes de express.json()
app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);

app.use(cors());
app.use(express.json());

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentRoutes);

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok' }));

// Conectar DB e iniciar servidor
async function main() {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL conectado');

    // sync({ force: false }) crea las tablas si no existen sin borrar datos
    await sequelize.sync({ force: false });
    console.log('✅ Tablas sincronizadas');

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error al iniciar:', error);
    process.exit(1);
  }
}

main();
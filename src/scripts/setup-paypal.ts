import dotenv from 'dotenv';
dotenv.config();

import { createPlan } from '../services/paypal';

async function setup() {
  const productId = process.env.PAYPAL_PRODUCT_ID as string;

  console.log('🔧 Creando nuevo plan de suscripción...');

  const plan = await createPlan(
    productId,
    'Plan Mensual',
    '15.00',
    'MXN'
  );

  console.log('✅ Plan creado:');
  console.log(`   ID: ${plan.id}`);
  console.log(`   Status: ${plan.status}`);

  console.log('\n📋 Actualiza tu .env:');
  console.log(`PAYPAL_PLAN_ID=${plan.id}`);
}

setup().catch(console.error);
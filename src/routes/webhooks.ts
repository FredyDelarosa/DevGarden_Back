import { Router, Request, Response } from 'express';
import { User } from '../models/user';

const router = Router();

// PayPal enviará eventos aquí automáticamente
router.post('/paypal', async (req: Request, res: Response) => {
  try {
    // El body llega como Buffer porque usamos express.raw() en index.ts
    const rawBody = req.body as Buffer;
    const event = JSON.parse(rawBody.toString());

    console.log(`📨 Webhook PayPal recibido: ${event.event_type}`);

    const subscriptionId = event.resource?.id || event.resource?.billing_agreement_id;

    switch (event.event_type) {

      // Suscripción aprobada y activada
      case 'BILLING.SUBSCRIPTION.ACTIVATED': {
        const user = await User.findOne({ where: { paypalSubscriptionId: subscriptionId } });
        if (user) {
          const nextBilling = event.resource?.billing_info?.next_billing_time;
          await user.update({
            subscriptionStatus: 'active',
            subscriptionExpiresAt: nextBilling ? new Date(nextBilling) : null,
          });
          console.log(`✅ Suscripción activada para: ${user.email}`);
        }
        break;
      }

      // Pago mensual exitoso — renovamos la fecha
      case 'PAYMENT.SALE.COMPLETED': {
        const user = await User.findOne({ where: { paypalSubscriptionId: subscriptionId } });
        if (user) {
          const nextBilling = new Date();
          nextBilling.setMonth(nextBilling.getMonth() + 1);
          await user.update({
            subscriptionStatus: 'active',
            subscriptionExpiresAt: nextBilling,
          });
          console.log(`💰 Pago renovado para: ${user.email}`);
        }
        break;
      }

      // Suscripción cancelada por el usuario o por PayPal
      case 'BILLING.SUBSCRIPTION.CANCELLED': {
        const user = await User.findOne({ where: { paypalSubscriptionId: subscriptionId } });
        if (user) {
          await user.update({ subscriptionStatus: 'cancelled' });
          console.log(`🚫 Suscripción cancelada para: ${user.email}`);
        }
        break;
      }

      // Pago fallido
      case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED': {
        const user = await User.findOne({ where: { paypalSubscriptionId: subscriptionId } });
        if (user) {
          await user.update({ subscriptionStatus: 'inactive' });
          console.log(`⚠️ Pago fallido para: ${user.email}`);
        }
        break;
      }

      // Suscripción suspendida
      case 'BILLING.SUBSCRIPTION.SUSPENDED': {
        const user = await User.findOne({ where: { paypalSubscriptionId: subscriptionId } });
        if (user) {
          await user.update({ subscriptionStatus: 'inactive' });
          console.log(`⏸️ Suscripción suspendida para: ${user.email}`);
        }
        break;
      }

      default:
        console.log(`ℹ️ Evento no manejado: ${event.event_type}`);
    }

    // Siempre respondemos 200 para que PayPal sepa que recibimos el evento
    return res.sendStatus(200);
  } catch (error) {
    console.error('Error procesando webhook:', error);
    return res.sendStatus(500);
  }
});

export default router;
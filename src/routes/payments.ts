import { Router, Response } from 'express';
import { createSubscription, getSubscription, cancelSubscription } from '../services/paypal';
import { verifyToken, verifySubscription, AuthRequest } from '../middleware/verifyToken';
import { User } from '../models/user';

const router = Router();

const RETURN_URL = `${process.env.APP_URL}/api/payments/success`;
const CANCEL_URL = `${process.env.APP_URL}/api/payments/cancel`;

// ─── Iniciar suscripción ───────────────────────────────────────────────────
// La extensión llama a este endpoint para obtener el link de pago de PayPal
router.post('/subscribe', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    if (user.subscriptionStatus === 'active')
      return res.status(400).json({ error: 'Ya tienes una suscripción activa' });

    const planId = process.env.PAYPAL_PLAN_ID as string;

    const subscription = await createSubscription(
      planId,
      user.email,
      RETURN_URL,
      CANCEL_URL
    );

    if (!subscription.id)
      return res.status(500).json({ error: 'Error al crear suscripción en PayPal' });

    // Guardamos el ID de suscripción en pending hasta que PayPal confirme
    await user.update({
      paypalSubscriptionId: subscription.id,
      subscriptionStatus: 'pending',
    });

    // Buscamos el link de aprobación para redirigir al usuario
    const approvalLink = subscription.links?.find(
      (l: { rel: string }) => l.rel === 'approve'
    )?.href;

    return res.json({
      subscriptionId: subscription.id,
      approvalUrl: approvalLink, // La extensión abrirá esta URL en el browser
    });
  } catch (error) {
    console.error('Error al crear suscripción:', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ─── Verificar suscripción ─────────────────────────────────────────────────
// La extensión llama a este endpoint en cada arranque para validar acceso
router.get('/verify', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    // Si tiene suscripción en PayPal, sincronizamos el estado en tiempo real
    if (user.paypalSubscriptionId) {
      const paypalSub = await getSubscription(user.paypalSubscriptionId);

      const isActive = paypalSub.status === 'ACTIVE';
      const nextBillingDate = paypalSub.billing_info?.next_billing_time
        ? new Date(paypalSub.billing_info.next_billing_time)
        : null;

      // Actualizamos nuestra DB con el estado real de PayPal
      await user.update({
        subscriptionStatus: isActive ? 'active' : 'inactive',
        subscriptionExpiresAt: nextBillingDate,
      });

      return res.json({
        valid: isActive,
        subscriptionStatus: isActive ? 'active' : 'inactive',
        expiresAt: nextBillingDate,
      });
    }

    return res.json({
      valid: false,
      subscriptionStatus: user.subscriptionStatus,
      expiresAt: null,
    });
  } catch (error) {
    console.error('Error al verificar suscripción:', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ─── Cancelar suscripción ──────────────────────────────────────────────────
router.post('/cancel', verifySubscription, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    if (!user.paypalSubscriptionId)
      return res.status(400).json({ error: 'No tienes una suscripción activa' });

    await cancelSubscription(user.paypalSubscriptionId);

    await user.update({
      subscriptionStatus: 'cancelled',
    });

    return res.json({ message: 'Suscripción cancelada correctamente' });
  } catch (error) {
    console.error('Error al cancelar suscripción:', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ─── Callbacks de PayPal (redirect) ───────────────────────────────────────
// PayPal redirige aquí después de que el usuario aprueba o cancela en su web
router.get('/success', async (req, res) => {
  const { subscription_id } = req.query;
  // Aquí podrías redirigir a una página de confirmación
  // El estado real se actualiza vía webhook
  res.send(`
    <html><body style="font-family:sans-serif;text-align:center;padding:50px">
      <h2>✅ Suscripción activada</h2>
      <p>Ya puedes cerrar esta ventana y volver a VS Code.</p>
      <p><small>ID: ${subscription_id}</small></p>
    </body></html>
  `);
});

router.get('/cancel', (_, res) => {
  res.send(`
    <html><body style="font-family:sans-serif;text-align:center;padding:50px">
      <h2>❌ Suscripción cancelada</h2>
      <p>Puedes cerrar esta ventana. No se realizó ningún cargo.</p>
    </body></html>
  `);
});

export default router;
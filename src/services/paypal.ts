import dotenv from 'dotenv';
dotenv.config();

const PAYPAL_API =
  process.env.PAYPAL_MODE === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

const CLIENT_ID = process.env.PAYPAL_CLIENT_ID as string;
const CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET as string;

// ─── Token de acceso ───────────────────────────────────────────────────────

async function getAccessToken(): Promise<string> {
  const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');

  const res = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  const data = await res.json() as { access_token: string };
  return data.access_token;
}

// ─── Crear producto ────────────────────────────────────────────────────────
// Solo se ejecuta una vez para registrar tu extensión como producto en PayPal

export async function createProduct(name: string, description: string): Promise<any> {
  const token = await getAccessToken();

  const res = await fetch(`${PAYPAL_API}/v1/catalogs/products`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      description,
      type: 'SERVICE',
      category: 'SOFTWARE',
    }),
  });

  return res.json();
}

// ─── Crear plan de suscripción ─────────────────────────────────────────────
// También se ejecuta una vez, usa el product_id que devuelve createProduct()

export async function createPlan(
  productId: string,
  planName: string,
  price: string,
  currency: string = 'USD'
): Promise<any> {
  const token = await getAccessToken();

  const res = await fetch(`${PAYPAL_API}/v1/billing/plans`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      product_id: productId,
      name: planName,
      status: 'ACTIVE',
      billing_cycles: [
        {
          frequency: {
            interval_unit: 'MONTH',
            interval_count: 1,
          },
          tenure_type: 'REGULAR',
          sequence: 1,
          total_cycles: 0, // 0 = infinito
          pricing_scheme: {
            fixed_price: {
              value: price,
              currency_code: currency,
            },
          },
        },
      ],
      payment_preferences: {
        auto_bill_outstanding: true,
        payment_failure_threshold: 2, // reintentos antes de cancelar
      },
    }),
  });

  return res.json();
}

// ─── Crear suscripción ─────────────────────────────────────────────────────
// Se llama cada vez que un usuario quiere suscribirse

export async function createSubscription(
  planId: string,
  userEmail: string,
  returnUrl: string,
  cancelUrl: string
): Promise<any> {
  const token = await getAccessToken();

  const res = await fetch(`${PAYPAL_API}/v1/billing/subscriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      plan_id: planId,
      subscriber: {
        email_address: userEmail,
      },
      application_context: {
        return_url: returnUrl,
        cancel_url: cancelUrl,
        user_action: 'SUBSCRIBE_NOW',
      },
    }),
  });

  return res.json();
}

// ─── Obtener detalles de una suscripción ───────────────────────────────────

export async function getSubscription(subscriptionId: string): Promise<any> {
  const token = await getAccessToken();

  const res = await fetch(`${PAYPAL_API}/v1/billing/subscriptions/${subscriptionId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return res.json();
}

// ─── Cancelar suscripción ──────────────────────────────────────────────────

export async function cancelSubscription(
  subscriptionId: string,
  reason: string = 'Cancelled by user'
): Promise<void> {
  const token = await getAccessToken();

  await fetch(`${PAYPAL_API}/v1/billing/subscriptions/${subscriptionId}/cancel`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reason }),
  });
}
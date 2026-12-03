import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

/**
 * createStripePaymentIntent — crea el intento de pago de una orden.
 *
 * SEGURIDAD: el monto se toma SIEMPRE de la orden guardada en la base de datos,
 * nunca del navegador, y solo el dueño de la orden (o un admin) puede pagarla.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return Response.json({ error: 'orderId requerido' }, { status: 400 });
    }

    const order = await base44.asServiceRole.entities.Order.get(orderId);
    if (!order) {
      return Response.json({ error: 'Orden no encontrada' }, { status: 404 });
    }

    const isAdmin = user.role === 'admin' || user.role === 'super_admin';
    if (order.customer_email !== user.email && !isAdmin) {
      return Response.json({ error: 'No tienes permiso para pagar esta orden' }, { status: 403 });
    }

    if (order.payment_status === 'paid') {
      return Response.json({ error: 'Esta orden ya está pagada' }, { status: 409 });
    }

    // El monto sale de la orden, no de lo que envíe el navegador
    const amount = Number(order.total);
    if (!Number.isFinite(amount) || amount <= 0) {
      return Response.json({ error: 'Monto inválido' }, { status: 400 });
    }

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'), { apiVersion: '2023-10-16' });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
      payment_method_types: ['card'],
      receipt_email: order.customer_email || undefined,
      metadata: {
        base44_app_id: Deno.env.get('BASE44_APP_ID'),
        order_id: order.id,
        coupon_code: order.coupon_code || '',
      },
    });

    return Response.json({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id });
  } catch (error) {
    console.error('Stripe PaymentIntent error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
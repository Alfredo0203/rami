import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import Stripe from 'npm:stripe@14.21.0';
import { confirmOrderPayment } from '../../shared/wompiConfirm.ts';
import { getApprovedWompiTransaction } from '../../shared/wompiVerify.ts';

/**
 * confirmOrder — confirma el pago de una orden DESPUÉS de verificarlo con la
 * pasarela. Nunca se fía de lo que manda el navegador: el pago se comprueba
 * contra Stripe o Wompi antes de marcar la orden como pagada.
 *
 * - credit_card → se busca el pago en Stripe y se exige estado "succeeded",
 *   monto igual al total de la orden y moneda usd.
 * - wompi → se consulta la API de Wompi y se exige una transacción aprobada.
 * - cash_on_delivery → no se cobra en línea, no hay nada que confirmar aquí.
 */

async function findStripePayment(orderId: string, providedTransactionId?: string) {
  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'), { apiVersion: '2023-10-16' });

  if (providedTransactionId && providedTransactionId.startsWith('pi_')) {
    const intent = await stripe.paymentIntents
      .retrieve(providedTransactionId, { expand: ['latest_charge'] })
      .catch(() => null);
    if (intent && intent.metadata?.order_id === orderId) return intent;
  }

  // Sin id del pago: se busca el intento más reciente de esta orden
  const listed = await stripe.paymentIntents
    .list({ limit: 100, expand: ['data.latest_charge'] })
    .catch((e) => {
      console.error('Stripe list error:', e.message);
      return null;
    });

  return listed?.data?.find((pi) => pi.metadata?.order_id === orderId) || null;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const { orderId } = body;
    let paymentTransactionId = body.paymentTransactionId;
    let cardLast4: string | null = null;

    if (!orderId) return Response.json({ error: 'orderId requerido' }, { status: 400 });

    // Autenticar usuario - REQUERIDO
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    // Obtener la orden
    const order = await base44.asServiceRole.entities.Order.get(orderId);
    if (!order) return Response.json({ error: 'Orden no encontrada' }, { status: 404 });

    // Validar permisos: owner o admin/super_admin
    const isOwner = order.customer_email === user.email;
    const isAdminOrSuperAdmin = user.role === 'admin' || user.role === 'super_admin';

    if (!isOwner && !isAdminOrSuperAdmin) {
      return Response.json({ error: 'No tienes permiso para confirmar esta orden' }, { status: 403 });
    }

    // Si ya está pagada, no procesar de nuevo
    if (order.payment_status === 'paid') {
      return Response.json({ order });
    }

    // Contra entrega: se paga al recibir, no se confirma en línea
    if (order.payment_method === 'cash_on_delivery') {
      return Response.json({ order });
    }

    // ── Verificar el pago real con la pasarela (los admin pueden confirmar manualmente)
    if (!isAdminOrSuperAdmin) {
      if (order.payment_method === 'wompi') {
        const approved = await getApprovedWompiTransaction(order).catch((e) => {
          console.error('Wompi verify error:', e.message);
          return null;
        });
        if (!approved) {
          return Response.json({ error: 'El pago todavía no está confirmado por Wompi' }, { status: 402 });
        }
        paymentTransactionId = `wompi-${approved.idTransaccion || orderId}`;
      } else {
        const intent = await findStripePayment(orderId, paymentTransactionId);
        const expectedAmount = Math.round(Number(order.total) * 100);
        const isValid = !!intent
          && intent.status === 'succeeded'
          && intent.amount === expectedAmount
          && intent.currency === 'usd';

        if (!isValid) {
          console.error('confirmOrder: pago no verificado', {
            orderId,
            intentId: intent?.id,
            status: intent?.status,
            amount: intent?.amount,
            expectedAmount,
          });
          return Response.json({ error: 'El pago todavía no está confirmado' }, { status: 402 });
        }
        paymentTransactionId = intent.id;
        cardLast4 = (intent as any).latest_charge?.payment_method_details?.card?.last4 || null;
      }
    }

    // Delegar toda la lógica de confirmación al módulo compartido
    const updatedOrder = await confirmOrderPayment(base44, orderId, paymentTransactionId, { cardLast4: cardLast4 || undefined });

    return Response.json({ order: updatedOrder });
  } catch (error) {
    console.error('confirmOrder error:', error.message, error?.response?.status);
    return Response.json({ error: error.message, status: error?.response?.status }, { status: error?.response?.status || 500 });
  }
});
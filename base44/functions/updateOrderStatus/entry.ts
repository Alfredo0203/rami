import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { notifyCustomer } from '../../shared/pushNotifications.ts';

/**
 * updateOrderStatus — cambia el estado de una orden.
 * Si se cancela (cancelled), restaura el stock de cada item.
 * Solo se puede cancelar si el pedido NO está ya entregado ni cancelado.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 403 });

    const isAdmin = user.role === 'admin' || user.role === 'super_admin';
    if (!isAdmin && user.role !== 'seller') {
      return Response.json({ error: 'No autorizado' }, { status: 403 });
    }

    const { orderId, newStatus, extraFields } = await req.json();
    if (!orderId || !newStatus) {
      return Response.json({ error: 'orderId y newStatus son requeridos' }, { status: 400 });
    }

    const order = await base44.asServiceRole.entities.Order.get(orderId);
    if (!order) return Response.json({ error: 'Orden no encontrada' }, { status: 404 });

    // Un vendedor solo puede tocar pedidos con productos de su propia tienda,
    // y solo datos de envío (nunca montos, cliente ni cancelaciones).
    let updates = extraFields || {};
    if (!isAdmin) {
      if (newStatus === 'cancelled') {
        return Response.json(
          { error: 'Solo un administrador puede cancelar pedidos' },
          { status: 403 }
        );
      }
      const stores = await base44.asServiceRole.entities.Store.filter({ owner_email: user.email });
      const storeIds = stores.map((s) => s.id);
      const storeProducts = storeIds.length
        ? await base44.asServiceRole.entities.Product.filter({ store_id: { $in: storeIds } })
        : [];
      const ownedIds = new Set(storeProducts.map((p) => p.id));
      const belongsToStore = (order.items || []).some((item) => ownedIds.has(item.product_id));
      if (!belongsToStore) {
        return Response.json({ error: 'No tienes permiso sobre este pedido' }, { status: 403 });
      }
      updates = {};
      if (extraFields?.tracking_number) updates.tracking_number = extraFields.tracking_number;
      if (extraFields?.carrier) updates.carrier = extraFields.carrier;
    }

    // No permitir cancelar si ya está entregado o ya cancelado
    if (newStatus === 'cancelled') {
      if (order.status === 'delivered') {
        return Response.json({ error: 'No se puede cancelar un pedido ya entregado' }, { status: 409 });
      }
      if (order.status === 'cancelled') {
        return Response.json({ error: 'El pedido ya está cancelado' }, { status: 409 });
      }

      // La restauración de stock la maneja la automatización onOrderCancelled
      // para evitar doble restauración.
    }

    const updated = await base44.asServiceRole.entities.Order.update(orderId, {
      status: newStatus,
      ...updates,
    });

    // Registrar en historial de estados
    const statusLabels = {
      processing: 'Procesando',
      shipped: 'Enviado',
      delivered: 'Entregado',
      cancelled: 'Cancelado'
    };
    
    await base44.asServiceRole.entities.OrderStatusHistory.create({
      order_id: orderId,
      user_email: order.customer_email,
      status: newStatus,
      timestamp: new Date().toISOString(),
      notes: newStatus === 'cancelled' && updates.cancellation_reason
        ? `Pedido cancelado: ${updates.cancellation_reason}`
        : `Estado actualizado a ${statusLabels[newStatus] || newStatus}`
    });

    // Enviar email de notificación al cliente según el nuevo estado
    const emailSubjects = {
      processing: `Tu pedido #${order.order_number} está siendo procesado`,
      shipped: `Tu pedido #${order.order_number} ha sido enviado`,
      delivered: `Tu pedido #${order.order_number} fue entregado`,
      cancelled: `Tu pedido #${order.order_number} ha sido cancelado`,
    };

    const emailBodies = {
      processing: `Hola ${order.customer_name || 'cliente'},\n\nTu pedido #${order.order_number} está siendo procesado y pronto será enviado.\n\nTotal: $${Number(order.total).toFixed(2)}\n\nGracias por tu compra.\nEl equipo`,
      shipped: `Hola ${order.customer_name || 'cliente'},\n\n¡Buenas noticias! Tu pedido #${order.order_number} ha sido enviado.${extraFields?.tracking_number ? `\n\nNúmero de seguimiento: ${extraFields.tracking_number}` : ''}${extraFields?.carrier ? `\nTransportista: ${extraFields.carrier}` : ''}\n\nPronto lo recibirás en:\n${order.shipping_address?.full_name || ''}\n${order.shipping_address?.street || ''}, ${order.shipping_address?.city || ''}\n\nGracias por tu compra.\nEl equipo`,
      delivered: `Hola ${order.customer_name || 'cliente'},\n\n¡Tu pedido #${order.order_number} ha sido entregado! Esperamos que disfrutes tu compra.\n\nSi tienes alguna pregunta, no dudes en contactarnos.\n\nGracias,\nEl equipo`,
      cancelled: `Hola ${order.customer_name || 'cliente'},\n\nTu pedido #${order.order_number} ha sido cancelado.\n\nSi ya realizaste tu pago, el reembolso será entre 5 a 10 días hábiles.\n\nSi tienes alguna pregunta sobre este proceso, contáctanos.\n\nEl equipo`,
    };

    if (emailSubjects[newStatus] && order.customer_email) {
      try {
        await base44.asServiceRole.functions.invoke('sendGmailEmail', {
          to: order.customer_email,
          subject: emailSubjects[newStatus],
          body: emailBodies[newStatus],
        });
      } catch (emailErr) {
        console.error('Error enviando email de estado:', emailErr.message);
      }
    }

    // Notificación push al cliente sobre el cambio de estado
    const pushTitles = {
      processing: 'Tu pedido está siendo procesado',
      shipped: 'Tu pedido ha sido enviado',
      delivered: 'Tu pedido fue entregado',
      cancelled: 'Tu pedido ha sido cancelado',
    };
    const pushContents = {
      processing: `Hola, tu pedido #${order.order_number} está siendo procesado y pronto será enviado.`,
      shipped: `¡Tu pedido #${order.order_number} ha sido enviado!${extraFields?.tracking_number ? ` Seguimiento: ${extraFields.tracking_number}` : ''}`,
      delivered: `¡Tu pedido #${order.order_number} ha sido entregado! Disfruta tu compra.`,
      cancelled: `Tu pedido #${order.order_number} ha sido cancelado.`,
    };
    if (pushTitles[newStatus] && order.customer_email) {
      try {
        await notifyCustomer(
          base44,
          order.customer_email,
          pushTitles[newStatus],
          pushContents[newStatus],
          '/Orders'
        );
      } catch (pushErr) {
        console.error('Error enviando push de estado:', pushErr?.message || pushErr);
      }
    }

    return Response.json({ order: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
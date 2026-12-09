import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Package, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import InvoicePDF from '@/components/shop/InvoicePDF';
import OrderConfirmationHeader from '@/components/shop/OrderConfirmationHeader';

export default function OrderConfirmation() {
  const urlParams = new URLSearchParams(window.location.search);
  const orderId = urlParams.get('id');
  const paymentParam = urlParams.get('payment');
  const method = urlParams.get('method') || 'stripe';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => base44.entities.Order.get(orderId),
    enabled: !!orderId,
    retry: false,
  });

  // Si alguien llega con payment=pending, redirigir a pedidos (ya no hay estado pendiente)
  useEffect(() => {
    if (paymentParam === 'pending') {
      navigate(createPageUrl('Orders'), { replace: true });
    }
  }, [paymentParam, navigate]);

  // Pide al servidor verificar el pago contra la pasarela. El mensaje de éxito
  // solo se muestra cuando el pedido queda realmente pagado.
  const confirmPayment = async () => {
    setVerifying(true);
    setVerifyError(false);
    try {
      const res = await base44.functions.invoke('confirmOrder', {
        orderId,
        paymentTransactionId: method === 'wompi' ? `wompi-${orderId}` : undefined,
      });
      if (res.data?.order) {
        queryClient.setQueryData(['order', orderId], res.data.order);
      }
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['public-catalog'] });
    } catch (err) {
      console.error(err);
      setVerifyError(true);
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (
      paymentParam === 'success' &&
      orderId &&
      order &&
      order.payment_status !== 'paid' &&
      order.payment_method !== 'cash_on_delivery'
    ) {
      confirmPayment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentParam, orderId, order?.id, order?.payment_status]);

  // Contra entrega no se cobra en línea: el pedido ya está confirmado.
  const isConfirmed = order?.payment_status === 'paid' || order?.payment_method === 'cash_on_delivery';
  const state = !order ? 'missing' : isConfirmed ? 'paid' : 'pending';

  if (isLoading || verifying || paymentParam === 'pending') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        {verifying && (
          <p className="text-sm text-muted-foreground">Confirmando tu pago…</p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 py-12">
      <OrderConfirmationHeader state={state} orderNumber={order?.order_number} />

      {order && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="w-full max-w-sm space-y-4 mt-6"
        >
          {isConfirmed && <InvoicePDF orderId={orderId} />}

          <div className="bg-card rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Package className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-foreground">Detalle del Pedido</span>
            </div>
            {order.items?.map((item, i) => (
              <div key={i} className="flex justify-between text-sm py-1">
                <span className="text-muted-foreground">{item.product_name} × {item.quantity}</span>
                <span className="text-foreground font-medium">${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-border mt-2 pt-2 flex justify-between text-base font-bold">
              <span className="text-foreground">Total</span>
              <span className="text-primary">${order.total?.toFixed(2)}</span>
            </div>
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        className="flex flex-col gap-3 mt-8 w-full max-w-sm"
      >
        {state === 'missing' ? (
          <Button
            onClick={() => base44.auth.redirectToLogin(window.location.href)}
            className="bg-primary text-primary-foreground rounded-full h-12 font-bold"
          >
            Iniciar sesión <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button
            onClick={() => navigate(createPageUrl('Orders'))}
            className="bg-primary text-primary-foreground rounded-full h-12 font-bold"
          >
            Ver Mis Pedidos <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        )}

        {state === 'pending' && (
          <Button
            variant="outline"
            onClick={confirmPayment}
            disabled={verifying}
            className="rounded-full h-12 font-medium"
          >
            {verifyError ? 'Reintentar verificación' : 'Volver a verificar el pago'}
          </Button>
        )}

        <Button
          variant="outline"
          onClick={() => navigate(createPageUrl('Home'))}
          className="rounded-full h-12 font-medium"
        >
          Seguir Comprando
        </Button>
      </motion.div>
    </div>
  );
}
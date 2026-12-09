import React from 'react';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const STATES = {
  paid: {
    Icon: CheckCircle2,
    iconClass: 'bg-success/10 text-success',
    title: '¡Pedido Realizado!',
    message: 'Gracias por tu compra',
  },
  pending: {
    Icon: Clock,
    iconClass: 'bg-warning/10 text-warning',
    title: 'Estamos verificando tu pago',
    message: 'Tu pedido quedó registrado, pero el pago todavía no está confirmado. Si el cargo no se completa, el pedido se cancelará automáticamente.',
  },
  missing: {
    Icon: AlertCircle,
    iconClass: 'bg-muted text-muted-foreground',
    title: 'No encontramos este pedido',
    message: 'Inicia sesión con la cuenta que usaste para comprar para ver el detalle.',
  },
};

export default function OrderConfirmationHeader({ state, orderNumber }) {
  const { Icon, iconClass, title, message } = STATES[state] || STATES.missing;

  return (
    <div className="text-center flex flex-col items-center">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', duration: 0.6 }}
        className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 ${iconClass}`}
      >
        <Icon className="w-10 h-10" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h1 className="text-2xl font-extrabold text-foreground mb-2">{title}</h1>
        <p className="text-muted-foreground text-sm mb-1 max-w-sm">{message}</p>
        {orderNumber && (
          <p className="text-xs text-muted-foreground">Pedido #{orderNumber}</p>
        )}
      </motion.div>
    </div>
  );
}
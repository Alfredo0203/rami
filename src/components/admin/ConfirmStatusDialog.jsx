import React from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const STATUS_LABELS = {
  processing: 'En proceso',
  shipped: 'Enviado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const DESCRIPTIONS = {
  processing: 'El pedido pasará a "En proceso" y el cliente recibirá un correo de confirmación.',
  shipped: 'Se generará un número de rastreo si aún no existe y se avisará al cliente que su pedido va en camino.',
  delivered: 'El pedido se marcará como entregado. Esta acción no se puede deshacer.',
  cancelled: 'El pedido se marcará como cancelado, se restaurará el stock y se notificará al cliente. Esta acción no se puede deshacer.',
};

/**
 * Confirmación obligatoria antes de cambiar el estado de un pedido.
 * `newStatus` en null mantiene el diálogo cerrado.
 */
export default function ConfirmStatusDialog({ newStatus, orderNumber, onConfirm, onCancel }) {
  const label = STATUS_LABELS[newStatus] || newStatus;

  return (
    <AlertDialog open={!!newStatus} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Cambiar el estado a "{label}"?</AlertDialogTitle>
          <AlertDialogDescription>
            {orderNumber ? `Pedido #${orderNumber}. ` : ''}
            {DESCRIPTIONS[newStatus] || 'El estado del pedido cambiará y el cliente será notificado.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>No, mantener</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={newStatus === 'cancelled' ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground' : undefined}
          >
            Sí, cambiar a {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
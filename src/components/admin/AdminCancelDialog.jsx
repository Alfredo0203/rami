import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CANCEL_REASONS } from '@/components/shop/CancelOrderDialog';

/**
 * Formulario de cancelación para el admin: motivo y comentarios opcionales.
 */
export default function AdminCancelDialog({ open, orderNumber, processing, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');
  const [comments, setComments] = useState('');

  const close = () => {
    setReason('');
    setComments('');
    onCancel();
  };

  const handleConfirm = () => {
    onConfirm(reason, comments.trim());
    setReason('');
    setComments('');
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && !processing) close(); }}>
      <DialogContent className="max-w-md rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cancelar pedido</DialogTitle>
          <DialogDescription>
            {orderNumber ? `Pedido #${orderNumber}. ` : ''}
            Registra el motivo de la cancelación antes de continuar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Motivo de la cancelación <span className="font-normal text-muted-foreground">(opcional)</span>
            </p>
            <div className="space-y-2">
              {CANCEL_REASONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setReason(reason === option ? '' : option)}
                  className={cn(
                    'w-full text-left text-sm px-3 py-2.5 rounded-xl border transition-colors',
                    reason === option
                      ? 'border-primary bg-primary/10 text-foreground font-medium'
                      : 'border-border bg-card text-muted-foreground'
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Comentarios <span className="font-normal text-muted-foreground">(opcional)</span>
            </p>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Notas internas sobre la cancelación…"
              className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            onClick={handleConfirm}
            disabled={processing}
            className="w-full flex items-center justify-center gap-2 h-11 bg-destructive text-destructive-foreground rounded-xl font-semibold text-sm disabled:opacity-60"
          >
            {processing && <Loader2 className="w-4 h-4 animate-spin" />}
            {processing ? 'Cancelando…' : 'Sí, cancelar pedido'}
          </button>
          <button
            onClick={close}
            disabled={processing}
            className="w-full h-11 rounded-xl border border-border text-sm font-medium text-foreground disabled:opacity-60"
          >
            Mantener pedido
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
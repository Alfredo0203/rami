import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CANCEL_REASONS = [
  'Ya no lo necesito',
  'Lo compré por error',
  'Encontré una mejor opción',
  'El tiempo de entrega es muy largo',
  'Problema con el método de pago',
  'Otro motivo',
];

export default function CancelOrderDialog({ description, timeLeftLabel, cancelling, onConfirm }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [comments, setComments] = useState('');

  const handleConfirm = () => {
    onConfirm(reason, comments.trim());
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={cancelling}
        className="w-full flex items-center justify-center gap-2 py-3 border border-destructive text-destructive rounded-xl font-semibold text-sm disabled:opacity-60 transition-opacity"
      >
        {cancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
        {cancelling ? 'Cancelando…' : 'Cancelar pedido'}
      </button>

      <Dialog open={open} onOpenChange={(v) => { if (!cancelling) setOpen(v); }}>
        <DialogContent className="max-w-md rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>¿Cancelar este pedido?</DialogTitle>
            <DialogDescription>
              {description}
              {timeLeftLabel && (
                <span className="block mt-1 text-warning font-medium">{timeLeftLabel}</span>
              )}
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
                placeholder="Cuéntanos un poco más…"
                className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={handleConfirm}
              disabled={cancelling}
              className="w-full flex items-center justify-center gap-2 h-11 bg-destructive text-destructive-foreground rounded-xl font-semibold text-sm disabled:opacity-60"
            >
              {cancelling && <Loader2 className="w-4 h-4 animate-spin" />}
              {cancelling ? 'Cancelando…' : 'Sí, cancelar pedido'}
            </button>
            <button
              onClick={() => setOpen(false)}
              disabled={cancelling}
              className="w-full h-11 rounded-xl border border-border text-sm font-medium text-foreground disabled:opacity-60"
            >
              Mantener pedido
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
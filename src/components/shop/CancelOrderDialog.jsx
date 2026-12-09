import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';

export const CANCEL_REASONS = [
  'Ya no lo necesito',
  'Cambié de opinión',
  'Encontré un mejor precio',
  'Lo pedí por error',
  'Los datos de envío están mal',
  'Otro motivo',
];

export default function CancelOrderDialog({ open, onOpenChange, onConfirm, loading, description }) {
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [comment, setComment] = useState('');

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!loading) onOpenChange(v); }}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>¿Cancelar este pedido?</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div>
            <p className="text-xs font-semibold text-foreground mb-2">Motivo de la cancelación</p>
            <div className="space-y-1.5">
              {CANCEL_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`w-full text-left text-sm px-3 py-2.5 rounded-xl border transition-colors ${
                    reason === r
                      ? 'border-primary bg-primary/5 text-foreground font-medium'
                      : 'border-border text-muted-foreground'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-foreground mb-1.5">
              Comentario <span className="font-normal text-muted-foreground">(opcional)</span>
            </p>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Cuéntanos más si lo deseas"
              rows={3}
              className="resize-none rounded-xl text-sm"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="flex-1 py-2.5 rounded-xl border border-border text-sm font-semibold text-foreground disabled:opacity-60"
          >
            Mantener pedido
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onConfirm(reason, comment.trim())}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Sí, cancelar
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}